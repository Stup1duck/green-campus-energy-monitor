let rawData = null;
let chartInstance = null;
let selectedBuilding = 'all';

async function initDashboard() {
  try {
    const res = await fetch('./mock-data.json?t=' + Date.now());
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} — failed to load mock-data.json`);
    }
    rawData = await res.json();

    setupDropdown();
    renderDashboard('all');
  } catch (err) {
    console.error('Dashboard init error:', err);
  }
}

function setupDropdown() {
  const container = document.getElementById('buildingDropdown');
  const btn = document.getElementById('dropdownBtn');
  const label = document.getElementById('dropdownLabel');
  const menu = document.getElementById('dropdownMenu');

  const options = [
    { value: 'all', text: 'All Buildings' },
    ...rawData.buildings.map((b) => ({
      value: String(b.building_id),
      text: b.name,
    })),
  ];

  function renderOptions() {
    menu.innerHTML = '';
    options.forEach((opt) => {
      const li = document.createElement('li');
      const isSelected = String(selectedBuilding) === opt.value;
      li.textContent = opt.text;
      li.className = `px-3 py-1.5 cursor-pointer transition-colors ${
        isSelected
          ? 'bg-violet-600/30 text-violet-200 font-medium'
          : 'text-zinc-200 hover:bg-violet-600/20 hover:text-violet-100'
      }`;
      li.addEventListener('click', () => {
        selectedBuilding = opt.value;
        label.textContent = opt.text;
        menu.classList.add('hidden');
        renderOptions();
        renderDashboard(selectedBuilding);
      });
      menu.appendChild(li);
    });
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    menu.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!container.contains(e.target)) {
      menu.classList.add('hidden');
    }
  });

  renderOptions();
}

function renderDashboard(selectedBuildingId) {
  const filteredReadings =
    selectedBuildingId === 'all'
      ? rawData.readings
      : rawData.readings.filter((r) => String(r.building_id) === String(selectedBuildingId));

  const hourlyMap = new Map();
  filteredReadings.forEach((r) => {
    const key = r.recorded_at.slice(0, 13) + ':00';
    hourlyMap.set(key, (hourlyMap.get(key) || 0) + r.value);
  });

  const sortedKeys = Array.from(hourlyMap.keys()).sort();
  const labels = sortedKeys.map((k) => {
    const d = new Date(k + 'Z');
    return `${d.getUTCDate()}.${d.getUTCMonth() + 1} ${String(d.getUTCHours()).padStart(2, '0')}:00`;
  });
  const values = sortedKeys.map((k) => Number(hourlyMap.get(k).toFixed(2)));

  const totalKwh = values.reduce((sum, v) => sum + v, 0);
  const co2Kg = totalKwh * 0.4;
  const activeAlertsCount = rawData.alerts.filter((a) => !a.is_resolved).length;

  document.getElementById('kpiTotalKwh').textContent = `${totalKwh.toFixed(1)} kWh`;
  document.getElementById('kpiCo2').textContent = `${co2Kg.toFixed(1)} kg`;
  document.getElementById('kpiSavings').textContent = `+${rawData.summary.savings_vs_last_week_pct}%`;
  document.getElementById('kpiAlerts').textContent = activeAlertsCount;

  const ctx = document.getElementById('energyChart').getContext('2d');
  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Energy (kWh)',
          data: values,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.12)',
          borderWidth: 1.75,
          fill: true,
          tension: 0.25,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: '#a78bfa',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: { color: '#71717a', maxTicksLimit: 12, font: { size: 11 } },
          grid: { display: false },
          border: { color: '#27272a' },
        },
        y: {
          ticks: { color: '#71717a', font: { size: 11 } },
          grid: { color: '#27272a' },
          border: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });

  renderAlerts();
}

function renderAlerts() {
  const tbody = document.getElementById('alertsTableBody');
  tbody.innerHTML = '';

  rawData.alerts.forEach((alert, idx) => {
    const tr = document.createElement('tr');
    const severityClass =
      alert.severity === 'critical'
        ? 'bg-red-950/60 text-red-400 border-red-900'
        : 'bg-amber-950/60 text-amber-400 border-amber-900';

    tr.innerHTML = `
      <td class="py-3 pr-4">
        <span class="inline-block px-2 py-0.5 rounded text-xs font-medium border ${severityClass}">${alert.severity}</span>
      </td>
      <td class="py-3 pr-4 text-zinc-300">${alert.building_name}</td>
      <td class="py-3 pr-4 text-zinc-100">${alert.message}</td>
      <td class="py-3 pr-4 text-xs font-medium">
        ${alert.is_resolved ? '<span class="text-violet-400">Resolved</span>' : '<span class="text-red-400">Active</span>'}
      </td>
      <td class="py-3 text-right">
        ${
          alert.is_resolved
            ? '<span class="text-zinc-500 text-xs">Done</span>'
            : `<button onclick="resolveAlert(${idx})" class="px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-900 hover:border-violet-500/70 hover:text-violet-200 text-zinc-200 text-xs font-medium transition-colors">Resolve</button>`
        }
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.resolveAlert = function (idx) {
  rawData.alerts[idx].is_resolved = true;
  document.getElementById('kpiAlerts').textContent = rawData.alerts.filter((a) => !a.is_resolved).length;
  renderAlerts();
};

initDashboard();
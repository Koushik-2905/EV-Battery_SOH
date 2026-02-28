const apiBase = '/api';
let socket;
let sohChart;
let tempChart;
let currentBatteryId = null;

async function fetchJSON(url) {
  const res = await fetch(url);
  return res.json();
}

async function loadBatteries() {
  const select = document.getElementById('batterySelect');
  select.innerHTML = '';
  const batteries = await fetchJSON(`${apiBase}/batteries`);
  batteries.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = `${b.id} - ${b.battery_name}`;
    select.appendChild(opt);
  });
  if (batteries.length > 0) {
    currentBatteryId = batteries[0].id;
    select.value = currentBatteryId;
    onBatteryChange();
  }
}

function updateGauge(soh) {
  const clamped = Math.max(0, Math.min(100, soh));
  const fill = document.getElementById('sohFill');
  const text = document.getElementById('sohText');
  const angle = -90 + (clamped / 100) * 180;
  fill.style.transform = `rotate(${angle}deg)`;
  text.textContent = `${clamped.toFixed(1)}%`;
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  toast.classList.add('visible');
  setTimeout(() => {
    toast.classList.remove('visible');
    toast.classList.add('hidden');
  }, 3000);
}

async function updateRUL() {
  if (!currentBatteryId) return;
  const data = await fetchJSON(
    `${apiBase}/analytics/${currentBatteryId}/rul`
  );
  const el = document.getElementById('rulText');
  if (!data || data.message) {
    el.textContent = 'Not enough data yet';
  } else {
    el.textContent = `${data.hoursToThreshold.toFixed(
      1
    )} hours until 80% SoH`;
  }
}

async function loadTrend() {
  if (!currentBatteryId) return;
  const data = await fetchJSON(
    `${apiBase}/analytics/${currentBatteryId}/trend`
  );

  const labels = data.map(d =>
    new Date(d.timestamp).toLocaleTimeString()
  );
  const sohValues = data.map(d => d.soh);
  const tempValues = data.map(d => d.temperature);

  const sohCtx = document
    .getElementById('sohChart')
    .getContext('2d');
  if (sohChart) sohChart.destroy();
  sohChart = new Chart(sohCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'SoH (%)',
          data: sohValues,
          borderColor: '#22c55e',
          tension: 0.2
        }
      ]
    },
    options: {
      scales: {
        x: {
          ticks: { color: '#9ca3af' }
        },
        y: {
          min: 0,
          max: 100,
          title: { display: true, text: 'SoH (%)' },
          ticks: { color: '#9ca3af' }
        }
      },
      plugins: {
        legend: { labels: { color: '#e5e7eb' } }
      }
    }
  });

  const tempCtx = document
    .getElementById('tempChart')
    .getContext('2d');
  if (tempChart) tempChart.destroy();
  tempChart = new Chart(tempCtx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Temperature (°C)',
          data: tempValues,
          borderColor: '#3b82f6',
          tension: 0.2
        }
      ]
    },
    options: {
      scales: {
        x: {
          ticks: { color: '#9ca3af' }
        },
        y: {
          title: { display: true, text: 'Temperature (°C)' },
          ticks: { color: '#9ca3af' }
        }
      },
      plugins: {
        legend: { labels: { color: '#e5e7eb' } }
      }
    }
  });
}

function initSocket() {
  socket = io();

  socket.on('connect', () => {
    if (currentBatteryId) {
      socket.emit('subscribeBattery', currentBatteryId);
    }
  });

  socket.on('telemetry', data => {
    updateGauge(data.soh);
    appendCharts(data);
  });

  socket.on('alert', data => {
    prependAlert(data);
    showToast(data.alert_message || 'Battery alert');
  });
}

function appendCharts(data) {
  if (!sohChart || !tempChart) return;
  const label = new Date(data.timestamp).toLocaleTimeString();
  sohChart.data.labels.push(label);
  sohChart.data.datasets[0].data.push(data.soh);
  sohChart.update('none');

  tempChart.data.labels.push(label);
  tempChart.data.datasets[0].data.push(data.temperature);
  tempChart.update('none');
}

function prependAlert(alert) {
  const list = document.getElementById('alertsList');
  const li = document.createElement('li');
  const time = new Date(alert.created_at || Date.now());
  li.innerHTML = `<strong>${alert.alert_type}</strong> - ${
    alert.alert_message
  } <span class="time">${time.toLocaleTimeString()}</span>`;
  list.insertBefore(li, list.firstChild);
}

async function onBatteryChange() {
  const select = document.getElementById('batterySelect');
  currentBatteryId = select.value;
  if (socket) {
    socket.emit('subscribeBattery', currentBatteryId);
  }
  await loadTrend();
  await updateRUL();
}

function initSimControl() {
  const radios = document.querySelectorAll('input[name="simMode"]');
  radios.forEach(r => {
    r.addEventListener('change', () => {
      const mode = document.querySelector(
        'input[name="simMode"]:checked'
      ).value;
      console.log('Simulation mode changed (set on ESP32):', mode);
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  document
    .getElementById('refreshBatteries')
    .addEventListener('click', loadBatteries);
  document
    .getElementById('batterySelect')
    .addEventListener('change', onBatteryChange);

  await loadBatteries();
  await loadTrend();
  await updateRUL();
  initSocket();
  initSimControl();
});


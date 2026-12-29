const DEFAULTS = { maxDays: 45, enabled: true, intervalHours: 24, notificationsEnabled: true };

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  });
  document.title = chrome.i18n.getMessage('optionsPageTitle');
}

async function init() {
  applyI18n();
  await loadSettings();
  await refreshStats();
  await renderHistory();

  document.getElementById('options-form').addEventListener('submit', onSave);
  document.getElementById('btn-clear-history').addEventListener('click', onClearHistory);
}

async function loadSettings() {
  const data = await chrome.storage.sync.get(DEFAULTS);
  document.getElementById('enabled').checked = data.enabled;
  document.getElementById('maxDays').value = data.maxDays;
  document.getElementById('intervalHours').value = String(data.intervalHours);
  document.getElementById('notificationsEnabled').checked = data.notificationsEnabled;
}

async function refreshStats() {
  const data = await chrome.storage.local.get(['lastRun', 'lastDeleted']);

  document.getElementById('stat-last-run').textContent = data.lastRun
    ? new Date(data.lastRun).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
    : '—';
  document.getElementById('stat-last-deleted').textContent =
    data.lastDeleted != null ? String(data.lastDeleted) : '—';

  const alarm = await chrome.alarms.get('wl2devnull_daily_clean');
  document.getElementById('stat-next-run').textContent = alarm?.scheduledTime
    ? new Date(alarm.scheduledTime).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
    : '—';
}

async function onSave(e) {
  e.preventDefault();

  const maxDays = parseInt(document.getElementById('maxDays').value, 10);
  const enabled = document.getElementById('enabled').checked;
  const intervalHours = parseInt(document.getElementById('intervalHours').value, 10);
  const notificationsEnabled = document.getElementById('notificationsEnabled').checked;

  if (isNaN(maxDays) || maxDays < 1 || maxDays > 365) {
    document.getElementById('maxDays').focus();
    return;
  }

  await chrome.storage.sync.set({ maxDays, enabled, intervalHours, notificationsEnabled });

  // Re-schedule alarm with new interval
  await chrome.alarms.clear('wl2devnull_daily_clean');
  if (enabled) {
    chrome.alarms.create('wl2devnull_daily_clean', {
      delayInMinutes: 1,
      periodInMinutes: intervalHours * 60,
    });
  }

  flashSaved();
  await refreshStats();
}

function flashSaved() {
  const msg = document.getElementById('save-msg');
  msg.classList.remove('hidden');
  setTimeout(() => msg.classList.add('hidden'), 2500);
}

async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get('history');
  const container = document.getElementById('history-container');

  while (container.firstChild) { container.removeChild(container.firstChild); }

  if (history.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'history-empty';
    empty.textContent = chrome.i18n.getMessage('historyEmpty');
    container.appendChild(empty);
    return;
  }

  const table = document.createElement('table');
  table.className = 'history-table';

  const thead = table.createTHead();
  const headerRow = thead.insertRow();
  for (const key of ['historyColDate', 'historyColDeleted', 'historyColTotal', 'historyColDuration', 'historyColStatus']) {
    const th = document.createElement('th');
    th.textContent = chrome.i18n.getMessage(key);
    headerRow.appendChild(th);
  }

  const tbody = table.createTBody();
  for (const entry of history) {
    const date = new Date(entry.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
    const duration = (entry.durationMs / 1000).toFixed(1) + 's';

    const tr = tbody.insertRow();

    const tdDate = tr.insertCell();
    tdDate.textContent = date;

    const tdDeleted = tr.insertCell();
    tdDeleted.className = 'history-num';
    tdDeleted.textContent = String(entry.deleted);

    const tdTotal = tr.insertCell();
    tdTotal.className = 'history-num';
    tdTotal.textContent = String(entry.total);

    const tdDuration = tr.insertCell();
    tdDuration.className = 'history-num';
    tdDuration.textContent = duration;

    const tdStatus = tr.insertCell();
    if (entry.error) {
      tdStatus.className = 'history-status history-status--error';
      tdStatus.textContent = chrome.i18n.getMessage('historyStatusError');
      tdStatus.title = String(entry.error);
    } else {
      tdStatus.className = 'history-status history-status--ok';
      tdStatus.textContent = chrome.i18n.getMessage('historyStatusOk');
    }
  }

  container.appendChild(table);
}

async function onClearHistory() {
  await chrome.storage.local.remove('history');
  await renderHistory();
}

document.addEventListener('DOMContentLoaded', init);

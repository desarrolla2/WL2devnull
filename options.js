const DEFAULTS = { maxDays: 45, enabled: true, intervalHours: 24, notificationsEnabled: true };

async function init() {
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
    ? new Date(data.lastRun).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })
    : '—';
  document.getElementById('stat-last-deleted').textContent =
    data.lastDeleted != null ? String(data.lastDeleted) : '—';

  const alarm = await chrome.alarms.get('wl2devnull_daily_clean');
  document.getElementById('stat-next-run').textContent = alarm?.scheduledTime
    ? new Date(alarm.scheduledTime).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })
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

  if (history.length === 0) {
    container.innerHTML = '<p class="history-empty">No runs recorded yet.</p>';
    return;
  }

  const rows = history.map((entry) => {
    const date = new Date(entry.timestamp).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });
    const duration = (entry.durationMs / 1000).toFixed(1) + 's';
    const statusCell = entry.error
      ? `<td class="history-status history-status--error" title="${escapeHtml(entry.error)}">Error</td>`
      : '<td class="history-status history-status--ok">OK</td>';

    return `<tr>
      <td>${date}</td>
      <td class="history-num">${entry.deleted}</td>
      <td class="history-num">${entry.total}</td>
      <td class="history-num">${duration}</td>
      ${statusCell}
    </tr>`;
  }).join('');

  container.innerHTML = `
    <table class="history-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Deleted</th>
          <th>Total</th>
          <th>Duration</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

async function onClearHistory() {
  await chrome.storage.local.remove('history');
  await renderHistory();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', init);

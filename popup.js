const $ = (id) => document.getElementById(id);

function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = chrome.i18n.getMessage(el.dataset.i18n);
  });
  document.title = chrome.i18n.getMessage('extensionTitle');
}

async function init() {
  applyI18n();
  await refreshStatus();
  await checkSession();

  $('btn-run').addEventListener('click', onRunNow);
  $('btn-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
  $('btn-open-yt').addEventListener('click', () => chrome.tabs.create({ url: 'https://www.youtube.com' }));
}

// Checks whether the user has an active YouTube session via the service worker.
// Shows the sign-in prompt if no session is detected; hides it otherwise.
async function checkSession() {
  try {
    const res = await chrome.runtime.sendMessage({ action: 'checkSession' });
    if (res?.active) {
      $('auth-section').classList.add('hidden');
      $('btn-run').disabled = false;
    } else {
      $('auth-section').classList.remove('hidden');
      $('btn-run').disabled = true;
    }
  } catch {
    $('auth-section').classList.remove('hidden');
    $('btn-run').disabled = true;
  }
}

async function onRunNow() {
  const btn = $('btn-run');
  const text = $('btn-run-text');
  const spinner = $('btn-run-spinner');

  btn.disabled = true;
  text.textContent = chrome.i18n.getMessage('btnCleaning');
  spinner.classList.remove('hidden');
  hideResult();

  try {
    const res = await chrome.runtime.sendMessage({ action: 'runNow' });
    if (res?.error) {
      if (res.error === 'unauthenticated') {
        $('auth-section').classList.remove('hidden');
        showResult('error', chrome.i18n.getMessage('resultUnauthenticated'));
      } else {
        showResult('error', chrome.i18n.getMessage('resultUnexpectedError', [res.error]));
      }
    } else if (res?.skipped) {
      showResult('error', chrome.i18n.getMessage('resultDisabled'));
    } else {
      const n = res?.lastDeleted ?? 0;
      showResult('success', n === 0
        ? chrome.i18n.getMessage('resultNoVideos')
        : chrome.i18n.getMessage('resultVideosRemoved', [
            String(n),
            chrome.i18n.getMessage(n === 1 ? 'videoSingular' : 'videoPlural'),
          ]));
      await refreshStatus();
    }
  } catch (err) {
    showResult('error', chrome.i18n.getMessage('resultUnexpectedError', [err.message]));
  } finally {
    btn.disabled = false;
    text.textContent = chrome.i18n.getMessage('btnCleanNow');
    spinner.classList.add('hidden');
  }
}

async function refreshStatus() {
  const data = await chrome.storage.local.get(['lastRun', 'lastDeleted', 'lastTotal', 'lastError', 'totalDeleted']);

  $('last-run').textContent = data.lastRun
    ? new Date(data.lastRun).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : '—';
  $('last-deleted').textContent = data.lastDeleted != null ? String(data.lastDeleted) : '—';
  $('last-total').textContent = data.lastTotal != null ? String(data.lastTotal) : '—';
  $('total-deleted').textContent = String(data.totalDeleted ?? 0);

  const errorRow = $('error-row');
  if (data.lastError) {
    $('last-error').textContent = data.lastError;
    errorRow.classList.remove('hidden');
  } else {
    errorRow.classList.add('hidden');
  }
}

function showResult(type, msg) {
  const el = $('result-msg');
  el.className = `result-msg ${type}`;
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideResult() {
  $('result-msg').classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', init);

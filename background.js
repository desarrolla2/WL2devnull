const ALARM_NAME = 'wl2devnull_daily_clean';
const INNERTUBE_BASE = 'https://www.youtube.com/youtubei/v1';
const INNERTUBE_CLIENT = {
  clientName: 'WEB',
  clientVersion: '2.20240101.00.00',
  hl: 'en',
  gl: 'US',
};

// ── Boot ──────────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') {
    await chrome.storage.sync.set({
      maxDays: 45,
      enabled: true,
      intervalHours: 24,
      notificationsEnabled: true,
    });
    await chrome.storage.local.set({ totalDeleted: 0 });
  }
  await scheduleAlarm();
});

chrome.runtime.onStartup.addListener(scheduleAlarm);

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await runClean();
  }
});

// Manual trigger from popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'runNow') {
    runClean().then(sendResponse).catch((err) => sendResponse({ error: err.message }));
    return true; // keep channel open for async response
  }
  if (message.action === 'getStatus') {
    chrome.storage.local.get(['lastRun', 'lastDeleted', 'lastError'], sendResponse);
    return true;
  }
  if (message.action === 'checkSession') {
    checkYouTubeSession().then((active) => sendResponse({ active })).catch(() => sendResponse({ active: false }));
    return true;
  }
});

// ── Alarm scheduling ──────────────────────────────────────────────────────────

export async function scheduleAlarm() {
  const { enabled, intervalHours = 24 } = await chrome.storage.sync.get(['enabled', 'intervalHours']);
  await chrome.alarms.clear(ALARM_NAME);
  if (enabled) {
    chrome.alarms.create(ALARM_NAME, {
      delayInMinutes: 1,            // first run 1 min after install/startup
      periodInMinutes: intervalHours * 60,
    });
  }
}

// ── Main cleaning logic ───────────────────────────────────────────────────────

export async function runClean() {
  const { maxDays = 45, enabled = true, notificationsEnabled = true } = await chrome.storage.sync.get(['maxDays', 'enabled', 'notificationsEnabled']);

  if (!enabled) {return { skipped: true };}

  const sessionActive = await checkYouTubeSession();
  if (!sessionActive) {
    const errorMsg = chrome.i18n.getMessage('errorNoSession');
    await setStatus({ lastError: errorMsg });
    return { error: 'unauthenticated' };
  }

  const startTime = Date.now();
  const cutoff = startTime - maxDays * 24 * 60 * 60 * 1000;

  try {
    const items = await fetchWLItemsViaSession();
    const stale = filterStaleItems(items, cutoff);

    let deleted = 0;
    const errors = [];
    for (const item of stale) {
      try {
        await deleteWLItemViaSession(item.videoId);
        deleted++;
      } catch (err) {
        errors.push({ videoId: item.videoId, error: err.message });
      }
    }

    const errorPayload = errors.length ? JSON.stringify(errors) : null;
    const result = {
      lastRun: new Date().toISOString(),
      lastDeleted: deleted,
      lastTotal: items.length,
      lastError: errorPayload,
    };
    await setStatus(result);
    await appendHistory({
      timestamp: result.lastRun,
      deleted,
      total: items.length,
      durationMs: Date.now() - startTime,
      error: errorPayload,
    });
    if (deleted > 0) {
      const { totalDeleted = 0 } = await chrome.storage.local.get('totalDeleted');
      await chrome.storage.local.set({ totalDeleted: totalDeleted + deleted });
    }
    if (notificationsEnabled) {
      notifyCleanResult(deleted, items.length);
    }
    return result;
  } catch (err) {
    const timestamp = new Date().toISOString();
    const result = { lastRun: timestamp, lastError: err.message };
    await setStatus(result);
    await appendHistory({
      timestamp,
      deleted: 0,
      total: 0,
      durationMs: Date.now() - startTime,
      error: err.message,
    });
    return { error: err.message };
  }
}

// ── Date filtering ────────────────────────────────────────────────────────────

export function filterStaleItems(items, cutoffMs) {
  return items.filter((item) => item.publishedAt && new Date(item.publishedAt).getTime() < cutoffMs);
}

// ── Innertube session-based API helpers ───────────────────────────────────────

function innertubeHeaders() {
  return {
    'Content-Type': 'application/json',
    'X-Youtube-Client-Name': '1',
    'X-Youtube-Client-Version': INNERTUBE_CLIENT.clientVersion,
  };
}

function innertubeContext() {
  return { client: INNERTUBE_CLIENT };
}

// Verifies an active YouTube session exists by making a lightweight browse call.
export async function checkYouTubeSession() {
  try {
    const res = await fetch(`${INNERTUBE_BASE}/browse`, {
      method: 'POST',
      credentials: 'include',
      headers: innertubeHeaders(),
      body: JSON.stringify({
        context: innertubeContext(),
        browseId: 'FEwhat_to_watch',
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Fetches all Watch Later items via the Innertube browse endpoint.
//
// DATE LIMITATION: The Innertube browse endpoint for WL does not return exact
// ISO publish dates. The `publishedTimeText` field uses relative strings like
// "3 days ago" which cannot be reliably converted to a cutoff timestamp.
// To work around this, we track the first-seen date for each video in
// chrome.storage.local under key `seenDates` (a map of videoId → ISO string).
// This date is used as the proxy for "how long this video has been in WL".
// Videos seen for the first time get today as their first-seen date.
export async function fetchWLItemsViaSession() {
  const allItems = [];
  let continuationToken = null;

  const { seenDates = {} } = await chrome.storage.local.get('seenDates');
  const now = new Date().toISOString();
  const updatedSeenDates = { ...seenDates };

  do {
    const body = continuationToken
      ? { context: innertubeContext(), continuation: continuationToken }
      : { context: innertubeContext(), browseId: 'VLWL' };

    const res = await fetch(`${INNERTUBE_BASE}/browse`, {
      method: 'POST',
      credentials: 'include',
      headers: innertubeHeaders(),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Innertube browse failed: HTTP ${res.status} ${text}`);
    }

    const data = await res.json();
    const rawItems = extractPlaylistItems(data);

    for (const raw of rawItems) {
      const videoId = raw.videoId;
      if (!videoId) { continue; }

      if (!updatedSeenDates[videoId]) {
        updatedSeenDates[videoId] = now;
      }

      allItems.push({
        videoId,
        title: raw.title,
        publishedAt: updatedSeenDates[videoId],
      });
    }

    continuationToken = extractContinuationToken(data);
  } while (continuationToken);

  await chrome.storage.local.set({ seenDates: updatedSeenDates });
  return allItems;
}

// Removes a single video from Watch Later via the Innertube edit_playlist endpoint.
export async function deleteWLItemViaSession(videoId) {
  const res = await fetch(`${INNERTUBE_BASE}/browse/edit_playlist`, {
    method: 'POST',
    credentials: 'include',
    headers: innertubeHeaders(),
    body: JSON.stringify({
      context: innertubeContext(),
      playlistId: 'WL',
      actions: [
        {
          action: 'ACTION_REMOVE_VIDEO_BY_VIDEO_ID',
          removedVideoId: videoId,
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Innertube edit_playlist failed: HTTP ${res.status} ${text}`);
  }
}

// Walks the Innertube response tree to find playlist video renderer items.
function extractPlaylistItems(data) {
  const items = [];

  // Continuation responses have a different structure than initial browse responses
  const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs;
  if (tabs) {
    for (const tab of tabs) {
      const sectionList = tab?.tabRenderer?.content?.sectionListRenderer;
      if (!sectionList) { continue; }
      for (const section of sectionList?.contents ?? []) {
        const itemSection = section?.itemSectionRenderer;
        if (!itemSection) { continue; }
        for (const content of itemSection?.contents ?? []) {
          const playlist = content?.playlistVideoListRenderer;
          if (!playlist) { continue; }
          for (const entry of playlist?.contents ?? []) {
            const renderer = entry?.playlistVideoRenderer;
            if (!renderer) { continue; }
            items.push({
              videoId: renderer.videoId,
              title: renderer?.title?.runs?.[0]?.text ?? '',
            });
          }
        }
      }
    }
  }

  // Continuation response structure
  const continuationItems =
    data?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems ??
    data?.onResponseReceivedActions?.[0]?.reloadContinuationItemsCommand?.continuationItems ?? [];

  for (const entry of continuationItems) {
    const renderer = entry?.playlistVideoRenderer;
    if (!renderer) { continue; }
    items.push({
      videoId: renderer.videoId,
      title: renderer?.title?.runs?.[0]?.text ?? '',
    });
  }

  return items;
}

// Extracts the continuation token from an Innertube browse response.
function extractContinuationToken(data) {
  // From continuation items at the end of the list
  const continuationItems =
    data?.onResponseReceivedActions?.[0]?.appendContinuationItemsAction?.continuationItems ??
    data?.onResponseReceivedActions?.[0]?.reloadContinuationItemsCommand?.continuationItems ?? [];

  for (const entry of continuationItems) {
    const token = entry?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
    if (token) { return token; }
  }

  // From initial browse response nested inside playlist contents
  const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs;
  if (tabs) {
    for (const tab of tabs) {
      const sectionList = tab?.tabRenderer?.content?.sectionListRenderer;
      for (const section of sectionList?.contents ?? []) {
        for (const content of section?.itemSectionRenderer?.contents ?? []) {
          for (const entry of content?.playlistVideoListRenderer?.contents ?? []) {
            const token = entry?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
            if (token) { return token; }
          }
        }
      }
    }
  }

  return null;
}

// ── Notifications ─────────────────────────────────────────────────────────────

function notifyCleanResult(deleted, total) {
  if (deleted === 0) { return; }
  const videoWord = chrome.i18n.getMessage(deleted === 1 ? 'videoSingular' : 'videoPlural');
  chrome.notifications.create(`wl2devnull_${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: chrome.i18n.getMessage('notificationTitle'),
    message: chrome.i18n.getMessage('notificationMessage', [String(deleted), videoWord, String(total - deleted)]),
  });
}

// ── Storage helpers ───────────────────────────────────────────────────────────

async function setStatus(data) {
  await chrome.storage.local.set(data);
}

export async function appendHistory(record) {
  const { history = [] } = await chrome.storage.local.get('history');
  const updated = [record, ...history].slice(0, 50);
  await chrome.storage.local.set({ history: updated });
}

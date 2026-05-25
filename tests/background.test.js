import { vi, describe, it, expect, beforeEach } from 'vitest';
import {
  appendHistory,
  filterStaleItems,
  fetchWLItemsViaSession,
  deleteWLItemViaSession,
  checkYouTubeSession,
  runClean,
  scheduleAlarm,
} from '../background.js';

// ── Helpers ───────────────────────────────────────────────────────────────────

function msAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function makeInnertubeResponse(videoIds) {
  return {
    contents: {
      twoColumnBrowseResultsRenderer: {
        tabs: [
          {
            tabRenderer: {
              content: {
                sectionListRenderer: {
                  contents: [
                    {
                      itemSectionRenderer: {
                        contents: [
                          {
                            playlistVideoListRenderer: {
                              contents: videoIds.map((id) => ({
                                playlistVideoRenderer: {
                                  videoId: id,
                                  title: { runs: [{ text: `Title ${id}` }] },
                                },
                              })),
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        ],
      },
    },
  };
}

function makeContinuationResponse(videoIds) {
  return {
    onResponseReceivedActions: [
      {
        appendContinuationItemsAction: {
          continuationItems: videoIds.map((id) => ({
            playlistVideoRenderer: {
              videoId: id,
              title: { runs: [{ text: `Title ${id}` }] },
            },
          })),
        },
      },
    ],
  };
}

function makeResponseWithToken(videoIds, token) {
  const response = makeInnertubeResponse([]);
  const tab = response.contents.twoColumnBrowseResultsRenderer.tabs[0];
  const playlist = tab.tabRenderer.content.sectionListRenderer.contents[0]
    .itemSectionRenderer.contents[0].playlistVideoListRenderer;
  playlist.contents = [
    ...videoIds.map((id) => ({
      playlistVideoRenderer: {
        videoId: id,
        title: { runs: [{ text: `Title ${id}` }] },
      },
    })),
    {
      continuationItemRenderer: {
        continuationEndpoint: {
          continuationCommand: { token },
        },
      },
    },
  ];
  return response;
}

// ── A. appendHistory ──────────────────────────────────────────────────────────

describe('appendHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prepends a record to an empty history', async () => {
    chrome.storage.local.get.mockResolvedValueOnce({ history: [] });

    const record = { timestamp: '2026-01-01T00:00:00.000Z', deleted: 3, total: 10 };
    await appendHistory(record);

    expect(chrome.storage.local.set).toHaveBeenCalledWith({ history: [record] });
  });

  it('prepends to an existing history (most recent first)', async () => {
    const existing = [{ timestamp: '2026-01-01T00:00:00.000Z', deleted: 1, total: 5 }];
    chrome.storage.local.get.mockResolvedValueOnce({ history: existing });

    const newer = { timestamp: '2026-01-02T00:00:00.000Z', deleted: 2, total: 7 };
    await appendHistory(newer);

    const saved = chrome.storage.local.set.mock.calls[0][0].history;
    expect(saved[0]).toEqual(newer);
    expect(saved[1]).toEqual(existing[0]);
  });

  it('trims history to 50 entries when history is already at 50', async () => {
    const existing = Array.from({ length: 50 }, (_, i) => ({
      timestamp: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
      deleted: i,
      total: 100,
    }));
    chrome.storage.local.get.mockResolvedValueOnce({ history: existing });

    const newest = { timestamp: '2027-01-01T00:00:00.000Z', deleted: 99, total: 200 };
    await appendHistory(newest);

    const saved = chrome.storage.local.set.mock.calls[0][0].history;
    expect(saved).toHaveLength(50);
    expect(saved[0]).toEqual(newest);
  });
});

// ── B. filterStaleItems ───────────────────────────────────────────────────────

describe('filterStaleItems', () => {
  const maxDays = 30;
  const cutoffMs = Date.now() - maxDays * 24 * 60 * 60 * 1000;

  it('returns items older than maxDays', () => {
    const items = [{ videoId: 'a', publishedAt: msAgo(31) }];
    expect(filterStaleItems(items, cutoffMs)).toHaveLength(1);
  });

  it('does not return items exactly at the boundary (maxDays old)', () => {
    const items = [{ videoId: 'b', publishedAt: new Date(cutoffMs).toISOString() }];
    expect(filterStaleItems(items, cutoffMs)).toHaveLength(0);
  });

  it('does not return items newer than the boundary', () => {
    const items = [{ videoId: 'c', publishedAt: msAgo(5) }];
    expect(filterStaleItems(items, cutoffMs)).toHaveLength(0);
  });

  it('skips items with no publishedAt', () => {
    const items = [{ videoId: 'd' }, { videoId: 'e', publishedAt: null }];
    expect(filterStaleItems(items, cutoffMs)).toHaveLength(0);
  });

  it('correctly partitions a mixed list', () => {
    const items = [
      { videoId: 'old1', publishedAt: msAgo(60) },
      { videoId: 'old2', publishedAt: msAgo(31) },
      { videoId: 'new1', publishedAt: msAgo(1) },
      { videoId: 'noDate' },
    ];
    const result = filterStaleItems(items, cutoffMs);
    expect(result.map((i) => i.videoId)).toEqual(['old1', 'old2']);
  });
});

// ── C. fetchWLItemsViaSession ─────────────────────────────────────────────────

describe('fetchWLItemsViaSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns items parsed from a minimal Innertube response with no continuation', async () => {
    chrome.storage.local.get.mockResolvedValueOnce({ seenDates: {} });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const mockResponse = makeInnertubeResponse(['vid1', 'vid2']);
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const items = await fetchWLItemsViaSession();

    expect(items).toHaveLength(2);
    expect(items.map((i) => i.videoId)).toEqual(['vid1', 'vid2']);
  });

  it('writes seenDates to storage for newly seen items', async () => {
    chrome.storage.local.get.mockResolvedValueOnce({ seenDates: {} });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const mockResponse = makeInnertubeResponse(['vidNew']);
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    await fetchWLItemsViaSession();

    const setCall = chrome.storage.local.set.mock.calls.find(
      (c) => c[0].seenDates !== undefined,
    );
    expect(setCall).toBeDefined();
    expect(setCall[0].seenDates['vidNew']).toBeDefined();
  });

  it('preserves existing seenDates for already-known videos', async () => {
    const existingDate = '2026-01-01T00:00:00.000Z';
    chrome.storage.local.get.mockResolvedValueOnce({ seenDates: { vidOld: existingDate } });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const mockResponse = makeInnertubeResponse(['vidOld']);
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    });

    const items = await fetchWLItemsViaSession();

    expect(items[0].publishedAt).toBe(existingDate);
  });

  it('follows continuation token to fetch a second page', async () => {
    chrome.storage.local.get.mockResolvedValueOnce({ seenDates: {} });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const page1 = makeResponseWithToken(['p1v1'], 'TOKEN123');
    const page2 = makeContinuationResponse(['p2v1']);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => page1 })
      .mockResolvedValueOnce({ ok: true, json: async () => page2 });

    const items = await fetchWLItemsViaSession();

    expect(items).toHaveLength(2);
    expect(items.map((i) => i.videoId)).toEqual(['p1v1', 'p2v1']);
    expect(fetch).toHaveBeenCalledTimes(2);

    const continuationBody = JSON.parse(fetch.mock.calls[1][1].body);
    expect(continuationBody.continuation).toBe('TOKEN123');
  });

  it('throws an error when the fetch response is not ok', async () => {
    chrome.storage.local.get.mockResolvedValueOnce({ seenDates: {} });

    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    });

    await expect(fetchWLItemsViaSession()).rejects.toThrow('Innertube browse failed: HTTP 403');
  });
});

// ── D. deleteWLItemViaSession ─────────────────────────────────────────────────

describe('deleteWLItemViaSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls the correct URL with ACTION_REMOVE_VIDEO_BY_VIDEO_ID in the body', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: true });

    await deleteWLItemViaSession('abc123');

    expect(fetch).toHaveBeenCalledOnce();
    const [url, options] = fetch.mock.calls[0];
    expect(url).toContain('youtubei/v1/browse/edit_playlist');

    const body = JSON.parse(options.body);
    expect(body.actions[0].action).toBe('ACTION_REMOVE_VIDEO_BY_VIDEO_ID');
    expect(body.actions[0].removedVideoId).toBe('abc123');
  });

  it('throws an error when the response is not ok', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: async () => 'Forbidden',
    });

    await expect(deleteWLItemViaSession('badVid')).rejects.toThrow(
      'Innertube edit_playlist failed: HTTP 403 Forbidden',
    );
  });
});

// ── E. checkYouTubeSession ────────────────────────────────────────────────────

describe('checkYouTubeSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns true when the browse endpoint responds ok', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: true });
    expect(await checkYouTubeSession()).toBe(true);
  });

  it('returns false when the browse endpoint responds not-ok', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: false });
    expect(await checkYouTubeSession()).toBe(false);
  });

  it('returns false when fetch throws', async () => {
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('network error'));
    expect(await checkYouTubeSession()).toBe(false);
  });
});

// ── F. scheduleAlarm ──────────────────────────────────────────────────────────

describe('scheduleAlarm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('clears alarm and creates a new one when enabled', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ enabled: true, intervalHours: 12 });
    chrome.alarms.clear.mockResolvedValueOnce(undefined);

    await scheduleAlarm();

    expect(chrome.alarms.clear).toHaveBeenCalledWith('wl2devnull_daily_clean');
    expect(chrome.alarms.create).toHaveBeenCalledWith('wl2devnull_daily_clean', {
      delayInMinutes: 1,
      periodInMinutes: 12 * 60,
    });
  });

  it('clears alarm and does not create a new one when disabled', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ enabled: false, intervalHours: 24 });
    chrome.alarms.clear.mockResolvedValueOnce(undefined);

    await scheduleAlarm();

    expect(chrome.alarms.clear).toHaveBeenCalled();
    expect(chrome.alarms.create).not.toHaveBeenCalled();
  });
});

// ── G. runClean ───────────────────────────────────────────────────────────────

describe('runClean', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns { skipped: true } when disabled', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 45, enabled: false, notificationsEnabled: true });

    const result = await runClean();

    expect(result).toEqual({ skipped: true });
  });

  it('returns { error: unauthenticated } when no active session', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 45, enabled: true, notificationsEnabled: true });
    chrome.storage.local.set.mockResolvedValue(undefined);
    globalThis.fetch = vi.fn().mockResolvedValueOnce({ ok: false });

    const result = await runClean();

    expect(result).toEqual({ error: 'unauthenticated' });
  });

  it('deletes stale items and returns result with counts', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 1, enabled: true, notificationsEnabled: false });
    chrome.storage.local.get
      .mockResolvedValueOnce({ seenDates: { oldVid: msAgo(10), newVid: msAgo(0) } })
      .mockResolvedValueOnce({ history: [] });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const wlResponse = makeInnertubeResponse(['oldVid', 'newVid']);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true })                               // checkYouTubeSession
      .mockResolvedValueOnce({ ok: true, json: async () => wlResponse }) // fetchWLItemsViaSession
      .mockResolvedValueOnce({ ok: true });                              // deleteWLItemViaSession

    const result = await runClean();

    expect(result.lastDeleted).toBe(1);
    expect(result.lastTotal).toBe(2);
    expect(result.lastError).toBeNull();
  });

  it('fires notifications when notificationsEnabled and items were deleted', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 1, enabled: true, notificationsEnabled: true });
    chrome.storage.local.get
      .mockResolvedValueOnce({ seenDates: { oldVid: msAgo(10) } })
      .mockResolvedValueOnce({ history: [] });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const wlResponse = makeInnertubeResponse(['oldVid']);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: true, json: async () => wlResponse })
      .mockResolvedValueOnce({ ok: true });

    await runClean();

    expect(chrome.notifications.create).toHaveBeenCalled();
  });

  it('records partial errors when some deletes fail', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 1, enabled: true, notificationsEnabled: false });
    chrome.storage.local.get
      .mockResolvedValueOnce({ seenDates: { vid1: msAgo(10), vid2: msAgo(10) } })
      .mockResolvedValueOnce({ history: [] });
    chrome.storage.local.set.mockResolvedValue(undefined);

    const wlResponse = makeInnertubeResponse(['vid1', 'vid2']);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: true, json: async () => wlResponse })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, status: 403, text: async () => 'Forbidden' });

    const result = await runClean();

    expect(result.lastDeleted).toBe(1);
    expect(result.lastError).toContain('vid2');
  });

  it('handles a fetch error during fetchWLItemsViaSession and returns error result', async () => {
    chrome.storage.sync.get.mockResolvedValueOnce({ maxDays: 45, enabled: true, notificationsEnabled: false });
    chrome.storage.local.get
      .mockResolvedValueOnce({ seenDates: {} })
      .mockResolvedValueOnce({ history: [] });
    chrome.storage.local.set.mockResolvedValue(undefined);

    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => 'Server Error' });

    const result = await runClean();

    expect(result).toHaveProperty('error');
    expect(result.error).toContain('Innertube browse failed');
  });
});

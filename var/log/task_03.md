# Task 03 — Replace OAuth with YouTube session-based auth (Innertube API)

**Date:** 2026-05-25

---

## Files changed

### `background.js` — full rewrite of auth and API layer

- **Removed:** `getAuthToken`, `revokeAuthToken`, `fetchAllWLItems`, `deletePlaylistItem`, `apiFetch`, `YT_API_BASE` constant.
- **Added:**
  - `INNERTUBE_BASE` (`https://www.youtube.com/youtubei/v1`) and `INNERTUBE_CLIENT` config constants.
  - `innertubeHeaders()` — returns the minimal headers required by every Innertube call (`Content-Type`, `X-Youtube-Client-Name`, `X-Youtube-Client-Version`).
  - `innertubeContext()` — returns the `context.client` block embedded in every request body.
  - `checkYouTubeSession()` (exported) — POSTs a lightweight browse request to verify the browser session is active; returns `true`/`false`.
  - `fetchWLItemsViaSession()` (exported) — paginates the WL browse endpoint and returns `{ videoId, title, publishedAt }[]`.
  - `deleteWLItemViaSession(videoId)` (exported) — posts to the edit_playlist endpoint to remove a single video.
  - `extractPlaylistItems(data)` — walks both initial-browse and continuation response shapes to collect `playlistVideoRenderer` entries.
  - `extractContinuationToken(data)` — extracts the next continuation token from either response shape.
- **Updated:** `runClean()` — replaced `getAuthToken` + old API helpers with `checkYouTubeSession` + `fetchWLItemsViaSession` + `deleteWLItemViaSession`. Filtering now compares `item.publishedAt` (first-seen date) against the cutoff.
- **Added message handler** for `action: 'checkSession'` so the popup can query session status without triggering a full clean.

### `manifest.json`

- Removed the `oauth2` block entirely.
- Removed `"identity"` from `permissions`.
- Replaced `"https://www.googleapis.com/*"` in `host_permissions` with `"https://www.youtube.com/*"`.

### `popup.js` — simplified auth flow

- Removed `import { getAuthToken, revokeAuthToken }` from `background.js`.
- Replaced `checkAuth()` with `checkSession()` — sends `{ action: 'checkSession' }` to the service worker; disables the Clean button and shows the sign-in prompt when no session is found.
- Replaced `onLogin()` / `onLogout()` handlers with `btn-open-yt` click handler that opens `https://www.youtube.com` in a new tab.
- Removed all `chrome.identity` calls.

### `popup.html`

- Replaced the "Connect account / Disconnect account" OAuth UI with a simpler session-check card:
  - When `auth-section` is visible: shows "You need to be signed in to YouTube" and an "Open YouTube to sign in" button.
  - Removed the `<footer>` "Disconnect account" button (no token to revoke with session-based auth).

---

## Innertube endpoints used

### 1. Browse — list Watch Later

```
POST https://www.youtube.com/youtubei/v1/browse
credentials: include
```

**Initial request body:**
```json
{
  "context": {
    "client": {
      "clientName": "WEB",
      "clientVersion": "2.20240101.00.00",
      "hl": "en",
      "gl": "US"
    }
  },
  "browseId": "VLWL"
}
```

**Continuation request body** (subsequent pages):
```json
{
  "context": { "client": { ... } },
  "continuation": "<token from previous response>"
}
```

**Response shape (initial):**
```
contents
  .twoColumnBrowseResultsRenderer.tabs[]
    .tabRenderer.content.sectionListRenderer.contents[]
      .itemSectionRenderer.contents[]
        .playlistVideoListRenderer.contents[]
          .playlistVideoRenderer   ← video item
          .continuationItemRenderer.continuationEndpoint.continuationCommand.token
```

**Response shape (continuation):**
```
onResponseReceivedActions[0]
  .appendContinuationItemsAction.continuationItems[]
    .playlistVideoRenderer   ← video item
    .continuationItemRenderer.continuationEndpoint.continuationCommand.token
```

Each `playlistVideoRenderer` contains:
- `videoId` — YouTube video ID
- `title.runs[0].text` — video title
- `publishedTimeText.simpleText` — relative string like "3 years ago" (not usable for cutoff filtering)

### 2. Edit playlist — remove video

```
POST https://www.youtube.com/youtubei/v1/browse/edit_playlist
credentials: include
```

**Request body:**
```json
{
  "context": { "client": { ... } },
  "playlistId": "WL",
  "actions": [
    {
      "action": "ACTION_REMOVE_VIDEO_BY_VIDEO_ID",
      "removedVideoId": "<videoId>"
    }
  ]
}
```

Returns HTTP 200 on success. The response body is not consumed.

### 3. Session check — lightweight browse

Same endpoint as (1) but uses `browseId: "FEwhat_to_watch"` (YouTube home feed) which is a fast, unauthenticated-safe call. Returns HTTP 200 if cookies are valid, otherwise 4xx.

---

## Limitations discovered

### Date handling (critical)

The Innertube browse endpoint for Watch Later does **not** return exact ISO timestamps for when a video was added to WL. The only date-related field available is `publishedTimeText`, which contains relative human-readable strings ("3 days ago", "2 years ago") that cannot be reliably converted to an absolute cutoff date.

**Workaround implemented:** A `seenDates` map is persisted in `chrome.storage.local`. The first time a video is encountered by the extension, the current date is recorded as its `publishedAt` value. On subsequent runs, the stored date is used for cutoff comparison.

**Implication:** Videos that were already in WL before the extension was installed will all be assigned today's date on first scan, and will not be eligible for deletion until they have been "seen" for `maxDays` days. This is a one-time grace period per installation. After the first run, dates accumulate correctly.

### No explicit sign-out mechanism

With OAuth, revoking the token was explicit. With session-based auth, there is no token to revoke — the session is controlled by the browser's YouTube login state. The "Disconnect account" button was removed since signing out of YouTube is the user's responsibility. If the session expires mid-run, `runClean()` will catch the error and write it to `lastError`.

### Innertube API stability

Innertube is an internal YouTube API with no public versioning contract. Response shapes or endpoint paths could change without notice. The `clientVersion` string (`2.20240101.00.00`) is a static approximation and may need updating if YouTube enforces stricter version checks.

### MV3 `credentials: 'include'` in service workers

Chrome's MV3 service workers support `fetch` with `credentials: 'include'` and `mode: 'no-cors'` is not required since we are hitting `youtube.com` which is in `host_permissions`. The cookies are forwarded automatically by the browser. This has been confirmed to work in service worker context as of Chrome 120+.

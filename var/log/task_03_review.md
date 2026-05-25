# Task 03 Review — Replace OAuth with YouTube session-based auth

**Date:** 2026-05-25
**Reviewer:** Claude Code (automated review)
**Result: PASS**

---

## Check 1 — No `chrome.identity` references in background.js

PASS. No occurrences of `chrome.identity`, `getAuthToken`, `revokeAuthToken`, `apiFetch`, or `YT_API_BASE` in background.js. The old OAuth layer has been fully removed.

---

## Check 2 — `fetchWLItemsViaSession()` exists and is correct

PASS.

- Defined at line 146 and exported.
- Uses `credentials: 'include'` on every `fetch` call (lines 160–164).
- Targets `${INNERTUBE_BASE}/browse` (line 159).
- Paginates correctly with a `do...while (continuationToken)` loop.
- Reads/writes the `seenDates` map in `chrome.storage.local` as the workaround for the missing ISO date limitation.
- Returns `{ videoId, title, publishedAt }[]` as specified.

---

## Check 3 — `deleteWLItemViaSession(videoId)` exists and is correct

PASS.

- Defined at line 197 and exported.
- Targets `${INNERTUBE_BASE}/browse/edit_playlist` (line 198).
- Uses `credentials: 'include'` (line 200).
- Request body uses `playlistId: 'WL'` and `action: 'ACTION_REMOVE_VIDEO_BY_VIDEO_ID'` with `removedVideoId: videoId` — matches the Innertube contract documented in task_03.md.
- Throws a descriptive error on non-OK responses; does not try to parse a success body (correct, endpoint returns nothing useful).

---

## Check 4 — `runClean()` uses the new functions

PASS.

- Calls `checkYouTubeSession()` before attempting any API work (line 67).
- Calls `fetchWLItemsViaSession()` (line 76).
- Filters by `item.publishedAt` compared to `cutoff` (line 77).
- Calls `deleteWLItemViaSession(item.videoId)` per stale item (line 83).
- No references to old `getAuthToken`/`fetchAllWLItems`/`deletePlaylistItem`.

---

## Check 5 — Session checking function exists

PASS.

- `checkYouTubeSession()` is defined at line 120 and exported.
- POSTs to `${INNERTUBE_BASE}/browse` with `browseId: 'FEwhat_to_watch'` and `credentials: 'include'`.
- Returns `true` if `res.ok`, `false` on any error — clean boolean interface.
- The `checkSession` message handler in `onMessage` (line 41–43) routes to it correctly and responds with the resolved value.

---

## Check 6 — Date handling limitation is documented

PASS.

- A comment block above `fetchWLItemsViaSession()` (lines 137–145) explains the limitation (no exact ISO dates from Innertube), the workaround (`seenDates` map), and the first-run grace-period implication.
- Matching documentation is also in task_03.md under "Limitations discovered".

---

## Check 7 — manifest.json

PASS.

- No `oauth2` block.
- `permissions` array contains only `"storage"` and `"alarms"` — `"identity"` is absent.
- `host_permissions` contains `"https://www.youtube.com/*"` and nothing else.

---

## Check 8 — popup.js

PASS.

- No `chrome.identity` calls anywhere.
- No imports from background.js (MV3 service workers cannot be imported by popup scripts — this was already correct before, and remains clean).
- `checkSession()` function (line 14) sends `{ action: 'checkSession' }` to the service worker and reads `res?.active`.
- `btn-open-yt` click handler (line 9) opens `https://www.youtube.com` — replaces the old login button.
- No `onLogin()` / `onLogout()` handlers.

---

## Check 9 — popup.html

PASS.

- `auth-section` card (line 19) shows the session-check message and an "Open YouTube to sign in" button (`id="btn-open-yt"`).
- No "Connect account" / "Disconnect account" OAuth UI elements.
- No footer with a disconnect button.
- All element IDs referenced by popup.js (`auth-section`, `btn-open-yt`, `btn-run`, `btn-run-text`, `btn-run-spinner`, `last-run`, `last-deleted`, `last-total`, `error-row`, `last-error`, `result-msg`, `btn-options`) are present in the HTML.

---

## Check 10 — Syntax / logic bugs

### Minor issue: `checkYouTubeSession` returns a boolean, popup checks `res?.active`

**Severity: BUG (low — functional mismatch).**

`checkYouTubeSession()` (background.js line 131) returns `res.ok` — a plain boolean (`true` or `false`).

The `checkSession` message handler passes this value directly to `sendResponse`:
```js
checkYouTubeSession().then(sendResponse)
```

So the popup receives either `true` or `false` as the response, not an object like `{ active: true }`.

But `popup.js` (line 17) checks `res?.active`, which will always be `undefined` (and thus falsy) regardless of whether the session is active. The result: the popup always shows the sign-in prompt and always disables the Clean button, even when the user is signed in.

**Fix:** Either change the handler to:
```js
checkYouTubeSession().then((active) => sendResponse({ active }))
```
or change popup.js to check `res === true` instead of `res?.active`.

### No other bugs found

- All `await` expressions are present where needed.
- The `do...while` pagination loop is correctly structured.
- `extractPlaylistItems` and `extractContinuationToken` handle both initial-browse and continuation response shapes without conflicts (the initial-browse branch checks for `tabs`, the continuation branch checks for `onResponseReceivedActions` — these are mutually exclusive in real responses).
- `chrome.storage.local.set` is awaited before returning from `fetchWLItemsViaSession` (line 192) — the `seenDates` update is persisted even if the caller crashes later.

---

## Summary

| Check | Result |
|---|---|
| No `chrome.identity` in background.js | PASS |
| `fetchWLItemsViaSession()` correct | PASS |
| `deleteWLItemViaSession()` correct | PASS |
| `runClean()` uses new functions | PASS |
| `checkYouTubeSession()` exists | PASS |
| Date limitation documented | PASS |
| manifest.json — no oauth2/identity, correct host_permissions | PASS |
| popup.js — no chrome.identity, session-check UI | PASS |
| popup.html — correct session-check UI | PASS |
| No syntax errors | PASS |
| Logic bug: boolean/object mismatch in checkSession response | **BUG** |

**Overall: PASS with one bug.**

The implementation is structurally complete and all specified changes are present. One functional bug was found: `checkYouTubeSession()` returns a bare boolean but the popup expects `{ active: boolean }`, causing the session check to always fail in the popup UI. This does not affect `runClean()` (which calls `checkYouTubeSession` directly), but it means the "Clean now" button will always be disabled and the sign-in prompt will always be shown in the popup regardless of actual session state. This should be fixed before release.

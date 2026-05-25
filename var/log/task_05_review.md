# Task 05 Review — Native OS Notifications

**Overall result: PASS**

---

## Checks

### 1. manifest.json — "notifications" permission
PASS. The `permissions` array contains `"storage"`, `"alarms"`, and `"notifications"` (line 37). Permission is present.

### 2. background.js — `notifyCleanResult(deleted, total)`
PASS.
- Function exists at line 321.
- Returns immediately if `deleted === 0` (line 322) — no notification fired on empty runs.
- Calls `chrome.notifications.create()` with:
  - Unique ID: `` `wl2devnull_${Date.now()}` `` (line 324)
  - `type: 'basic'` (line 325)
  - `iconUrl: 'icons/icon128.png'` (line 326)
  - Correct title and singular/plural message (lines 327–328)

### 3. background.js — `runClean()` integration
PASS.
- `notificationsEnabled` is destructured from `chrome.storage.sync.get` with default `true` (line 64).
- `notifyCleanResult(deleted, items.length)` is called inside the `try` block, after `appendHistory` succeeds (lines 108–110) — success path only.
- The `catch` block (lines 112–124) does **not** call `notifyCleanResult` — correct, no notification on error.

### 4. background.js — `onInstalled` defaults
PASS. `notificationsEnabled: true` is included in the `chrome.storage.sync.set()` call inside the `onInstalled` handler (line 18).

### 5. options.html — checkbox for notificationsEnabled
PASS.
- A `<label class="field">` block is present (lines 60–67).
- Contains `<input type="checkbox" id="notificationsEnabled" name="notificationsEnabled">` (line 63).
- Hint text reads "Shows a system notification when videos are removed." (line 66).
- Placed inside the "Automatic cleanup" card, after `intervalHours` and before the closing `</section>` — correct position.

### 6. options.js — DEFAULTS, load, save
PASS.
- `DEFAULTS` object includes `notificationsEnabled: true` (line 1).
- `loadSettings()` sets `document.getElementById('notificationsEnabled').checked = data.notificationsEnabled` (line 17).
- `onSave()` reads `notificationsEnabled` from the checkbox (line 41) and includes it in `chrome.storage.sync.set({ maxDays, enabled, intervalHours, notificationsEnabled })` (line 48).
- Pattern is consistent with how `enabled`, `maxDays`, and `intervalHours` are handled.

---

## Bugs or issues found

None. All requirements are met and the implementation is clean:

- Zero-delete guard is correct (`=== 0`, not `<= 0`, which is fine since `deleted` is an incrementing counter and cannot go negative).
- `notifyCleanResult` is intentionally **not** `await`ed — `chrome.notifications.create` accepts a callback but its Promise form is also valid; the fire-and-forget pattern here is acceptable for notifications.
- No notification is sent when `enabled === false` (function returns early before reaching the notification call), which is correct behavior.
- No notification is sent on session-check failure (early return before the try block), which is also correct.

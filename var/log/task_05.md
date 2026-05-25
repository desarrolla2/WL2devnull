# Task 05 — Native OS Notifications

## Summary

Added native OS notifications that fire after each successful automatic clean run,
controlled by a new `notificationsEnabled` setting exposed in the options page.

---

## Changes per file

### `manifest.json`
- Added `"notifications"` to the `permissions` array so `chrome.notifications` API
  is available to the service worker.

### `background.js`
- **`onInstalled` handler**: added `notificationsEnabled: true` to the initial
  `chrome.storage.sync.set()` call so the setting has a well-defined default on
  first install.
- **`runClean()`**: destructures `notificationsEnabled` (default `true`) from
  `chrome.storage.sync.get`. After `appendHistory` completes successfully (inside
  the `try` block), calls `notifyCleanResult(deleted, items.length)` when
  `notificationsEnabled` is `true`. Not called on errors.
- **`notifyCleanResult(deleted, total)`** (new function, placed before the storage
  helpers section):
  - Returns immediately if `deleted === 0` — no notification when nothing was removed.
  - Calls `chrome.notifications.create()` with `type: 'basic'`,
    `iconUrl: 'icons/icon128.png'`, and a unique ID `'wl2devnull_' + Date.now()`.

### `options.html`
- Added a new `<label class="field">` block inside the "Automatic cleanup" card,
  placed after the `intervalHours` select and before the closing `</section>` tag.
- Contains a `.toggle` checkbox (`id="notificationsEnabled"`) and a hint line
  "Shows a system notification when videos are removed."

### `options.js`
- `DEFAULTS` object: added `notificationsEnabled: true`.
- `loadSettings()`: reads `data.notificationsEnabled` and sets
  `document.getElementById('notificationsEnabled').checked`.
- `onSave()`: reads the checkbox value into `const notificationsEnabled`, includes
  it in the `chrome.storage.sync.set()` call alongside the other settings.

### `options.css`
- No changes required. The existing `.toggle`, `.slider`, `.field`, and `.field-hint`
  rules fully cover the new element's appearance.

---

## Notification message format

| Condition | Title | Message |
|---|---|---|
| `deleted > 0` | `Watch Later cleaned` | `N video removed (M remaining)` or `N videos removed (M remaining)` |
| `deleted === 0` | — | (no notification sent) |

The singular/plural form for "video/videos" is determined inline:
```js
const plural = deleted === 1 ? '' : 's';
`${deleted} video${plural} removed (${total - deleted} remaining)`
```

---

## `notificationsEnabled` integration with settings save/load

The new key follows exactly the same pattern as `enabled`, `maxDays`, and
`intervalHours`:

1. **Default on install**: set in `onInstalled` via `chrome.storage.sync.set`.
2. **Load**: `chrome.storage.sync.get(DEFAULTS)` — `DEFAULTS` now includes
   `notificationsEnabled: true`, so a missing key falls back to `true` automatically.
3. **Save**: `chrome.storage.sync.set({ maxDays, enabled, intervalHours, notificationsEnabled })`
   writes all four settings atomically on every form submission.
4. **Runtime read**: `runClean()` destructures `notificationsEnabled` from
   `chrome.storage.sync.get` alongside the other operational settings.

# Task 04 — Run history log

## Files changed

### background.js

**`runClean()` updates:**
- Added `const startTime = Date.now();` at the start of the active execution path (after the session check).
- On the success path: calls `appendHistory` with `{ timestamp, deleted, total, durationMs, error }` after `setStatus`.
  - `error` is `null` when all deletions succeed, or a JSON string of partial per-video errors if some deletes failed.
- On the catch (hard failure) path: calls `appendHistory` with `deleted: 0`, `total: 0`, and `error: err.message`.

**New function `appendHistory(record)`:**
```js
async function appendHistory(record) {
  const { history = [] } = await chrome.storage.local.get('history');
  const updated = [record, ...history].slice(0, 50);
  await chrome.storage.local.set({ history: updated });
}
```
- **Signature:** `appendHistory(record: HistoryEntry): Promise<void>`
- Reads `history` from `chrome.storage.local` (defaults to `[]`).
- Prepends the new record (newest entry is always index 0).
- Trims the array to a maximum of 50 entries.
- Writes the result back to `chrome.storage.local`.

### options.html

- Added a `<section class="card" id="history-section">` block **after** the `</form>` tag and before `<footer>`.
- The section contains:
  - A flex header row with an `<h2>Run history</h2>` and a `#btn-clear-history` button.
  - A `#history-container` div where the table (or empty-state message) is rendered by JS.

### options.js

- `init()` now also calls `await renderHistory()` and wires up the `click` listener on `#btn-clear-history`.
- **`renderHistory()`**: reads `history` from `chrome.storage.local`; if empty, shows a "No runs recorded yet." paragraph; otherwise builds and injects an HTML table with columns: Date | Deleted | Total | Duration | Status.
  - Date: `toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })`
  - Duration: `(durationMs / 1000).toFixed(1) + 's'`
  - Status: green "OK" or red "Error" (with the error string in a `title` tooltip attribute).
- **`onClearHistory()`**: removes the `history` key from `chrome.storage.local` and calls `renderHistory()` to refresh the table.
- **`escapeHtml(str)`**: utility to sanitize error strings placed in HTML `title` attributes.

### options.css

- Added styles for `.history-header`, `.btn-ghost`, `.history-empty`, `.history-table`, `.history-num`, `.history-status--ok`, and `.history-status--error`.

---

## How error cases are captured

| Scenario | `error` field in history record |
|---|---|
| All deletions succeed | `null` |
| Some deletions fail (partial) | JSON string: `[{"videoId":"…","error":"…"},…]` |
| Hard failure (e.g. Innertube browse throws) | `err.message` string |
| Unauthenticated (no session) | Not recorded — `runClean` returns early before `startTime` is set |

The unauthenticated path returns early before recording because there is no meaningful run to log (no API call attempted, no items processed).

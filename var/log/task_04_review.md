# Task 04 Review — Run history log

## Overall result: PASS

---

## Check 1: `appendHistory(record)` in background.js

**PASS**

- Function exists at lines 321-325.
- Reads `history` from `chrome.storage.local` with default `[]`.
- Prepends the new record using `[record, ...history]` (newest at index 0).
- Trims to 50 entries with `.slice(0, 50)`.
- Writes back with `chrome.storage.local.set({ history: updated })`.

Implementation matches spec exactly.

---

## Check 2: `runClean()` calls `appendHistory` on both paths with all 5 fields

**PASS**

**Success path (lines 100-106):**
```js
await appendHistory({
  timestamp: result.lastRun,   // ISO string
  deleted,                     // number
  total: items.length,         // number
  durationMs: Date.now() - startTime,  // number
  error: errorPayload,         // null or JSON string of partial errors
});
```
All 5 required fields present.

**Catch path (lines 112-118):**
```js
await appendHistory({
  timestamp,       // ISO string
  deleted: 0,      // 0 on hard failure
  total: 0,        // 0 on hard failure
  durationMs: Date.now() - startTime,
  error: err.message,
});
```
All 5 required fields present.

Note: `startTime` is set before the `try` block (line 74), so `durationMs` is correctly computed in both paths.

---

## Check 3: options.html — History section

**PASS**

- `<section class="card" id="history-section">` exists after `</form>` and before `<footer>` (lines 88-96).
- Contains `.history-header` div with `<h2>Run history</h2>` and `#btn-clear-history` button.
- Contains `#history-container` div for JS-rendered content.
- Structure is correctly outside the `<form>` element, preventing unintended form submission behavior.

---

## Check 4: options.js

### History loaded on init

**PASS** — `init()` calls `await renderHistory()` (line 6) and wires `click` listener on `#btn-clear-history` (line 9).

### Table rendered with correct columns

**PASS** — `renderHistory()` (lines 67-106) builds a table with columns: Date | Deleted | Total | Duration | Status. Matches spec.

### "Clear history" button

**PASS** — `onClearHistory()` (lines 108-111):
- Removes `history` key via `chrome.storage.local.remove('history')`.
- Calls `renderHistory()` to refresh the display.

### XSS safety (error strings in HTML attributes)

**PASS** — `escapeHtml(str)` (lines 113-119) escapes `&`, `<`, `>`, and `"` before placing error strings in the `title` attribute. The four substitutions are sufficient to prevent attribute injection: the `"` escape prevents breaking out of the double-quoted attribute, and `<`/`>` prevent tag injection if the browser ever reflects the title text as HTML. No raw `entry.error` is injected into innerHTML without going through `escapeHtml`.

One minor observation: `entry.deleted` and `entry.total` are numbers coming from the history record. They are interpolated directly into innerHTML (`${entry.deleted}`, `${entry.total}`). This is safe because these fields are always written as numbers by `appendHistory` and JavaScript will coerce them to strings like `"0"` or `"42"`. No XSS risk here.

---

## Check 5: options.css — History styles

**PASS**

All required classes are present (lines 183-232):

| Class | Present |
|---|---|
| `.history-header` | Yes (line 184) |
| `.btn-ghost` | Yes (line 190) |
| `.history-empty` | Yes (line 199) |
| `.history-table` | Yes (line 206) |
| `.history-num` | Yes (line 228) |
| `.history-status--ok` | Yes (line 231) |
| `.history-status--error` | Yes (line 232) |

Styles are reasonable: table is full-width, collapsed borders, alternating row borders, color-coded status cells (green OK, red Error with `cursor: help`).

---

## Bugs and issues found

None. No functional bugs, no XSS vulnerabilities, no missing fields or handlers.

One cosmetic note: the `.card h2` style applies `border-bottom: 1px solid #f0f0f0` globally, but the history section wraps its `<h2>` inside `.history-header` (a flex row). The border will still render under the h2 text, but it will not span the full card width since the h2 is now a flex child rather than a block. This is a pre-existing layout interaction, not a regression introduced by Task 04, and does not affect functionality.

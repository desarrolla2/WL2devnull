# WL2devnull — CLAUDE.md

Chrome extension (Manifest V3) that automatically removes YouTube Watch Later videos older than a configured number of days. Planned evolution includes AI-powered features (smart prioritization, content analysis) and a full open-source release.

---

## Project layout

```
WL2devnull/
├── manifest.json          # MV3 manifest — permissions, oauth2, service worker
├── background.js          # Service worker: alarm scheduling, YouTube API, auth
├── popup.html/css/js      # Toolbar popup: status display, manual run, login/logout
├── options.html/css/js    # Settings page: maxDays, intervalHours, enable/disable
├── icons/                 # icon16/48/128.png (generate via generate_icons.html)
├── _locales/              # i18n (planned): en/, es/
├── tests/                 # Unit tests (planned): Vitest
├── .github/workflows/     # CI/CD (planned): lint, test, zip build
└── Dockerfile             # Docker test runner (planned)
```

---

## Tech stack

| Layer | Choice |
|---|---|
| Runtime | Chrome Extension Manifest V3, ES2022 modules |
| Auth | `chrome.identity` + Google OAuth2 (YouTube scope) |
| External API | YouTube Data API v3 — `playlistItems` list/delete |
| Storage | `chrome.storage.sync` (settings) + `chrome.storage.local` (state/log) |
| Scheduling | `chrome.alarms` (daily, configurable) |
| Notifications | `chrome.notifications` (native OS — planned) |
| Linting | ESLint (see `.eslintrc.json`) |
| Tests | Vitest + `@vitest/coverage-v8` (planned) |
| CI | GitHub Actions (planned) |
| i18n | `chrome.i18n` with `_locales/en` + `_locales/es` (planned) |
| AI | Claude API / Anthropic SDK (planned — smart video prioritization) |

---

## Core data flow

```
chrome.alarms.onAlarm
  └─► runClean()
        ├─► getAuthToken()          // chrome.identity (non-interactive)
        ├─► fetchAllWLItems()       // GET /playlistItems?playlistId=WL (paginated)
        ├─► filter items > maxDays  // snippet.publishedAt < cutoff
        ├─► deletePlaylistItem()    // DELETE /playlistItems?id=…  (per item)
        └─► setStatus()             // chrome.storage.local → popup reads this
```

Manual trigger from popup sends `{ action: 'runNow' }` via `chrome.runtime.sendMessage`.

---

## Key configuration (chrome.storage.sync)

| Key | Default | Description |
|---|---|---|
| `maxDays` | `45` | Videos older than this (days) are deleted |
| `enabled` | `true` | Master switch |
| `intervalHours` | `24` | Alarm period |

## State (chrome.storage.local)

| Key | Description |
|---|---|
| `lastRun` | ISO timestamp of last execution |
| `lastDeleted` | Count of videos deleted in last run |
| `lastTotal` | Total WL items found in last run |
| `lastError` | Error string or null |
| `history` | Array of run records (planned) |
| `totalDeleted` | Cumulative counter since install (planned) |

---

## Development workflow

### Load unpacked

1. `chrome://extensions/` → enable Developer mode
2. **Load unpacked** → select this folder
3. Copy the Extension ID shown
4. Google Cloud Console → OAuth client → paste Extension ID

### Lint

```bash
npm run lint
```

### Tests (once configured)

```bash
npm test
npm run test:coverage
```

### Build ZIP for Chrome Web Store

```bash
npm run build   # produces dist/wl2devnull-<version>.zip
```

---

## Planned features & status

| Feature | Status | Notes |
|---|---|---|
| Session-based auth (no API key) | Planned | Use existing browser YouTube session via DOM/cookies instead of OAuth |
| Run history log | Planned | Store last N runs in `chrome.storage.local` key `history` |
| Native OS notifications | Planned | `chrome.notifications.create()` after each auto-clean |
| i18n (en + es) | Planned | `_locales/en/messages.json`, `_locales/es/messages.json` |
| Cumulative stats | Planned | `totalDeleted` counter in popup |
| Test suite (Vitest) | Planned | Unit tests for date filtering, API mocks, chrome.* stubs |
| GitHub Actions CI/CD | Planned | Lint + test on PR; ZIP packaging + CWS publish on tag |
| Docker test runner | Planned | `Dockerfile` to run lint/tests in CI without local Node setup |
| AI features | In design | Smart prioritization: surface videos worth keeping; content tagging via Claude API |
| CSP / MV3 compliance | Pending review | Ensure `content_security_policy` passes CWS review |

---

## AI feature design (WIP)

The AI layer will use the **Anthropic Claude API** (claude-sonnet-4-6 or newer) to add intelligent behavior on top of the raw date-based deletion:

- **Smart keep/delete scoring**: given a video's title, channel, and age, return a score 0–1 recommending deletion — the user can configure an AI threshold alongside `maxDays`
- **Content tagging**: auto-label WL items by topic so the popup can show a breakdown
- **Batch summarization**: after each clean run, summarize what was removed in plain language

Implementation notes:
- Call Claude API from the **service worker** (background.js) — not from content scripts
- API key stored in `chrome.storage.sync` (encrypted) or via a small backend proxy to avoid leaking keys in extension code
- Use **prompt caching** (`cache_control: { type: "ephemeral" }`) for the system prompt to reduce latency and cost on repeated calls
- Graceful degradation: if Claude API is unavailable or key not set, fall back to date-only logic silently

---

## Conventions

- **Language**: all code, comments, commit messages, and docs in **English**
- **No `var`**: use `const`/`let` only
- **Single quotes**, 2-space indent, semicolons required (enforced by ESLint)
- **No comments** explaining what code does — names should be self-evident; only add a comment for a non-obvious constraint or workaround
- **No `console.log`** in production code (ESLint warns)
- Prefer `async/await` over raw Promise chains
- Chrome API calls always go through thin wrapper functions (e.g. `getAuthToken`, `setStatus`) to keep business logic testable

---

## Auth notes

`chrome.identity.getAuthToken` is used with `interactive: false` in the background (silent refresh) and `interactive: true` from the popup login button. The token is **not stored** — Chrome manages its lifecycle. Revocation calls both `removeCachedAuthToken` and the Google revoke endpoint.

---

## MV3 constraints to keep in mind

- Service workers **terminate** after ~30 s of inactivity — avoid holding state in module-level variables; always read from `chrome.storage`
- `fetch` is available in service workers (no XMLHttpRequest needed)
- No `eval`, no remote code injection — CSP is strict
- Alarm minimum period is 1 minute in production (Chrome enforces this)

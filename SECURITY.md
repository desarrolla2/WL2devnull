# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in WL2devnull, **please do not open a public GitHub issue**. Instead, use GitHub's private vulnerability reporting feature:

1. Go to the **Security** tab of this repository on GitHub.
2. Click **"Report a vulnerability"** to open a private security advisory draft.
3. Fill in the details: a description of the vulnerability, steps to reproduce it, affected versions, and any potential impact you have identified.

If you are unable to use the GitHub advisory flow, contact the maintainers directly via the email listed in the repository's GitHub profile.

We aim to acknowledge reports within **5 business days** and provide a resolution timeline as soon as possible. We ask that you give us a reasonable amount of time to address the issue before any public disclosure (coordinated disclosure).

---

## Data Access and Privacy

WL2devnull accesses the following data:

| Data | How it is used | Where it is stored |
|---|---|---|
| **YouTube OAuth token** | Authenticates requests to the YouTube Data API v3 to list and delete Watch Later playlist items on your behalf | Managed by `chrome.identity` (Chrome's built-in OAuth handler); the token is held in memory by Chrome and never written to disk by this extension |
| **User preferences** (max age in days, check interval) | Controls when and how many videos are deleted | `chrome.storage.sync` — synced across your Chrome profile devices via Google's infrastructure |
| **Runtime state** (last run timestamp, count of deleted videos) | Displayed in the popup for informational purposes | `chrome.storage.local` — stored locally on your device only |

**No data is ever sent to third-party servers.** All API calls go directly from your browser to Google's YouTube Data API (`googleapis.com`). The extension has no backend, no analytics, and no telemetry of any kind.

---

## Permissions Justification

| Permission | Reason |
|---|---|
| `identity` | Required to obtain a YouTube OAuth token via Chrome's built-in OAuth2 flow |
| `storage` | Required to persist user preferences and runtime state |
| `alarms` | Required to schedule the daily cleanup job |
| `https://www.googleapis.com/*` | Required to call the YouTube Data API v3 |

[![CI](https://github.com/yourusername/wl2devnull/actions/workflows/ci.yml/badge.svg)](https://github.com/yourusername/wl2devnull/actions/workflows/ci.yml)

# WL2devnull

**WL2devnull** is a Chrome extension (Manifest V3) that automatically removes YouTube Watch Later videos that have been sitting in your queue for too long. Set a threshold in days — anything older
gets deleted on a schedule, silently, without requiring an API key or developer credentials.

No OAuth setup, no Google Cloud Console. The extension talks to YouTube through your existing browser session.

---

## Screenshot

<!-- TODO: add a screenshot or GIF of the popup and options page once available -->
*No screenshot available yet. One will be added before the first public release.*

---

## Installation

### From the Chrome Web Store

> *Not yet published. This section will be updated with the store link once the extension is available.*

### Developer mode (load unpacked)

Use this method to run the extension from source without publishing it.

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/wl2devnull.git
   cd wl2devnull
   ```

2. Open Chrome and navigate to `chrome://extensions/`.

3. Enable **Developer mode** (toggle in the top-right corner).

4. Click **Load unpacked** and select the cloned repository folder.

5. The extension is now active. Click its icon in the toolbar to open the popup.

> No API key, OAuth client, or Google Cloud project is required. The extension uses your existing YouTube login session.

---

## Configuration

Open the settings page by clicking **Settings** in the popup, or by navigating to the extension's options via `chrome://extensions/`.

| Setting                      | Default           | Description                                                                                                            |
|------------------------------|-------------------|------------------------------------------------------------------------------------------------------------------------|
| **Enable automatic cleanup** | On                | Master switch. When off, no automatic runs occur and the alarm is cancelled.                                           |
| **Remove videos older than** | 45 days           | Videos added to Watch Later more than this many days ago will be deleted. Accepts values from 1 to 365.                |
| **Check frequency**          | Once a day (24 h) | How often the extension checks and cleans your Watch Later list. Options: every 6 h, 12 h, 24 h, 48 h, or once a week. |
| **Enable notifications**     | On                | Shows a native OS notification after each automatic clean run that removes at least one video.                         |

Settings are synced across your Chrome profile via `chrome.storage.sync`. The last-run timestamp and deleted-video counts are stored locally via `chrome.storage.local`.

---

## How it works

1. On install (and on each browser startup), a `chrome.alarms` periodic alarm is registered according to the configured check frequency.
2. When the alarm fires, the service worker calls YouTube's Innertube API using your active browser session — no API key required.
3. All items in the Watch Later playlist are fetched (with pagination). Any item whose `addedAt` date is older than `maxDays` is deleted via an Innertube API call.
4. The popup and options page display the result: timestamp, number of videos removed, and total videos found.
5. If notifications are enabled, a native OS notification is shown when videos are removed.

You can also trigger a clean run manually at any time by clicking **Clean now** in the popup.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for:

- How to load the extension in developer mode
- Code style guidelines (ES2022, no frameworks, ESLint)
- How to run the linter and tests
- How to submit a pull request
- How to report bugs

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for the full text.

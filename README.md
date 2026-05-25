# WL2devnull

![CI](https://github.com/<your-org>/<your-repo>/actions/workflows/ci.yml/badge.svg)

Chrome extension that automatically removes **Watch Later** videos from YouTube that have been in the list for more than N days (default: 45 days).

---

## Project structure

```
WL2devnull/
├── manifest.json          # Manifest V3
├── background.js          # Service worker (alarm + YouTube API logic)
├── popup.html / .css / .js
├── options.html / .css / .js
├── icons/
│   ├── icon.svg           # Vector source
│   ├── icon16.png         # ← generated with generate_icons.html
│   ├── icon48.png
│   └── icon128.png
└── generate_icons.html    # Open in the browser to export the PNGs
```

---

## Initial setup (before installing or publishing)

### 1. Create a project in Google Cloud Console

1. Go to <https://console.cloud.google.com>
2. Create a new project and name it **WL2devnull**
3. Enable the **YouTube Data API v3** (APIs & Services → Enable APIs)
4. Go to **OAuth consent screen** → External → fill in the required fields
5. Under **Credentials** → Create Credentials → **OAuth client ID**
    - Application type: **Chrome Extension**
    - Extension Item ID: (obtained after loading the unpacked extension)
6. Copy the generated Client ID

### 2. Paste the Client ID in manifest.json

```json
"oauth2": {
  "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
  ...
}
```

### 3. Generate the PNG icons

Open `generate_icons.html` in Chrome, download the three files, and place them in `icons/`.

---

## Installing in developer mode

1. Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. **Load unpacked** → select this folder
4. Copy the **Extension ID** that appears
5. Go back to Google Cloud → edit the OAuth client → paste the Extension ID

---

## Publishing to Chrome Web Store

1. Package: in `chrome://extensions/` → **Pack extension** → generates the `.crx` and the `.pem` key (save the `.pem`)
2. Go to <https://chrome.google.com/webstore/devconsole>
3. Upload the ZIP of the folder (not the .crx for publication)
4. Complete the listing: icons, screenshots, description
5. Submit for review

---

## Docker

Run tests and lint without installing Node locally:

```bash
docker compose run test
```

Build the distribution ZIP (output goes to `./dist/`):

```bash
docker compose run build
```

---

## How it works

- **Periodic alarm** (`chrome.alarms`): runs once a day by default (configurable)
- **OAuth2** (`chrome.identity`): authentication delegated to Google, no manual token management
- **YouTube Data API v3**: lists items from the `WL` (Watch Later) playlist and deletes those exceeding the configured day threshold using the `snippet.publishedAt` field (the date the video was added to the list)
- Settings (days, interval) are stored in `chrome.storage.sync` (synced across devices)
- State (last run, deleted videos count) is stored in `chrome.storage.local`

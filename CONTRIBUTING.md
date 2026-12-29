# Contributing to WL2devnull

Thank you for your interest in contributing to WL2devnull! This guide covers everything you need to get started.

---

## Table of Contents

- [Loading the Extension in Developer Mode](#loading-the-extension-in-developer-mode)
- [Generating Icons](#generating-icons)
- [Code Style Guidelines](#code-style-guidelines)
- [Running Tests](#running-tests)
- [Submitting a Pull Request](#submitting-a-pull-request)
- [Reporting Bugs](#reporting-bugs)

---

## Loading the Extension in Developer Mode

1. **Clone the repository:**
   ```bash
   git clone https://github.com/desarrolla2/WL2devnull.git
   cd WL2devnull
   ```

2. **Set up your Google OAuth Client ID** (required for the extension to authenticate with YouTube):
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a project, enable the YouTube Data API v3, and create an OAuth Client ID (Application type: Chrome Extension)
   - Paste the Client ID into `manifest.json` under `oauth2.client_id`

3. **Load the extension in Chrome:**
   - Open `chrome://extensions/`
   - Enable **Developer mode** (toggle in the top-right corner)
   - Click **Load unpacked** and select the cloned repository folder
   - Copy the **Extension ID** that appears and update your Google Cloud OAuth client with it

4. The extension is now active. You can open the popup by clicking the extension icon in the toolbar, or visit the options page via the extension details.

---

## Generating Icons

The repository includes `generate_icons.html`, a self-contained browser tool to export the extension icons as PNG files.

1. Open `generate_icons.html` directly in Chrome (File > Open, or drag it into a tab)
2. Click the download buttons to export `icon16.png`, `icon48.png`, and `icon128.png`
3. Place the generated files in the `icons/` directory, replacing any placeholders

There is no build step required — the icons are plain PNG files checked in alongside the source.

---

## Code Style Guidelines

WL2devnull is intentionally kept simple: **vanilla JavaScript, no build step, no frameworks**.

- **Language:** ES2022+ (supported natively by Chrome; no transpilation needed)
- **Modules:** Use ES module syntax (`import`/`export`) where supported by the Chrome extension context (background service worker uses `"type": "module"`)
- **No dependencies:** Do not introduce npm packages or bundlers without prior discussion in an issue
- **Formatting:**
  - 2-space indentation
  - Single quotes for strings
  - Semicolons at end of statements
  - Descriptive variable names; avoid single-letter names outside loop counters
- **Comments:** Write comments for non-obvious logic, especially around Chrome API calls and YouTube API pagination
- **Linting:** Run `npm run lint` before submitting (requires Node >= 18 and `eslint` installed globally or via `npx`)
- **No console.log in production code:** Use conditional logging guarded by a debug flag if needed

---

## Running Tests

### Linter

```bash
npm install   # first time only — installs ESLint and its dependencies
npm run lint
```

### Unit tests

> **Note:** The Vitest-based unit test suite is not yet implemented. It is tracked as a planned feature. Once available, tests will be runnable with:
>
> ```bash
> npm test
> npm run test:coverage
> ```
>
> Until then, verify changes manually by loading the unpacked extension in Chrome (see above) and exercising the affected functionality.

---

## Submitting a Pull Request

1. **Fork** the repository and create a branch from `main`:
   ```bash
   git checkout -b feature/my-improvement
   ```

2. **Make your changes.** Keep commits focused and descriptive:
   ```bash
   git commit -m "fix: handle empty Watch Later playlist gracefully"
   ```

3. **Test manually** by loading the unpacked extension in Chrome and verifying the affected functionality works as expected.

4. **Run the linter:**
   ```bash
   npm run lint
   ```

5. **Open a Pull Request** against the `main` branch. In the PR description:
   - Explain what the change does and why it is needed
   - Reference any related issues (e.g., `Closes #42`)
   - Include screenshots or recordings if the change affects the UI

6. A maintainer will review your PR. Please be responsive to feedback — PRs with no activity for 30 days may be closed.

---

## Reporting Bugs

1. Search [existing issues](https://github.com/desarrolla2/WL2devnull/issues) to check whether the bug has already been reported.
2. If not, open a new issue and include:
   - Chrome version and OS
   - Extension version (visible in `chrome://extensions/`)
   - Steps to reproduce the problem
   - Expected vs. actual behavior
   - Any error messages from the Chrome DevTools console (right-click the extension popup > Inspect, or open the service worker DevTools from `chrome://extensions/`)
3. For security-related bugs, please follow the [Security Policy](SECURITY.md) instead of opening a public issue.

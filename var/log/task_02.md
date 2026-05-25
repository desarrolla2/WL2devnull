# Task 02 — Prepare project for open source

Date: 2026-05-25

---

## Files modified

### `SECURITY.md`

**Changed:** The vulnerability reporting instructions previously told reporters to open a public GitHub issue with a "security" label. This directly contradicts the principle of private disclosure (
the file itself says "do not open a public GitHub issue"). Replaced with instructions to use GitHub's built-in private security advisory feature (Security tab → "Report a vulnerability"), with a
fallback to direct email contact. Added "coordinated disclosure" phrasing and made the 5-business-day acknowledgment SLA more prominent.

### `CONTRIBUTING.md`

**Changed:** Added a dedicated **Running Tests** section (with updated Table of Contents entry) placed between Code Style Guidelines and Submitting a Pull Request. The section covers:

- Running the linter (`npm install` + `npm run lint`)
- An honest note that the Vitest unit test suite is not yet implemented, with the commands that will be used once it is, and interim guidance to test manually via the unpacked extension

---

## Files already correct — no changes made

| File         | Status                                                                                                                                                                                                                                                                                 |
|--------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `LICENSE`    | Valid MIT license, correct copyright holder ("WL2devnull Contributors"), no changes needed                                                                                                                                                                                             |
| `.gitignore` | Already excludes `node_modules/`, `dist/`, `.env`/`.env.local`/`.env.*.local`, `.DS_Store`, `.AppleDouble`, `.LSOverride`, `Thumbs.db`, `.idea/`, `.vscode/`, `*.pem`, `*.crx`, `web-ext-artifacts/`, log files, and temp dirs — fully appropriate for a Node/Chrome Extension project |

---

## Credential and personal data scan

All source files (`background.js`, `popup.js`, `options.js`, `options.html`, `popup.html`, `options.css`, `popup.css`, `manifest.json`, `package.json`, `.eslintrc.json`) were reviewed.

**No real secrets or credentials found.**

Findings:

| Location                                                  | Value                                                    | Assessment                                                                                                              |
|-----------------------------------------------------------|----------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------|
| `manifest.json` → `oauth2.client_id`                      | `YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com` | **Placeholder** — intentional template value, not a real credential. Safe to publish.                                   |
| `package.json` → `repository.url`, `bugs.url`, `homepage` | `https://github.com/<your-org>/wl2devnull.git` etc.      | **Placeholder** — must be updated with the real GitHub org/repo name before publishing, but contains no sensitive data. |
| `CONTRIBUTING.md` → two GitHub links                      | `https://github.com/<your-org>/wl2devnull/...`           | **Placeholder** — same as above.                                                                                        |
| `.idea/` directory                                        | IDE workspace files                                      | Present on disk but already excluded by `.gitignore` — will not be committed.                                           |

No API keys, OAuth tokens, passwords, private keys, real email addresses, or personal identifiers were found in any tracked file.

---

## Summary

Two files required updates; three were already publication-ready. The repository is now safe to push to GitHub as an open-source project, with the only remaining action before publishing being to
replace the `<your-org>` placeholders in `package.json` and `CONTRIBUTING.md` with the actual GitHub organization/username.

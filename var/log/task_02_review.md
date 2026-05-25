# Task 02 Review — Prepare project for open source

Date: 2026-05-25
Reviewer: Claude Code (automated)
Overall result: **PASS**

---

## Item-by-item findings

### 1. LICENSE

**PASS**

The file exists and contains a complete, standard MIT License text.

- Copyright line: `Copyright (c) 2025 WL2devnull Contributors` — generic, not tied to any individual or company.
- All required MIT clauses are present (grant, conditions, no-warranty disclaimer).
- No alterations or omissions detected.

---

### 2. .gitignore

**PASS**

All required exclusions from the task specification are present:

| Required pattern | Present                                    |
|------------------|--------------------------------------------|
| `node_modules/`  | Yes                                        |
| `dist/`          | Yes                                        |
| `.env`           | Yes (plus `.env.local` and `.env.*.local`) |
| `.DS_Store`      | Yes                                        |
| `.idea/`         | Yes                                        |
| `.vscode/`       | Yes                                        |

Additional useful exclusions also present: `*.crx`, `*.pem`, `build/`, `web-ext-artifacts/`, Windows thumbnail files, Linux backup files (`*~`), log files, and temp directories.

---

### 3. Credential and personal data scan

**PASS — no real secrets found**

All tracked source files were scanned: `background.js`, `popup.js`, `options.js`, `options.html`, `popup.html`, `options.css`, `popup.css`, `manifest.json`, `package.json`, `.eslintrc.json`,
`README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `TODO.md`.

Patterns checked:

- Google API keys (`AIza…`)
- OAuth tokens (`ya29.…`)
- Real OAuth client IDs (`<digits>.apps.googleusercontent.com` with actual digits)
- Anthropic/OpenAI API keys (`sk-…`)
- Hardcoded password/secret/token assignments
- PEM private keys
- Real email addresses (personal or corporate)
- Personal identifiers (`dgonzalez`, `strongholdam`, `devtia`)

Findings:

| Location                             | Value                                                    | Assessment                                                |
|--------------------------------------|----------------------------------------------------------|-----------------------------------------------------------|
| `manifest.json` → `oauth2.client_id` | `YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com` | Placeholder — safe                                        |
| `package.json`, `CONTRIBUTING.md`    | `https://github.com/<your-org>/wl2devnull/…`             | Placeholder — safe                                        |
| `background.js`                      | `token` variable names and `Bearer ${token}` usage       | Runtime OAuth token managed by Chrome; no hardcoded value |

No real credentials, no personal email addresses, no private identifiers found in any file.

---

### 4. CONTRIBUTING.md — three required sections

**PASS**

All three required sections are present and substantive:

**Dev mode loading** (section: "Loading the Extension in Developer Mode")

- Step-by-step: clone, set up OAuth client ID, load unpacked in `chrome://extensions/`, copy Extension ID back to Google Cloud Console.
- Complete and actionable.

**Running tests** (section: "Running Tests")

- Covers `npm install` + `npm run lint` for the linter.
- Honestly documents that the Vitest unit test suite is not yet implemented, gives the future commands (`npm test`, `npm run test:coverage`), and provides interim manual testing guidance.
- Accurate and not misleading.

**Submitting PRs** (section: "Submitting a Pull Request")

- Covers fork, branch naming, commit message format, manual testing, lint, and PR description expectations.
- Includes reviewer SLA (30-day inactivity policy).
- Complete and actionable.

---

### 5. SECURITY.md — vulnerability reporting process

**PASS**

The file contains a clear, non-contradictory reporting process:

- Explicitly instructs reporters **not** to open a public GitHub issue.
- Primary channel: GitHub's built-in private security advisory (Security tab → "Report a vulnerability").
- Fallback: direct email to maintainers via the GitHub profile.
- Acknowledgment SLA: 5 business days.
- Coordinated disclosure requested before any public disclosure.

The task report noted that an earlier version contradicted itself (telling users to open a public issue with a "security" label while also saying not to open a public issue). The reviewed version has
no such contradiction — the instruction is consistent throughout: private advisory first, email as fallback.

The file also includes a Data Access/Privacy table and Permissions Justification table, which strengthen the publication readiness but are not required by the task spec.

---

## Issues found

None. All five items meet the pass criteria.

---

## Remaining actions before publishing (informational, not blocking)

The task report correctly identified one non-security item still requiring manual action: the `<your-org>` placeholders in `package.json` and `CONTRIBUTING.md` must be replaced with the actual GitHub
organization or username before the repository is made public. These contain no sensitive data and do not affect the PASS verdict.

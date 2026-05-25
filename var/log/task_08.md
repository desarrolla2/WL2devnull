# Task 08 — CI/CD pipeline with GitHub Actions

## Files created / modified

| Path | Action |
|---|---|
| `.github/workflows/ci.yml` | Created |
| `.github/workflows/release.yml` | Created |
| `README.md` | Modified — CI badge added after the first heading |

---

## ci.yml — triggers and job structure

**Triggers:**
- `push` to the `main` branch
- `pull_request` (any branch)

**Jobs (run in parallel, independent):**

- `lint` — checks out the repo, sets up Node 20.x with npm cache, runs `npm ci` then `npm run lint` (ESLint)
- `test` — same setup, runs `npm ci` then `npm test` (Vitest)

Both jobs use `ubuntu-latest` and pin action versions to `@v4`.

---

## release.yml — triggers and job structure

**Trigger:**
- `push` of tags matching the pattern `v*.*.*` (semantic version tags, e.g. `v1.2.3`)

**Job `build` (single, sequential steps):**

1. `actions/checkout@v4` — full checkout
2. `actions/setup-node@v4` — Node 20.x with npm cache
3. `npm ci` — clean install of dev dependencies
4. `npm run build` — produces a ZIP under `dist/` (uses the existing build script in `package.json`)
5. `actions/upload-artifact@v4` — uploads `dist/*.zip` as the artifact named `extension-zip`; fails the job if no file is found (`if-no-files-found: error`)
6. `softprops/action-gh-release@v2` — creates a GitHub Release for the pushed tag and attaches `dist/*.zip` as a release asset

The job has `permissions: contents: write` so the release action can create the release and upload assets without requiring a PAT.

---

## How the release ZIP upload works

When a tag like `v1.2.0` is pushed:

1. The `release.yml` workflow is triggered.
2. `npm run build` packages the extension into `dist/wl2devnull-<version>.zip`.
3. `actions/upload-artifact@v4` stores the ZIP as a workflow artifact (visible in the Actions run UI, downloadable for 90 days by default).
4. `softprops/action-gh-release@v2` automatically creates a GitHub Release named after the tag and uploads the same ZIP as a downloadable release asset — making it publicly accessible from the repository's Releases page.

---

## Notes

- The `<your-org>/<your-repo>` placeholder in the README badge must be replaced with the real GitHub org/repo path once the repository is created.
- The `npm run build` script (defined in `package.json`) must produce a file matching `dist/*.zip`; if the output path changes, update the `files:` field in `release.yml` accordingly.

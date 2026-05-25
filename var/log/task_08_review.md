# Task 08 Review — CI/CD pipeline with GitHub Actions

**Overall result: PASS**

---

## Files checked

### `.github/workflows/ci.yml`

- Trigger on `push` to `main`: present
- Trigger on `pull_request` (any branch): present
- Two parallel jobs (`lint`, `test`): present — they have no `needs:` dependency, so they run in parallel
- Both jobs run on `ubuntu-latest`: confirmed
- Both jobs use `actions/checkout@v4`: confirmed (no `@latest`)
- Both jobs use `actions/setup-node@v4` with `node-version: '20.x'` and `cache: 'npm'`: confirmed
- Both jobs run `npm ci` then their respective script (`npm run lint` / `npm test`): confirmed

No issues found.

### `.github/workflows/release.yml`

- Trigger on tag push matching `v*.*.*`: confirmed
- Single `build` job on `ubuntu-latest`: confirmed
- `permissions: contents: write`: confirmed (required for `softprops/action-gh-release` to create releases and upload assets)
- `actions/checkout@v4`: confirmed
- `actions/setup-node@v4` with Node 20.x and npm cache: confirmed
- `npm ci` + `npm run build`: confirmed
- `actions/upload-artifact@v4` uploading `dist/*.zip` with `if-no-files-found: error`: confirmed
- `softprops/action-gh-release@v2` creating GitHub Release with `dist/*.zip` attached: confirmed

No `@latest` pins anywhere. All action versions are explicitly pinned.

### `README.md`

- CI badge present on line 3, immediately after the `# WL2devnull` heading:
  ```
  ![CI](https://github.com/<your-org>/<your-repo>/actions/workflows/ci.yml/badge.svg)
  ```
- Badge points to the correct workflow file (`ci.yml`)
- Placeholder `<your-org>/<your-repo>` is noted in `task_08.md` as intentional — must be replaced once the repository is created on GitHub. This is acceptable for now.

### Action version audit (no `@latest` allowed)

| Action | Version used |
|---|---|
| `actions/checkout` | `@v4` |
| `actions/setup-node` | `@v4` |
| `actions/upload-artifact` | `@v4` |
| `softprops/action-gh-release` | `@v2` |

All versions are explicitly pinned. No `@latest` usage found.

---

## Issues found

None. All requirements are satisfied.

---

## Notes

- The `<your-org>/<your-repo>` placeholder in the README badge is not a defect — it is a deliberate placeholder documented in `task_08.md`. It must be updated once the GitHub repository is created.
- `softprops/action-gh-release@v2` is a third-party action (not an `actions/*` official action). It is widely used and pinned to `@v2`, which is acceptable per the task requirements (the requirement only forbids `@latest`).

# Task 06 Review — Docker for tests and build

## Overall result: PASS

---

## Files checked

### Dockerfile
- **Base image**: `node:20-alpine` — correct.
- **Stage `deps`**: present; runs `npm ci` after copying `package*.json`. Correct.
- **Stage `test`**: present; extends `deps`, copies source, runs `npm run lint && npm test`. Correct.
- **Stage `build`**: present; extends `deps`, copies source, runs `npm run build`. Correct.
- All three required stages exist with the correct base image and commands.

### docker-compose.yml
- **`test` service**: present; targets the `test` stage; no volume mount. Correct.
- **`build` service**: present; targets the `build` stage; volume `./dist:/app/dist` mounts the output directory to the host. Correct.
- Both services present and configured as required.

### .dockerignore
- Excludes `node_modules/` — present.
- Excludes `dist/` — present.
- Excludes `.git/` — present.
- Excludes `var/` — present.
- Also excludes `*.log`, `.env*`, `.DS_Store`, `.idea/` — appropriate additions.
- All required exclusions present.

### README.md
- **Docker section** present (line 73–86).
- Documents `docker compose run test` command with description. Correct.
- Documents `docker compose run build` command with description. Correct.
- Both required commands documented.

---

## Issues found

None. All files are present, all required elements are in place, and the implementation matches the task specification exactly.

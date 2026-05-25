# Task 06 — Docker for tests and build

## Files created or modified

| File | Action |
|---|---|
| `Dockerfile` | Created |
| `docker-compose.yml` | Created |
| `.dockerignore` | Created |
| `README.md` | Modified — added "Docker" section |

## Docker stage structure

The Dockerfile uses three named stages sharing a common base:

- **`deps`** (`node:20-alpine`): installs dependencies via `npm ci` from `package*.json` only. Keeps this layer cacheable — it only invalidates when lock files change.
- **`test`** (extends `deps`): copies all source files, runs `npm run lint` then `npm test`. The build fails fast if lint or tests fail.
- **`build`** (extends `deps`): copies all source files, runs `npm run build`. The `docker-compose.yml` mounts `./dist` as a volume so the generated ZIP is written directly to the host.

Both `test` and `build` reuse the `node_modules` layer installed in `deps` via `COPY --from=deps` (implicit in the `FROM deps AS ...` inheritance — no separate COPY needed because `WORKDIR /app` and `node_modules` are already in the layer).

## Notable decisions

- **`node:20-alpine`**: minimal footprint, matches the `engines.node >= 18` constraint in `package.json` while pinning to an LTS major version for reproducibility.
- **`npm ci`** (not `npm install`): ensures a clean, lock-file-driven install suitable for CI environments; fails if `package-lock.json` is absent or out of sync.
- **Volume mount in `build` service**: `./dist:/app/dist` maps the container's output directory to the host, so the ZIP is immediately available without a `docker cp` step.
- **`.dockerignore`** excludes `node_modules/`, `dist/`, `.git/`, `var/`, logs, and editor artifacts to keep the build context small and avoid polluting the image with local state.
- The `test` service in `docker-compose.yml` has no volume — it is intentionally read-only; its only purpose is to exit zero (pass) or non-zero (fail).

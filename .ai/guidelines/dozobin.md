# Dōzobin project guidelines

## Project overview

Dōzobin is a self-hosted workspace for unlisted File Shares, Pastes, and temporary accountless Transfer Sessions. It is a single Laravel application with an Inertia/React frontend, database-backed queues, and one deployment-controlled File Store.

- Backend: PHP 8.5+, Laravel 13, Eloquent, Pest 4, PHPStan/Larastan level 7, and Laravel Pint.
- Frontend: TypeScript, React 19, Inertia 3, Vite 8, Tailwind CSS 4, and Vitest.
- Local environment: Lerd with PHP 8.5, shared MariaDB 11.8 and Mailpit services, and host Node.js 24 with pnpm 10.
- Production: the repository Docker image or an equivalent PHP deployment, with MariaDB or another Laravel-supported database.

Read `CONTEXT.md` before naming or changing domain concepts. It defines terms such as File Share, Paste, Transfer Session, Member, Guest, Payload, and File Store. Record durable architecture decisions under `docs/adr/`.

## Initial setup

Use Lerd for PHP, Composer, Artisan, and project services. Run Node.js and pnpm on the host through mise. Use the pnpm version pinned in `package.json` for JavaScript dependencies and one-off frontend tools.

For a new parent checkout:

1. Discover registered sites with the Lerd MCP `site` tool, action `list`. Link the parent checkout if it is not registered.
2. Install locked PHP dependencies with `lerd composer install`. Install locked frontend dependencies with host `pnpm install --frozen-lockfile`.
3. Select `mariadb-11-8` with the Lerd MCP `db` tool, action `set`. Run `env` action `setup`. Then run `framework` action `setup` to apply migrations and create storage links.
4. Open the registered primary URL and complete the installation wizard when the database has no installed settings.

Keep local queues and cache in the database, and use file sessions. Let Lerd supervise Vite, separate `default` and `scans` queue workers, and the Laravel scheduler. Inspect workers with the Lerd MCP `worker` tool, action `list`, before starting a worker. Do not start duplicate development servers, workers, or schedulers.

The `default` worker uses `--sleep=1 --tries=3 --timeout=300`. The `scans` worker uses `--sleep=1 --tries=4 --timeout=300`. Set `DB_QUEUE_RETRY_AFTER` above the worker timeout so a running job is not dispatched twice.

Create Git worktrees with the Lerd MCP `worktree` tool, action `add`. Reuse the shared MariaDB and Mailpit services, but give each worktree an isolated database with `db: clone-main` or `db: empty`. Wait for `ready: true` before running project tools. Database queues and cache then use the worktree database. Keep file sessions and a separate session cookie for each checkout.

## Development workflow

- Keep controllers thin. Put mutations and multi-step use cases in `app/Actions`, integration logic in `app/Services`, validation in Form Requests, and response serialization in API Resources.
- Prefer dependency injection over facades in application code when a project service already owns the concern.
- Use Eloquent relationships, casts, enums, policies, middleware, and route model binding consistently with the surrounding code.
- Add schema changes as forward migrations. Do not rewrite an existing migration that may already have run outside a disposable test database.
- Keep Inertia pages in `resources/js/pages`, reusable UI in `resources/js/components`, shared TypeScript types in `resources/js/types` or `resources/js/lib/types.ts`, and browser state outside page components only when it is genuinely shared.
- Preserve strict TypeScript types. Do not use `any` unless no accurate type can be expressed.
- Wayfinder output under `resources/js/actions`, `resources/js/routes`, and `resources/js/wayfinder` is generated and gitignored. Do not hand-edit or commit it.
- Do not run a development server or production build unless the task specifically requires it. Use the existing Lerd workers during normal agent work.

## File Store and release boundaries

All user-generated files—including File Share payloads, file Transfer Items, and Member avatars—must go through `App\Services\FileStore`. Do not introduce a second upload disk, Media Library, or direct `Storage` calls for these files.

- Local development defaults to `storage/app/private`.
- The Docker image uses `/data/files` on the persistent `/data` volume.
- S3-compatible deployments use the same `s3` disk and support AWS S3, MinIO, and Hetzner Object Storage.
- Buckets remain private. Use `FileResponseFactory` for authorized payload responses so S3 downloads receive short-lived signed URLs while local files stream through Laravel.
- Avatars remain in the private File Store and are served through the application route.
- File Store failures should degrade file operations with a service-unavailable response; `/ready` checks the database and File Store while `/up` remains the web-process liveness endpoint.

The application only reports updates; it never pulls images, mounts the Docker socket, restarts itself, or applies an upgrade. Stable builds read immutable metadata from `bootstrap/build.json`, and administrators see newer public GitHub Releases. Development builds use version `dev` and must not contact GitHub for update checks.

## Tests and validation

Before handing off a substantial change, run the frontend checks on the host and the PHP checks through Lerd:

```sh
pnpm run lint:check
pnpm run format:check
pnpm run types:check
lerd composer test
```

These commands check ESLint, Prettier, TypeScript, Pint, PHPStan, and the Pest suite. Run frontend tests for frontend behavior changes. Use narrower commands while iterating:

```sh
lerd php artisan test tests/Feature/ShareManagementTest.php
lerd php artisan test --filter="test name"
pnpm run test:frontend
lerd php vendor/bin/phpstan analyse
lerd php vendor/bin/pint --test
pnpm run lint:check
pnpm run format:check
pnpm run types:check
```

Add or update a Pest regression test for backend behavior. Frontend behavior belongs in colocated `*.test.ts` or `*.test.tsx` files where practical. Pest uses the in-memory SQLite database configured in `phpunit.xml`. Never point tests at a checkout's application database. Tests use factories and Laravel's database helpers; never depend on existing local data or live external services. Fake GitHub, mail, storage, queues, and other network or infrastructure boundaries.

## Security and data handling

- Preserve authorization checks before exposing Share payloads, Transfer Items, administration routes, or account data.
- Treat Share URLs as unlisted capabilities, not public listings. Protected Shares additionally require their password session.
- Keep buckets and local payload paths private. Never replace signed or application-mediated access with permanent public object URLs.
- Validate uploads against the installation limits and keep malware scanning on its dedicated `scans` queue.
- Never add secrets, `.env` files, uploaded payloads, built frontend assets, or generated Wayfinder files to version control.
- Preserve unrelated working-tree changes and avoid destructive database or Git commands.

## Build, deployment, and releases

Production behavior is defined by `Dockerfile`, `compose.production.yaml`, and `docs/operations/docker.md`. The container applies migrations before supervising Nginx, PHP-FPM, both queue workers, and the scheduler. ClamAV and the database remain separate services.

The workflow in `.github/workflows/release.yml` publishes stable `vMAJOR.MINOR.PATCH` tags and semantic prerelease tags such as `v0.1.0-alpha.1` to GHCR for AMD64 and ARM64, then creates the matching GitHub Release. Prereleases publish only their immutable full-version image tag and never move stable aliases. Do not publish an image or create a tag unless the user explicitly requests a release. Follow `RELEASE_CHECKLIST.md` and `docs/operations/releases.md` before publishing.

## Laravel Boost ownership

Laravel Boost generates the root `AGENTS.md`. Do not make durable project-specific edits directly in that generated file. Update files under `.ai/guidelines/`, then regenerate Boost's agent guidance with:

```sh
lerd php artisan boost:install
```

Run the Boost MCP server through Lerd. Keep `.codex/config.toml` and `.mcp.json` configured with command `lerd` and arguments `php`, `artisan`, and `boost:mcp`. After regenerating MCP configuration with Boost, verify that both launchers still use Lerd.

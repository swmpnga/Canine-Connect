---
name: run-pawmatch
description: Build, run, and drive PawMatch (the Expo/React Native dog-dating app). Use when asked to start pawmatch, run the pawmatch dev server, screenshot its UI, or interact with the running app.
---

PawMatch is an Expo Router (React Native + react-native-web) app. It's
driven headlessly by launching the Expo web dev server and poking it
with `driver.mjs` (Playwright/Chromium) in this skill directory - not
by `pnpm dev`, which assumes Replit-only env vars.

All paths below are relative to `artifacts/pawmatch/` unless stated
otherwise.

## Prerequisites

Workspace deps already installed via `pnpm install` at the repo root
(this is a pnpm workspace package, not a standalone project). Nothing
extra needed for Expo web itself.

A pre-installed headless Chromium is required for the driver. This
sandbox ships one at `/opt/pw-browsers` (env var
`PLAYWRIGHT_BROWSERS_PATH`). If that path doesn't exist on your
machine, install one (`npx playwright install chromium`) and point
`PLAYWRIGHT_BROWSERS_PATH` at it.

## Setup

One-time: install the driver's own `playwright-core` dependency. It's
kept in this skill directory, deliberately outside the app's pnpm
workspace, so a browser-automation dependency never pollutes
`package.json`/the lockfile:

```bash
cd .claude/skills/run-pawmatch
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
```

## Build

No separate build step for local/dev use - Metro bundles on the fly.
(`pnpm run build` in this package runs `scripts/build.js`, a static
Expo-Go export step that requires a live Replit deployment domain
(`REPLIT_INTERNAL_APP_DOMAIN`/`REPLIT_DEV_DOMAIN`/`EXPO_PUBLIC_DOMAIN`)
- it cannot run in a plain sandbox and isn't needed to run the app.)

## Run (agent path)

Start the Expo web dev server directly - **do not use `pnpm dev`**,
it hardcodes Replit env vars (`REPLIT_EXPO_DEV_DOMAIN`,
`REPLIT_DEV_DOMAIN`, `REPL_ID`) that don't exist off Replit.
`EXPO_OFFLINE=1` is required (see Gotchas). Run it as a background
task and poll the port rather than sleeping:

```bash
cd artifacts/pawmatch
CI=1 EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 pnpm exec expo start --web --port 8090 > /tmp/pawmatch-expo.log 2>&1 &
timeout 45 bash -c 'until curl -sf http://localhost:8090 >/dev/null; do sleep 1; done'
```

Then drive it with `driver.mjs`:

```bash
node .claude/skills/run-pawmatch/driver.mjs 8090 /tmp/pawmatch-shots onboarding
```

| arg | meaning |
|---|---|
| `<port>` | port the dev server above is listening on |
| `<outDir>` | directory screenshots are written to (created if missing) |
| `[flow]` | `onboarding` (default): loads the app, screenshots the Welcome screen, taps "Continue", screenshots the User Acceptance Agreement screen. `screenshot`: just loads and screenshots the first render. |

The driver prints each step's first line of body text and any
browser console errors, and exits non-zero if the page logged console
errors. Screenshots land at `<outDir>/01-welcome.png` and (for
`onboarding`) `<outDir>/02-agreement.png`.

Stop the dev server when done:

```bash
lsof -ti:8090 -sTCP:LISTEN | xargs -r kill
```

## Run (human path)

`pnpm exec expo start --web` (same env vars as above) opens a Metro
bundler CLI; press `w` if it doesn't auto-open a browser tab pointing
at the printed `localhost` URL. Useless in a headless container -
use the agent path instead.

## Test

```bash
pnpm run typecheck   # tsc -p tsconfig.json --noEmit, from artifacts/pawmatch/
```

No app-level test suite exists for this package.

## Gotchas

- **`pnpm dev` will not work off Replit.** Its script
  (`package.json` `scripts.dev`) hardcodes
  `EXPO_PACKAGER_PROXY_URL=https://$REPLIT_EXPO_DEV_DOMAIN` and reads
  `$REPL_ID`/`$REPLIT_DEV_DOMAIN`/`$PORT`, none of which exist outside
  Replit's infra. Call `expo start --web --port <N>` directly instead.
- **Without `EXPO_OFFLINE=1`, Expo CLI hangs/dies on startup** in any
  sandbox whose outbound network proxy blocks non-allowlisted hosts.
  It tries to fetch native-module version metadata from Expo's API;
  the proxy returns an HTML "Host not in allowlist" page instead of
  JSON, which crashes the JSON parse
  (`SyntaxError: Unexpected token 'H', "Host not i"... is not valid
  JSON`) inside `validateDependenciesVersionsAsync`, and the process
  exits with no further output. `EXPO_OFFLINE=1` skips that check
  entirely (logs "Skipping dependency validation in offline mode").
- **Background launches must use the harness's actual backgrounding**
  (e.g. Bash tool's `run_in_background`), not a bare trailing `&` in a
  one-off shell command - the child can get reaped when that shell
  invocation ends, silently killing the dev server between tool calls.
- **`chromium-cli` is not installed in this sandbox.** `driver.mjs`
  is a small ad-hoc Playwright script instead - it resolves Chromium
  by scanning `$PLAYWRIGHT_BROWSERS_PATH` for the first `chromium-*`
  directory, since the exact build number changes across Playwright
  versions.
- **`pnpm run build`'s Expo static-export step needs a real Replit
  deployment domain** (see `scripts/build.js`) and cannot run in a
  plain container - this is expected, not a bug to fix.

## Troubleshooting

- **`SyntaxError: Unexpected token 'H', "Host not i"...`** on
  `expo start`: missing `EXPO_OFFLINE=1` - see Gotchas above.
- **`ERROR: No deployment domain found`** from `scripts/build.js`:
  you ran `pnpm run build` off Replit; not fixable here, and not
  needed to run the app (see Build above).
- **`curl` poll never succeeds / driver connection refused**: the dev
  server likely died silently from the bare-`&` backgrounding issue
  above - check `/tmp/pawmatch-expo.log` for a truncated log (last
  line "Logs for your project will appear below." with nothing after)
  and relaunch using the harness's background-task mechanism.

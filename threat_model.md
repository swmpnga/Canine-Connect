# Threat Model

## Project Overview

This repository is a pnpm TypeScript monorepo with three relevant production surfaces: a small Express 5 API artifact (`artifacts/api-server`), a statically served Expo mobile deployment landing page plus manifest server (`artifacts/pawmatch/server`), and shared client/database libraries under `lib/`. The current API surface is minimal and only exposes a health endpoint, while the PawMatch mobile app stores dog profile and chat-style data locally on the device. Per deployment assumptions, `NODE_ENV` is `production` in production, TLS is platform-managed, and the mockup sandbox is dev-only unless a future deployment path proves otherwise.

## Assets

- **User profile data** -- owner names, dog names, bios, images, tags, and match/message content in the PawMatch app. This is the primary PII-adjacent data in scope for this scan.
- **Application integrity of deployment URLs and manifests** -- the Expo landing page and manifest responses determine what client app bundle a user opens in Expo Go.
- **Application secrets and infrastructure configuration** -- `DATABASE_URL`, future bearer tokens supported by the shared API client, and any server-side environment variables.
- **Service availability and trust signals** -- the public API health endpoint and static landing page are internet reachable and can be abused for misleading content, scraping, or denial-of-service if trust boundaries are weak.

## Trust Boundaries

- **Internet to Express API (`artifacts/api-server`)** -- all request metadata, headers, query strings, and bodies are untrusted.
- **Internet to Expo landing/manifest server (`artifacts/pawmatch/server/serve.js`)** -- request headers and URL paths are attacker-controlled unless explicitly validated.
- **Mobile client to local device storage (`artifacts/pawmatch/context/AppContext.tsx`)** -- locally persisted state should be treated as recoverable by the device owner or a compromised device; it is not a trusted secret store.
- **Server to database (`lib/db`)** -- any future API paths using the shared DB layer must prevent injection and overbroad data access.
- **Build-time/dev-only boundary** -- `artifacts/mockup-sandbox` and build scripts are out of production scope unless they become reachable from deployed artifacts.

## Scan Anchors

- **Production entry points:** `artifacts/api-server/src/index.ts`, `artifacts/api-server/src/app.ts`, `artifacts/pawmatch/server/serve.js`.
- **Highest-risk code areas:** request header handling in `artifacts/pawmatch/server/serve.js` and `artifacts/pawmatch/server/templates/landing-page.html`, future auth/header handling in `lib/api-client-react/src/custom-fetch.ts`, local PII persistence in `artifacts/pawmatch/context/AppContext.tsx`.
- **Public surfaces:** `/api/healthz`, PawMatch `/` landing page, `/manifest`, and static files under `static-build`.
- **Authenticated/admin surfaces:** none currently implemented in production server code.
- **Dev-only areas usually ignored:** `artifacts/mockup-sandbox/**`, `artifacts/pawmatch/scripts/build.js`, and other local build tooling unless production reachability is demonstrated.

## Threat Categories

### Spoofing

The codebase currently has no production authentication flow on the deployed server, but the shared client library already supports bearer tokens. Any future protected API endpoints MUST validate authentication server-side and MUST NOT rely on CORS, client state, or mobile-only token handling as an access-control mechanism.

### Tampering

The public landing page and manifest server consume request headers and URL paths directly. Any value derived from `Host`, `X-Forwarded-*`, request paths, or future body/query input MUST be validated before it is reflected into HTML, JavaScript, redirects, deep links, QR-code payloads, or filesystem paths. The landing-page template contains inline JavaScript and attribute sinks, so header-derived values require strict validation or context-appropriate escaping before template insertion.

### Information Disclosure

The main confidentiality risk is PawMatch profile/message data and any future API data. Production logs MUST avoid recording authorization headers, cookies, and user payloads; API responses MUST remain minimally scoped; and locally persisted mobile state MUST be treated as user-accessible data rather than a secure vault.

### Denial of Service

All public endpoints are unauthenticated today. Request parsing, header handling, static file handling, and any future API expansion MUST fail closed without crashing the process, MUST maintain bounded request sizes, and MUST avoid resource-intensive unauthenticated behavior. In particular, header-derived URL construction on the PawMatch landing server must defensively handle malformed `Host` and `X-Forwarded-*` values. External fetches and build-only tooling are out of scope unless promoted into production runtime paths.

### Elevation of Privilege

The greatest future risk is not current role escalation but trust-boundary failure: unvalidated request metadata reaching HTML/JS generation, filesystem access, or database queries. All future database operations MUST use parameterized Drizzle/SQL APIs, and any future privileged endpoints MUST enforce authorization on the server even if the client already hides those actions.
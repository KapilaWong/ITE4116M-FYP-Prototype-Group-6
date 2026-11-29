# Technology Stack

Everything actually used by the current build (v0.1), followed by the technologies planned for the
next phases. Versions are pinned in `package.json`; deployment versions are what the live VPS runs.

---

## 1. Current stack

### Runtime and framework

| Technology | Version | Used for |
| --- | --- | --- |
| **Node.js** | 22.23.5 (VPS, `/opt/node`) | Application runtime |
| **Next.js** (App Router) | 15.5.29 | Routing, Server Components, REST route handlers, middleware |
| **React** / React DOM | 19.3.1 | UI components, table client, forms |
| **TypeScript** | 5.9.3 | Entire codebase, `strict` mode |
| **tsx** | 4.20.6 | Runs `server.ts` and the seed in TypeScript |
| **cross-env** | 10.1.0 | Portable `NODE_ENV` for `npm start` |

A **custom Node HTTP server** (`server.ts`) hosts both the Next request handler and Socket.IO in one
process. This is why the app is deployed on a long-lived host rather than a serverless platform.

### Frontend

| Technology | Version | Used for |
| --- | --- | --- |
| **PixiJS** | 8.23.0 | Battle-map canvas: sprites, grid, pan/zoom, drag |
| **Tailwind CSS** | 4.1.14 | Design tokens, layout, pixel UI |
| **@tailwindcss/postcss** | 4.1.14 | Build pipeline |
| **clsx** + **tailwind-merge** | 2.1.1 / 3.3.1 | Conditional class composition |
| **next/font** (Google) | — | Pixelify Sans, Press Start 2P, VT323 |
| Generated SVG art | — | Maps, tokens, clouds (`scripts/generate-art.mjs`) |

No component library, no CSS-in-JS, no icon package, no external image assets.

### Realtime

| Technology | Version | Used for |
| --- | --- | --- |
| **Socket.IO** (server) | 4.8.4 | Rooms, presence, chat, dice, token moves, turns, decks |
| **socket.io-client** | 4.8.4 | Browser connection (same origin, cookie auth) |

The server validates every event and writes to the database before broadcasting. Dice use
`crypto.randomInt`; clients never decide outcomes.

### Data and auth

| Technology | Version | Used for |
| --- | --- | --- |
| **Prisma ORM** | 6.19.3 | Schema, queries, seeding, client generation |
| **SQLite** (WAL) | — | Dev + live database (`prisma/prod.db`) |
| **bcryptjs** | 3.0.2 | Password hashing (cost 10) |
| **jose** | 6.1.0 | HS256 JWT session cookie (httpOnly, SameSite=Lax) |
| **Zod** | 4.1.12 | Request and socket payload validation |

The Prisma schema avoids provider-specific types so the datasource can move to PostgreSQL with a
one-line change (`provider` + `DATABASE_URL`).

### Testing and tooling

| Technology | Version | Used for |
| --- | --- | --- |
| **Node test runner** | Node 22 | 16 unit tests (`node --test` + tsx) |
| **Playwright** | 1.56.1 | E2E specs (requires `npx playwright install chromium`) |
| **smoke-socket.mjs** | — | Live integration test: auth, chat, dice, token sync, RBAC |
| **Prisma Studio** | 6.19.3 | Local data inspection |
| **Git / GitHub** | 2.56 | Version control, remote repository |

### Live infrastructure

| Component | Version / detail |
| --- | --- |
| Host | AlmaLinux 8.9, 2 vCPU / 2.4 GB RAM, 39 GB disk |
| Reverse proxy | nginx 1.30.3 (BT-Panel), new vhost on `:8080` |
| Process manager | systemd `pixel-vtt.service` (enabled at boot) |
| Firewall | firewalld, only `8080/tcp` added |
| Database | `/opt/pixel-vtt/prisma/prod.db` |
| Uploads | `/opt/pixel-vtt/public/uploads` |
| Existing site | `neverwinstore.com` untouched on 80/443 (Cloudflare + PHP/MySQL) |

See `docs/DEPLOYMENT.md` for the full runbook.

---

## 2. Architecture at a glance

```
Browser
  │  REST (route handlers)            │  WebSocket (Socket.IO)
  ▼                                   ▼
Next.js 15 app  ────────────────►  Custom Node server (server.ts)
  │                                   │
  └──────────► Prisma 6 ─────────────┘
                    │
              SQLite (prod.db)
```

- One origin, one cookie, no CORS.
- Server Components read the DB for first paint; client components mutate through REST or sockets.
- Every socket event re-checks membership and role (`resolveAccess`).

---

## 3. Deliberately not used (and why)

| Option | Why it was rejected |
| --- | --- |
| **AI SDK / OpenAI API** | AI is a later phase; only `AiProvider` + disabled route exist |
| **Vercel / Netlify / Cloudflare Pages** | No long-lived process or WebSocket upgrade; ephemeral filesystem |
| **Oracle Live SQL** | Teaching sandbox: no connection string, no external clients, sessions discarded |
| **Oracle Autonomous DB** | Real database, but Prisma has no Oracle connector → full data-layer rewrite |
| **Turso / libSQL** | Fixes persistence only; the Socket.IO deployment problem remains |
| **Redux / Zustand / React Query** | Server Components + local state are sufficient at this size |
| **Auth.js / NextAuth** | Custom JWT flow is smaller, fully controlled and easier to audit for the report |
| **Docker** | Not needed for a single-service VPS; kept as a later option |
| **Fog of war, voice, matchmaking** | Explicitly out of scope in the initial report |

---

## 4. Roadmap

### 4.1 Next — AI phase (FR-17, FR-18)

| Technology | Purpose |
| --- | --- |
| **Ollama** (local models, e.g. Llama 3.1 8B / Qwen 2.5) | No paid cloud API, matches the report's "locally hosted AI" |
| **Provider adapter** (`AiProvider`) | `DisabledAiProvider` → `OllamaProvider`; no UI rewrite |
| **Embeddings + vector search** | Rule Q&A grounded in approved references |
| **pgvector** (with the Postgres move) or **FAISS** | Retrieval index for rules and campaign context |
| **Background job** (in-process queue or BullMQ + Redis) | Session summaries without blocking a request |
| **`ai_requests` table** | Audit trail: prompt, context, output, status |

Guardrails: answers cite source chunks, the GM approves generated content, only authorised campaign
context is sent, and the feature stays behind `AI_PROVIDER`.

### 4.2 Next — data and deployment

| Move | Trigger | Work |
| --- | --- | --- |
| **SQLite → PostgreSQL** (Neon / Supabase) | More than one app instance or off-site backups required | Change Prisma `provider`, create an initial migration, set `DATABASE_URL` |
| **Prisma migrations** instead of `db push` | First production schema change | `prisma migrate dev` → `prisma migrate deploy` in releases |
| **Object storage** (S3 / Cloudflare R2) | Multiple hosts or large maps | Replace the local `public/uploads` writer |
| **Cloudflare subdomain + TLS** | Public demo URL | e.g. `vtt.neverwinstore.com` → origin `:8080`, then `COOKIE_SECURE=true` |
| **Docker image** | Moving between hosts | Multi-stage build; volume for DB/uploads |

### 4.3 Later — scale and operations

| Area | Planned technology |
| --- | --- |
| Realtime (if ever serverless) | **Ably** or **Pusher** channels; token auth from `/api/auth` |
| CI/CD | **GitHub Actions**: typecheck, unit tests, Playwright (with browser cache), SSH deploy |
| Monitoring | **Sentry** (errors), uptime checks, structured logs |
| Backups | Nightly `prod.db` + uploads archive to off-site storage |
| Security hardening | Non-root service user, SSH keys only, rate limiting, password rotation, CSP headers |
| Mobile | Responsive layout now; PWA later if required |

### 4.4 What will *not* change

- The **server-authoritative** model (dice, turns, permissions) — required by the report.
- The **content-pack** idea (map, tokens, pregens, deck) — new adventures stay data, not code.
- **Next.js + Socket.IO** as the core; only the hosting layer around it may change.

---

## 5. Version matrix

```
next 15.5.29          react 19.3.1          typescript 5.9.3
pixi.js 8.23.0        socket.io 4.8.4       prisma 6.19.3
tailwindcss 4.1.14    zod 4.1.12            jose 6.1.0
bcryptjs 3.0.2        tsx 4.20.6            playwright 1.56.1
node 22.23.5          nginx 1.30.3          sqlite (bundled)
```

---

## 6. Decisions worth defending in the report

1. **Custom Node server over serverless** — the product needs bidirectional realtime and a writable
   store; Socket.IO on one process is simpler and cheaper than three managed services.
2. **SQLite + portable Prisma schema** — zero infrastructure for development and the demo, with a
   documented one-line path to PostgreSQL.
3. **PixiJS instead of DOM/canvas primitives** — sprites, sorting, masks, zoom and 60 fps dragging
   are built in, and nearest-neighbour textures keep the pixel look crisp.
4. **Server-rolled dice and server-checked moves** — fairness and RBAC are demonstrable, not
   client-enforced.
5. **AI left as a seam** — the report can show the interface, the reserved tables and the disabled
   route without shipping an unreliable feature.

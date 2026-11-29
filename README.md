# Pixel VTT

A web-based virtual tabletop for tabletop RPGs and tabletop nights, wrapped in a bright
pocket-RPG pixel theme. Built for the ITE4116M Final Year Project.

- **Live table**: shared map, grid-snapped tokens, drag-to-move, pan/zoom
- **Server-authoritative play**: dice, chat, turns and permissions all validated server-side
- **Persistence**: characters, campaigns, NPCs, quests and session records in SQLite via Prisma
- **Template-first**: a table is loaded from a content template (map, tokens, pregens, deck)
- **AI**: deliberately not implemented — a provider interface and reserved UI exist instead

---

## Quick start

Requires Node 20+ (tested on Node 26) and Git.

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open http://localhost:3000

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| GM | `gm@emberfall.dev` | `adventure123` |
| Player | `player@emberfall.dev` | `adventure123` |
| Admin | `admin@emberfall.dev` | `adventure123` |

The seed creates two public tables: **The Emberfall Vault** (TRPG) and **Lantern Run** (board game).
The player account already owns the *Vale* token, so drag works immediately.

> Windows: if `npm` fails with *"running scripts is disabled"*, run
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.

---

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js + Socket.IO custom server on :3000 |
| `npm run build` | Prisma generate + production build |
| `npm start` | Production server (custom Node server) |
| `npm run db:push` | Apply the Prisma schema to SQLite |
| `npm run db:seed` | Seed accounts, templates and demo tables |
| `npm run db:reset` | Wipe and re-apply the schema (then seed again) |
| `npm run db:studio` | Prisma Studio |
| `npm test` | Unit tests (Node test runner + tsx) |
| `npm run test:e2e` | Playwright E2E (needs `npx playwright install chromium`) |
| `npm run smoke` | Live realtime smoke test against a running dev server |
| `npm run art` | Regenerate the pixel-art SVGs |

### Testing

- `npm test` runs the unit suite (dice parser, keep-high/low, advantage, templates, room codes).
- `npm run smoke` logs in as the GM and player, then checks chat, dice, token sync and the
  "only your own token" permission against a live server. This is the fastest integration check.
- `npm run test:e2e` runs the Playwright suite. It needs a browser download first
  (`npx playwright install chromium`); the suite expects a server on `:3000` and reuses one if running.

---

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Realtime | Socket.IO 4 on a custom Node HTTP server |
| Database | SQLite (WAL) + Prisma 6 — schema is Postgres-compatible |
| Auth | httpOnly JWT cookie (`jose`) + bcrypt, RBAC middleware |
| Board | PixiJS 8, nearest-neighbour textures, grid snapping |
| Styling | Tailwind CSS 4 + a small pixel design system |
| Validation | Zod |
| Tests | Node test runner (unit), Playwright (E2E), Socket.IO smoke script |

---

## Project layout

```
server.ts                  custom server: Next handler + Socket.IO
server/                    socket events, room state, permission checks
prisma/                    schema + seed
scripts/                   art generator, realtime smoke test
content/                   template packs (see docs/ARCHITECTURE.md)
src/app/                   routes (hall, room, characters, campaigns, oracle, API)
src/components/            UI primitives + table components
src/lib/                   auth, dice, Prisma client, templates, AI provider
tests/unit, tests/e2e      test suites
```

---

## AI status

`AI_PROVIDER=disabled` by default. `/api/ai` returns **503** and writes nothing. The Oracle panel in
a room explains the reserved scope. Switching to `AI_PROVIDER=mock` returns canned replies for UI work.
A future local model plugs into `src/lib/ai/provider.ts`; the `ai_requests` table is already reserved.

---

## Docs

- `PLAN.md` — scope, phases, traceability
- `docs/ARCHITECTURE.md` — system design, data model, socket protocol, RBAC
- `docs/TECH-STACK.md` — current libraries, versions, infrastructure and the planned AI/data roadmap
- `docs/USER-GUIDE.md` — GM and player walkthrough
- `docs/DEMO-SCRIPT.md` — 5-minute demo
- `docs/DEPLOYMENT.md` — VPS/systemd/nginx deployment (and the live instance)

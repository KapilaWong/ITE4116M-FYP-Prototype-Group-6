# Pixel VTT — Build Plan

**Project:** Online Virtual Tabletop (TRPG + selected board game), adventure pixel theme
**Scope source:** `G6 - FYP - Initial Report V1.docx` (FR-01 … FR-18, NFRs, data categories)
**Status:** Implemented (v0.1) — bright pocket-RPG theme · AI reserved

---

## 0. Prerequisites (toolchain only)

Installed before any implementation, because the machine currently has **no Node, npm, git,
Docker or PostgreSQL** (only .NET *runtimes*, no SDK).

| Tool | Why it is needed | Install |
| --- | --- | --- |
| Node.js LTS (incl. npm) | runs Next.js, scripts, Prisma, tests | `winget install --id OpenJS.NodeJS.LTS -e` |
| Git | version history, branch per phase, evidence for the report | `winget install --id Git.Git -e` |

Deliberately **not** installing yet: PostgreSQL (SQLite for dev), Docker, VS Code (optional
editor), any `npm` packages (that starts implementation).

Verify after install: `node -v`, `npm -v`, `git --version`.

### Environment notes (this machine)

- Node **v26.13.1**, npm **11.20.0** installed and verified.
- Git **2.56.0.windows.4** installed and verified.
- PowerShell blocked `npm.ps1` under the default policy; fixed with
  `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`. Teammates hitting
  "running scripts is disabled" need the same one-liner.
- PATH changes from installers only apply to new shells; open a fresh terminal after setup.
- Git identity is **not set** yet (`user.name` / `user.email` empty) — required before the first commit.

---

## 1. Decisions (locked)

| Decision | Choice |
| --- | --- |
| Stack | Next.js 15 (App Router) + React 19 + TypeScript |
| Real-time | Socket.IO 4 on a custom Node/Express server |
| Database | SQLite (WAL) via Prisma, schema kept Postgres-compatible |
| Auth | httpOnly JWT cookie (`jose`) + bcrypt, RBAC middleware |
| Board | PixiJS 8, nearest-neighbour scaling, grid snap |
| Styling | Tailwind v4 + pixel design tokens |
| State | Zustand (client UI) + TanStack Query (server data) |
| Validation | Zod (shared client/server schemas) |
| Tests | Node test runner (unit) + Playwright (E2E, two browser contexts) |
| AI | **Not built.** Provider interface + mock/disabled routes + reserved UI + DB tables |
| Art | Generated coherent pixel asset set (16/32px) |

### Why

- The report promises a client–server design with REST + WebSockets and its own database, so a
  single TypeScript monorepo keeps the architecture auditable in the dissertation.
- SQLite removes demo-day infrastructure risk; the Prisma schema avoids SQLite-only types so the
  provider can switch to PostgreSQL without a rewrite.
- Socket.IO gives named rooms, acknowledgements and reconnection — all needed for FR-10 and for
  demonstrating state reconciliation in the report.

---

## 2. Product shape

| Screen | Purpose |
| --- | --- |
| Guild Hall | Lobby: room list, create room, join by code/link, profile, feedback |
| Adventure Table | Canvas, adventure log/chat, party + sheet panel, dice tray, turn tracker, GM controls |
| Character Forge | Character sheet editor (attributes, HP, skills, inventory) |
| Campaign Ledger | Campaign, NPCs, quests, session records (GM) |
| Oracle (reserved) | AI panel rendered disabled with a "Phase 5" badge |

### Theme tokens

```
cream     #fffdf4   paper      #fff8e3   line      #e8d19a
ink       #3b2a17   ink-soft   #6b5138
sun       #ffd166   accent     #c2410c   berry     #b42318
grass     #7ac74f   grass-deep #2f7d32   sky       #8ed4ff
water     #2f8fd8   moss       #2f9e44
```

- Fonts: *Pixelify Sans* (UI/headings) + *Press Start 2P* (brand) + *VT323* (body).
- Rounded cream panels with thick brown outlines, hard 4–5 px offset shadows, pill badges.
- Sky-and-grass page gradient, pixel clouds on the board, `image-rendering: pixelated` sprites.
- Art is generated as deterministic SVG (`npm run art`), no external assets or licences.

---

## 3. Data model

| Group | Tables |
| --- | --- |
| Identity | `users`, `auth_sessions`, `audit_logs` |
| Rooms | `rooms`, `room_members`, `room_invites` |
| Board | `boards`, `tokens` |
| Play | `chat_messages`, `dice_rolls`, `turn_states`, `game_events` |
| TRPG | `characters`, `campaigns`, `npcs`, `quests`, `session_records` |
| Board game | `decks`, `cards`, `scores` |
| System | `feedback`, `ai_requests` (created, unused) |

Seed data: adventure **The Emberfall Vault**, card game **Lantern Run**.

---

## 4. Content-pack architecture

A template is a folder, not code:

```
content/packs/emberfall/
  pack.json          # metadata, ruleset id, starting map
  maps/vault.png
  tokens/*.png
  characters.json    # pregens
  npcs.json
  quests.json
  deck.json
```

`npm run seed -- --pack emberfall` imports it. New adventure = new folder.

---

## 5. AI placeholder (deliberate)

- `lib/ai/provider.ts` defines `AiProvider { answerRules; generateContent; summarizeSession }`.
- `MockAiProvider` returns canned in-world text; `DisabledAiProvider` returns 501.
- Routes `/api/ai/rules|generate|summary` gated by `AI_PROVIDER=disabled|mock`.
- `.env.example` documents `OLLAMA_BASE_URL` and `AI_MODEL` for the future phase.
- Oracle UI is visible but locked, with a roadmap note.
- `ai_requests` table and `AiSuggestion` type exist → later work is a provider swap, not a refactor.

---

## 6. Phases

| # | Phase | Deliverables | Definition of done | Est. |
| --- | --- | --- | --- | --- |
| 0 | Toolchain + scaffold | Node LTS, git, Next/TS/Tailwind/Prisma, PLAN/README/.env | `npm run dev` boots, migration applies, health page | 1d |
| 1 | Auth & roles | register/login/logout, profile, PLAYER/GM/ADMIN, guards, RBAC matrix, audit log | 2 users, role-gated UI + API, hashed passwords | 2d |
| 2 | Rooms & lobby | create/join by code or link, capacity, privacy, schedule, members, status | GM creates → player joins → live roster | 2d |
| 3 | Board & realtime | Pixi canvas, map upload/config, grid, token CRUD, drag + snap, ownership, pan/zoom, socket sync | Two browsers: move < 2s, survives refresh | 4d |
| 4 | Dice, chat, turns | formula parser, crypto RNG, roll log, chat history, initiative/rounds, GM advance | FR-11/12/13 pass E2E | 2d |
| 5 | Sheets & campaign | schema-driven sheet, HP/skills/inventory, pregens, campaign, NPCs, quests, records | FR-14/15, reload preserves | 3d |
| 6 | Board-game pack | seeded deck, shuffle/draw/discard, private hands, counters, scores, turns | Lantern Run playable | 2d |
| 7 | AI placeholder | provider interface, mock/disabled routes, Oracle UI, docs | Visible, reserved, no crash | 1d |
| 8 | Polish, QA, docs | art pass, empty/error states, Node tests, Playwright, latency + browser check, seed reset, docs | Full demo script clean | 3d |

Total ≈ 20 working days.

---

## 7. FR traceability

| FR | Phase | FR | Phase |
| --- | --- | --- | --- |
| 01–02 | 1 | 10 | 3 |
| 03–06 | 2 | 11–13 | 4 |
| 07–09 | 3 | 14–15 | 5 |
| 16 | 6 | 17–18 | 7 (stubbed) |

---

## 8. Testing

**Unit (Node test runner + tsx):** dice parser edge cases, keep-highest/lowest, advantage, template
integrity, room-code generation. `npm test`

**E2E (Playwright, two contexts):** GM creates room → player joins by code → GM places token → player
moves only own token → dice roll visible to both → GM advances turn → chat → refresh, state intact.

**Measured:** action→broadcast latency (target < 2s), page load (target < 3s), Chrome/Edge/Firefox.

---

## 9. Out of scope

Fog of war, voice/video, public matchmaking, AI referee, payments, native mobile app, full rules
automation for every system.

---

## 10. Risks

| Risk | Mitigation |
| --- | --- |
| No toolchain on target machine | Phase 0 installs everything, documented in README |
| Socket state drift | Server-authoritative mutations; client reconciles from `state:patch` |
| Pixel art inconsistency | Single palette + fixed sprite scale, one asset sheet |
| Scope creep into AI | Hard boundary: interface + mock only |
| SQLite concurrency | WAL mode, short transactions; Postgres swap path documented |

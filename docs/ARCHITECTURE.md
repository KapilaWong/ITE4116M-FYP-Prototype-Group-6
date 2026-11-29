# Architecture

> Library versions, infrastructure and the planned AI/data roadmap: [`docs/TECH-STACK.md`](./TECH-STACK.md).

## 1. Shape

```
Browser (React 19 / PixiJS 8)
   │  REST (route handlers)          │  WebSocket (Socket.IO)
   ▼                                 ▼
Next.js 15 app  ───────────────►  Custom Node server (server.ts)
   │                                 │
   └──────────► Prisma 6 ────────────┘
                    │
                SQLite (dev.db)
```

One Node process serves both the Next app and the Socket.IO endpoint. The board socket and the REST
API share the same origin and the same session cookie, so there is no CORS or token plumbing.

**Why a custom server:** the project needs rooms, acknowledgements and reconnection, not just
one-way updates. Socket.IO on the same HTTP server keeps deployment a single `npm start`.

## 2. Request paths

| Concern | Path |
| --- | --- |
| Auth | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` |
| Tables | `POST /api/rooms`, `POST /api/rooms/join`, `PATCH /api/rooms/:id`, `POST /api/rooms/:id/leave` |
| Board | `POST /api/rooms/:id/map`, `PATCH /api/rooms/:id/tokens/:tokenId`, `POST /api/rooms/:id/initiative` |
| Characters | `POST /api/characters`, `PATCH|DELETE /api/characters/:id` |
| Campaign | `POST /api/campaigns`, `POST /api/campaigns/:id/entries`, `PATCH /api/quests/:id` |
| Feedback | `POST /api/feedback` |
| AI (reserved) | `GET|POST /api/ai` — returns 503 while disabled |

Server Components read the database directly for first paint; mutations go through route handlers.

## 3. Data model

| Group | Tables |
| --- | --- |
| Identity | `User`, `AuthSession`, `AuditLog` |
| Rooms | `Room`, `RoomMember`, `RoomInvite` |
| Board | `Board`, `Token` |
| Play | `ChatMessage`, `DiceRoll`, `TurnState`, `Score`, `GameEvent` |
| TRPG | `Character`, `Campaign`, `Npc`, `Quest`, `SessionRecord` |
| Board game | `Deck`, `Card` |
| System | `Feedback`, `AiRequest` (reserved) |

Notes:

- JSON payloads (character sheet, turn order, dice results, deck discard) are stored as `String` and
  parsed with a safe helper. This keeps the schema portable across SQLite and PostgreSQL.
- `Token.characterId` is unique: one sheet maps to at most one token.
- NPCs and props never get a `Character` row; board-game pieces do not either.
- Cascades: deleting a room removes its board, tokens, chat, rolls and decks. Deleting a character
  only nulls the token link.

## 4. Realtime protocol

### Client → server

| Event | Payload | Authority |
| --- | --- | --- |
| `room:join` | `{ roomId }` | membership or host |
| `room:leave` | `{ roomId }` | self |
| `token:move` | `{ roomId, tokenId, x, y }` | GM any token; player only their own |
| `token:add` | `{ roomId, name, kind, color, x, y }` | GM only |
| `token:remove` | `{ roomId, tokenId }` | GM only |
| `chat:send` | `{ roomId, body }` | member; 400 chars, ~2.5 msg/s |
| `dice:roll` | `{ roomId, formula, mode }` | member; formula ≤ 60 chars |
| `turn:advance` | `{ roomId, delta }` | GM only |
| `turn:set` | `{ roomId, order, active }` | GM only |
| `deck:draw` | `{ roomId, deckId }` | member |

### Server → client

`room:state` (full snapshot on join), `presence`, `token:moved`, `token:added`, `token:removed`,
`chat:message`, `dice:rolled`, `turn:updated`, `deck:updated`, `toast`.

### Rules

1. The socket handshake parses the session cookie and rejects unauthenticated connections.
2. Every event re-checks membership server-side (`resolveAccess`); the client is never trusted.
3. Dice are rolled with `crypto.randomInt` on the server; the client only renders results.
4. Coordinates are clamped to the board and rounded to the grid before persistence.
5. A mutation is written to the database **then** broadcast, so a late joiner sees the same state.
6. Turn advance wraps to round +1; initiative is rolled server-side, one d20 per token.

## 5. Dice engine

`src/lib/dice.ts` parses a safe subset:

```
d20 | 2d6+3 | 1d8-1 | 2d20kh1 | 4d6kl3
```

Limits: 1–50 dice, 2–1000 sides, modifier ±999. Advantage/disadvantage rolls an extra d20 for the
first d20 pool and drops the worse die. The random source is injectable, which is how the unit tests
make rolls deterministic.

## 6. Auth and RBAC

- Passwords: bcrypt cost 10. Sessions: HS256 JWT in an httpOnly, SameSite=Lax cookie (7 days).
- `middleware.ts` gates `/hall`, `/room/*`, `/characters`, `/campaigns`, `/feedback`.
- Data-level checks always run again in the route handler or socket event.

| Action | Player | GM | Admin |
| --- | --- | --- | --- |
| Create a table | ✖ | ✔ | ✔ |
| Join a public table | ✔ | ✔ | ✔ |
| Move own token | ✔ | ✔ | ✔ |
| Move any token | ✖ | ✔ | ✔ |
| Add/remove tokens, set turns | ✖ | ✔ | ✔ |
| Edit own character | ✔ | ✔ | ✔ |
| Edit any character | ✖ | ✖ | ✔ |
| Read campaign | seat holder | host | ✔ |
| Write campaign ledger | ✖ | host | ✔ |
| Change room status / map / grid | ✖ | host | ✔ |

## 7. Templates

`src/lib/templates.ts` describes a table: map, grid, starter tokens, pregens, optional deck, optional
campaign. `createRoomFromTemplate()` (used by the API and the seed) materialises it into rows.

Adding an adventure means adding an entry to the template map (or, later, loading a pack folder), not
changing the table code.

## 8. AI seam

```
src/lib/ai/provider.ts
  interface AiProvider { answerRules, generateContent, summarizeSession }
  DisabledAiProvider  -> status DISABLED (default)
  MockAiProvider      -> canned text (AI_PROVIDER=mock)
```

`POST /api/ai` refuses with 503 while disabled and never writes to `AiRequest`. The Oracle panel is
visible, explains the roadmap and keeps its inputs disabled. A future Ollama provider is a new class
plus environment variables — no UI or schema rewrite.

## 9. Security notes

- Only images (PNG/JPG/WebP, ≤ 5 MB) are accepted for map uploads, written under `public/uploads`.
- Uploaded filenames are generated, never taken from the client.
- Chat and formulae are length-capped; all SQL goes through Prisma.
- The JWT secret must be replaced in production (`AUTH_SECRET`).
- Session rows exist for audit/revocation; the JWT currently carries the authority.

## 10. Known limitations

- No fog of war, voice, matchmaking, payments or full rules automation (per the initial report).
- Board pan/zoom is per-player and not synchronised.
- The map reload after upload reloads the page (rare GM action).
- SQLite is single-writer; WAL keeps demo concurrency fine. Switch `provider` to `postgresql` and set
  `DATABASE_URL` for deployment.

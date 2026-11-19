# 5-Minute Demo Script

**Before the demo**

```bash
npm run db:reset && npm run db:seed
npm run dev
```

Two browser windows (or one normal + one private) make the realtime story obvious.

---

## Minute 0 — Landing

- Show the pocket-RPG theme: sky/grass palette, rounded cream panels, pixel map preview.
- Point at the stats strip: 18 requirements mapped, 3 roles, 1 database.
- Read the Oracle card: AI is deliberately reserved.

## Minute 1 — Sign in as the GM

- `gm@emberfall.dev` / `adventure123`.
- Guild Hall: two seeded tables — one TRPG, one board game.
- Open **The Emberfall Vault**.

## Minute 2 — The table

- Map, grid, tokens with portraits, initiative already rolled.
- Drag Vale one cell; the label snaps to the grid. Refresh: the position persists.
- Roll `2d6+3` from the dice tray; the result appears in the Chronicle with the individual dice.
- Send a chat line.
- Open **GM controls**: status, place a token, roll initiative, assign a seat, change the grid.

## Minute 3 — The player

- Second window: sign in as `player@emberfall.dev` / `adventure123`.
- Enter the room code (or open the table from the Hall).
- Presence dot turns green for both users.
- Player drags *Vale* (their token) — both screens update.
- Player tries to drag *Brann* — the server refuses with a toast: only your own token.
- Chat and dice are mirrored in both windows.

## Minute 4 — Sheets and ledger

- **Characters**: pregens with portraits, HP and skills. Open Vale, change HP, save.
- **Campaigns → The Emberfall Vault**: quests, NPCs, session record. Tick a quest complete.
- Show that the player sees the ledger read-only.

## Minute 5 — AI and close

- Open **Oracle** at the table: disabled input, roadmap, `AI_PROVIDER=disabled`.
- Optionally `curl -X POST localhost:3000/api/ai -d '{"kind":"RULES"}'` → 503, nothing stored.
- Close on the architecture: one Node process, REST + Socket.IO, Prisma/SQLite, server-authoritative.

---

## If something goes wrong

| Problem | Recovery |
| --- | --- |
| Socket shows *reconnecting* | Wait two seconds; it retries. Refresh as a last resort. |
| Room is full | Seed again (`npm run db:reset && npm run db:seed`) or create a new table. |
| Wrong account | **Leave** in the top bar. |
| Map missing | `npm run art` regenerates `public/art`. |

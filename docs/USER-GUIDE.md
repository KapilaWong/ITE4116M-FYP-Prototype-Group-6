# User Guide

## 1. Create an account

1. Open the site and choose **Forge your account**.
2. Pick a display name and username, then a password (8+ characters).
3. Tick **I plan to host tables** if you want the GM role. You can still join games as a player.

Signing in sets a seven-day cookie. **Leave** in the top bar signs you out.

## 2. The Guild Hall

- **Your tables** lists everything you host or have joined, with the room code and status.
- **Open tables** shows public games you can join with one click.
- **Join a table** accepts a six-character code from a GM (e.g. `XZDSDN`).
- **Open a table** (GM only) creates a table from a template: map, tokens, pregens and, for board
  games, a deck are prepared automatically.

## 3. At the table

### Everyone

| Control | What it does |
| --- | --- |
| Room code chip | Copies the code so you can invite the party |
| Board | Drag your own token; scroll to zoom; drag empty space to pan |
| Chronicle | Live chat and the roll log |
| Dice bar | Quick `d20`/`d6`/`2d6+3`/`4d6kl3`, or type any formula |
| Party panel | Who is online, who is seated, which token is yours |
| Initiative | Current round and the active combatant |
| Oracle | Opens the reserved AI panel (disabled) |
| Leave | Removes you from the table |

Only the GM can move other people's tokens. If a drag refuses, the server sends a toast explaining
who owns the piece.

### Players

- Your token has a small portrait and a **yours** badge in the party list.
- **Open sheet** appears when your token is linked to a character; HP, skills and inventory are editable.
- Campaign and character pages are read-only unless you host the campaign.

### Game Masters

**GM controls** opens the side drawer:

1. **Table status** — `SCHEDULED`, `LIVE`, `ENDED`.
2. **Place a token** — name, kind (PC/NPC/Prop), colour, dropped at the board centre.
3. **Turn order** — *Roll initiative* rolls a d20 per token and sorts highest first. Use **prev/next**
   in the initiative panel to move the round.
4. **Assign tokens** — bind a token to a seated player. Assigning a PC also transfers its character
   sheet to that player, who can then move it and edit it.
5. **Map & grid** — change columns, rows, cell size, or upload a PNG/JPG/WebP map (≤ 5 MB). Saving
   reloads the board for the GM.

### Dice formulas

| Example | Meaning |
| --- | --- |
| `d20` | One twenty-sided die |
| `2d6+3` | Two d6 plus 3 |
| `4d6kl3` | Roll 4d6, keep the lowest 3 |
| `2d20kh1` | Roll 2d20, keep the highest |
| advantage / disadvantage | Roll an extra d20 for the first d20 pool |

Every roll is generated server-side and appears in the log for the whole table.

## 4. Characters

- **Characters** lists every sheet you own.
- **New character** creates a sheet with standard ability scores and an empty pack.
- The sheet editor covers name, ancestry, class, level, HP/max HP, AC, six abilities, skills,
  inventory and notes. **Save sheet** persists to the database.
- Pregens arrive with a TRPG template. Claim one by having the GM assign its token to you.

## 5. Campaign ledger

GMs get a campaign automatically with each TRPG template, or can create one from **Campaigns**.

- **Quests** — add, complete and reopen.
- **NPCs** — name, role, description.
- **Session records** — title and summary for each night.
- Players seated at a linked table can read the ledger but not edit it.

## 6. Feedback

**Send feedback** (footer or `/feedback`) stores a 1–5 rating and a message against your account for
UAT. The same page shows the AI roadmap and provider status.

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| "No table carries that code" | Codes are six characters, letters/numbers; check for `0` vs `O`. |
| Cannot move a token | You can only move tokens assigned to you; ask the GM. |
| Board says *reconnecting* | The socket dropped; it retries automatically. Refresh if it persists. |
| Map will not upload | PNG/JPG/WebP only, under 5 MB. |
| `npm` blocked on Windows | `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`. |

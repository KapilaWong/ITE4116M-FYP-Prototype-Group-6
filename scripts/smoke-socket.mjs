// Dev smoke test for the realtime layer.
// Auth -> socket -> chat -> dice -> token move -> role permissions.
// Requires `npm run dev` on port 3000 and the seeded database.
import { io } from "socket.io-client";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const base = process.env.BASE_URL ?? "http://localhost:3000";
const password = process.env.SMOKE_PASSWORD ?? process.env.SEED_PASSWORD ?? "adventure123";
let failures = 0;

function check(condition, label) {
  if (condition) {
    console.log(`  âœ” ${label}`);
  } else {
    failures++;
    console.error(`  âœ– ${label}`);
  }
}

function waitFor(socket, event, predicate = () => true, ms = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`timeout waiting for ${event}`));
    }, ms);
    function handler(payload) {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(payload);
    }
    socket.on(event, handler);
  });
}

function waitForToast(socket, kind = "error", ms = 4000) {
  return waitFor(socket, "toast", (toast) => toast.kind === kind, ms).catch(() => null);
}

async function login(identifier, password) {
  const response = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!response.ok) throw new Error(`login failed for ${identifier} (${response.status})`);
  const cookie = (response.headers.getSetCookie?.()[0] ?? response.headers.get("set-cookie") ?? "").split(";")[0];
  if (!cookie) throw new Error("no session cookie");
  return cookie;
}

async function connect(cookie) {
  const socket = io(base, {
    transports: ["websocket"],
    extraHeaders: { Cookie: cookie },
    reconnection: false,
  });
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}

const room = await prisma.room.findFirst({
  where: { gameType: "TRPG" },
  orderBy: { createdAt: "asc" },
});
if (!room) {
  console.error("Seeded room not found. Run: npm run db:seed");
  process.exit(1);
}

const gm = await connect(await login("gm@emberfall.dev", password));
const gmStatePromise = waitFor(gm, "room:state");
gm.emit("room:join", { roomId: room.id });
const gmState = await gmStatePromise;
check(gmState.room.code === room.code, `GM joined ${gmState.room.code} (${gmState.tokens.length} tokens)`);

const vale = gmState.tokens.find((token) => token.name === "Vale");
const brann = gmState.tokens.find((token) => token.name === "Brann");
check(Boolean(vale && brann), "pregen tokens present");

const moved = waitFor(gm, "token:moved", (payload) => payload.id === vale.id);
gm.emit("token:move", { roomId: room.id, tokenId: vale.id, x: 6, y: 8 });
const moveResult = await moved;
check(moveResult.x === 6 && moveResult.y === 8, "GM moved Vale to (6,8)");

const chatText = `smoke-${Date.now()}`;
const chat = waitFor(gm, "chat:message", (message) => message.body === chatText);
gm.emit("chat:send", { roomId: room.id, body: chatText });
await chat;
check(true, "chat echoed to the table");

const rolled = waitFor(gm, "dice:rolled", (roll) => roll.formula === "2d6+3");
gm.emit("dice:roll", { roomId: room.id, formula: "2d6+3" });
const roll = await rolled;
check(roll.total >= 5 && roll.total <= 15, `server rolled 2d6+3 = ${roll.total}`);

gm.close();
await new Promise((resolve) => setTimeout(resolve, 300));

// Player permissions
const player = await connect(await login("player@emberfall.dev", password));
const playerState = waitFor(player, "room:state");
player.emit("room:join", { roomId: room.id });
const state = await playerState;
check(state.you.role === "PLAYER", "player joined with the PLAYER role");

const denied = waitForToast(player, "error");
player.emit("token:move", { roomId: room.id, tokenId: brann.id, x: 1, y: 1 });
const denial = await denied;
check(Boolean(denial), `server refused moving another player's token${denial ? `: "${denial.message}"` : ""}`);

const ownMove = waitFor(player, "token:moved", (payload) => payload.id === vale.id);
player.emit("token:move", { roomId: room.id, tokenId: vale.id, x: 4, y: 8 });
await ownMove;
check(true, "player moved their own assigned token");

player.close();
await prisma.$disconnect();

if (failures) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nâœ” realtime smoke test passed");
process.exit(0);

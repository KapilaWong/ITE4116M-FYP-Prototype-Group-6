import type { Server, Socket } from "socket.io";
import { prisma } from "../src/lib/db";
import { verifySession, SESSION_COOKIE, type SessionPayload } from "../src/lib/jwt";
import { rollFormula, DiceError, type DiceMode } from "../src/lib/dice";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PresenceEntry,
  DeckDTO,
} from "../src/lib/realtime-types";
import {
  loadRoomState,
  resolveAccess,
  systemMessage,
  toToken,
} from "./table-service";

type InterServerEvents = Record<string, never>;
type SocketData = { user: SessionPayload };

type IOServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
type IOSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

const roomKey = (roomId: string) => `room:${roomId}`;

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function presenceFor(io: IOServer, roomId: string): Promise<PresenceEntry[]> {
  const sockets = await io.in(roomKey(roomId)).fetchSockets();
  const seen = new Map<string, PresenceEntry>();
  for (const socket of sockets) {
    const user = socket.data.user;
    if (!user) continue;
    seen.set(user.sub, {
      userId: user.sub,
      displayName: user.name,
      color: "#ffc857",
      role: user.role === "PLAYER" ? "PLAYER" : "GM",
    });
  }
  return [...seen.values()];
}

async function broadcastPresence(io: IOServer, roomId: string) {
  io.to(roomKey(roomId)).emit("presence", await presenceFor(io, roomId));
}

export function attachRealtime(io: IOServer) {
  io.use(async (socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, SESSION_COOKIE);
    if (!token) return next(new Error("unauthenticated"));
    const payload = await verifySession(token);
    if (!payload) return next(new Error("unauthenticated"));
    socket.data.user = payload;
    next();
  });

  io.on("connection", (socket: IOSocket) => {
    const user = socket.data.user;
    let joinedRoom: string | null = null;
    let lastChatAt = 0;

    const fail = (message: string) => socket.emit("toast", { kind: "error", message });

    socket.on("room:join", async ({ roomId }, ack) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access) {
          ack?.(false);
          return fail("You are not a member of this table.");
        }

        if (joinedRoom && joinedRoom !== roomId) {
          await socket.leave(roomKey(joinedRoom));
          await broadcastPresence(io, joinedRoom);
        }

        joinedRoom = roomId;
        await socket.join(roomKey(roomId));

        const state = await loadRoomState(roomId, {
          userId: user.sub,
          role: access.role,
        });
        if (!state) {
          ack?.(false);
          return fail("Table not found.");
        }

        socket.emit("room:state", state);
        await broadcastPresence(io, roomId);
        ack?.(true);
      } catch (error) {
        console.error("room:join", error);
        ack?.(false);
        fail("Could not join the table.");
      }
    });

    socket.on("room:leave", async ({ roomId }) => {
      await socket.leave(roomKey(roomId));
      if (joinedRoom === roomId) joinedRoom = null;
      await broadcastPresence(io, roomId);
    });

    socket.on("token:move", async ({ roomId, tokenId, x, y }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access) return fail("Not a member of this table.");

        const token = await prisma.token.findUnique({ where: { id: tokenId } });
        if (!token || token.roomId !== roomId) return fail("Token not found.");

        const board = await prisma.board.findUnique({ where: { roomId } });
        if (!board) return fail("This table has no board.");

        const isOwner = token.ownerId === user.sub;
        if (access.role !== "GM" && !isOwner) {
          return fail("You can only move your own token.");
        }

        const maxX = Math.max(0, board.cols - token.size);
        const maxY = Math.max(0, board.rows - token.size);
        const nx = Math.min(Math.max(0, Math.round(x)), maxX);
        const ny = Math.min(Math.max(0, Math.round(y)), maxY);

        await prisma.token.update({ where: { id: tokenId }, data: { x: nx, y: ny } });
        io.to(roomKey(roomId)).emit("token:moved", { id: tokenId, x: nx, y: ny });
      } catch (error) {
        console.error("token:move", error);
        fail("Could not move that token.");
      }
    });

    socket.on("token:add", async ({ roomId, name, kind, color, x, y }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access?.isHost) return fail("Only the GM can add tokens.");

        const board = await prisma.board.findUnique({ where: { roomId } });
        if (!board) return fail("This table has no board.");

        const cleanName = name.trim().slice(0, 40) || "Wanderer";
        const token = await prisma.token.create({
          data: {
            roomId,
            boardId: board.id,
            name: cleanName,
            kind: kind ?? "NPC",
            color: color ?? "#ff7a45",
            x: Math.min(Math.max(0, Math.round(x)), Math.max(0, board.cols - 1)),
            y: Math.min(Math.max(0, Math.round(y)), Math.max(0, board.rows - 1)),
            z: 10,
          },
        });

        io.to(roomKey(roomId)).emit("token:added", toToken(token));
        io.to(roomKey(roomId)).emit(
          "chat:message",
          await systemMessage(roomId, `${user.name} placed ${cleanName} on the map.`),
        );
      } catch (error) {
        console.error("token:add", error);
        fail("Could not add that token.");
      }
    });

    socket.on("token:remove", async ({ roomId, tokenId }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access?.isHost) return fail("Only the GM can remove tokens.");

        const token = await prisma.token.findUnique({ where: { id: tokenId } });
        if (!token || token.roomId !== roomId) return fail("Token not found.");

        await prisma.token.delete({ where: { id: tokenId } });
        io.to(roomKey(roomId)).emit("token:removed", { tokenId });
      } catch (error) {
        console.error("token:remove", error);
        fail("Could not remove that token.");
      }
    });

    socket.on("chat:send", async ({ roomId, body }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access) return fail("Not a member of this table.");

        const now = Date.now();
        if (now - lastChatAt < 400) return fail("Slow down a moment.");
        lastChatAt = now;

        const text = body.trim().slice(0, 400);
        if (!text) return;

        const message = await prisma.chatMessage.create({
          data: {
            roomId,
            userId: user.sub,
            authorName: user.name,
            body: text,
            kind: "CHAT",
          },
        });

        io.to(roomKey(roomId)).emit("chat:message", {
          id: message.id,
          userId: message.userId,
          authorName: message.authorName,
          body: message.body,
          kind: "CHAT",
          createdAt: message.createdAt.toISOString(),
        });
      } catch (error) {
        console.error("chat:send", error);
        fail("Message could not be sent.");
      }
    });

    socket.on("dice:roll", async ({ roomId, formula, label, mode }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access) return fail("Not a member of this table.");
        if (formula.length > 60) return fail("Formula is too long.");

        const result = rollFormula(formula, { mode: (mode ?? "normal") as DiceMode });
        const createdAt = new Date();

        await prisma.diceRoll.create({
          data: {
            roomId,
            userId: user.sub,
            formula: result.formula,
            results: JSON.stringify(result.dice),
            modifier: result.modifier,
            total: result.total,
            label: label?.slice(0, 60) ?? "",
          },
        });

        const summary = `${result.formula} → [${result.dice
          .map((d) => (d.dropped ? `(${d.value})` : d.value))
          .join(", ")}]${result.modifier ? (result.modifier > 0 ? ` +${result.modifier}` : ` ${result.modifier}`) : ""} = ${result.total}`;

        const message = await prisma.chatMessage.create({
          data: {
            roomId,
            userId: user.sub,
            authorName: user.name,
            body: summary,
            kind: "ROLL",
            createdAt,
          },
        });

        io.to(roomKey(roomId)).emit("dice:rolled", {
          id: message.id,
          formula: result.formula,
          total: result.total,
          dice: result.dice,
          modifier: result.modifier,
          label: result.label,
          authorName: user.name,
          createdAt: createdAt.toISOString(),
        });

        io.to(roomKey(roomId)).emit("chat:message", {
          id: message.id,
          userId: message.userId,
          authorName: message.authorName,
          body: message.body,
          kind: "ROLL",
          createdAt: message.createdAt.toISOString(),
        });
      } catch (error) {
        if (error instanceof DiceError) return fail(error.message);
        console.error("dice:roll", error);
        fail("That formula could not be rolled.");
      }
    });

    socket.on("turn:advance", async ({ roomId, delta }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access?.isHost) return fail("Only the GM can advance the turn.");

        const turn = await prisma.turnState.findUnique({ where: { roomId } });
        if (!turn) return fail("Turn order is not set.");

        const order = JSON.parse(turn.order) as unknown[];
        if (!order.length) return fail("Add combatants to the turn order first.");

        let current = turn.current + delta;
        let round = turn.round;
        if (current >= order.length) {
          current = 0;
          round += 1;
        }
        if (current < 0) {
          current = order.length - 1;
          round = Math.max(1, round - 1);
        }

        const updated = await prisma.turnState.update({
          where: { roomId },
          data: { current, round, active: true },
        });

        io.to(roomKey(roomId)).emit("turn:updated", {
          order: JSON.parse(updated.order),
          current: updated.current,
          round: updated.round,
          active: updated.active,
        });
      } catch (error) {
        console.error("turn:advance", error);
        fail("Could not advance the turn.");
      }
    });

    socket.on("turn:set", async ({ roomId, order, active }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access?.isHost) return fail("Only the GM can set the turn order.");

        const clean = order
          .filter((entry) => entry && typeof entry.name === "string")
          .slice(0, 30)
          .map((entry) => ({
            tokenId: String(entry.tokenId ?? ""),
            name: entry.name.slice(0, 40),
            initiative: Number.isFinite(entry.initiative) ? Math.round(entry.initiative) : 0,
          }))
          .sort((a, b) => b.initiative - a.initiative);

        const updated = await prisma.turnState.upsert({
          where: { roomId },
          create: {
            roomId,
            order: JSON.stringify(clean),
            current: 0,
            round: 1,
            active: active ?? clean.length > 0,
          },
          update: {
            order: JSON.stringify(clean),
            current: 0,
            round: 1,
            active: active ?? clean.length > 0,
          },
        });

        io.to(roomKey(roomId)).emit("turn:updated", {
          order: JSON.parse(updated.order),
          current: updated.current,
          round: updated.round,
          active: updated.active,
        });
      } catch (error) {
        console.error("turn:set", error);
        fail("Could not save the turn order.");
      }
    });

    socket.on("deck:draw", async ({ roomId, deckId }) => {
      try {
        const access = await resolveAccess(user.sub, user.role, roomId);
        if (!access) return fail("Not a member of this table.");

        const deck = await prisma.deck.findUnique({
          where: { id: deckId },
          include: { cards: { orderBy: { position: "asc" } } },
        });
        if (!deck || deck.roomId !== roomId) return fail("Deck not found.");

        let pool = deck.cards.filter((c) => c.zone === "DECK");
        if (!pool.length) {
          // Reshuffle the discard pile (Fisher-Yates, server-side).
          const discard = deck.cards.filter((c) => c.zone === "DISCARD");
          if (!discard.length) return fail("The deck is empty.");
          const shuffled = [...discard];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          await prisma.$transaction(
            shuffled.map((card, index) =>
              prisma.card.update({
                where: { id: card.id },
                data: { zone: "DECK", ownerId: null, position: index },
              }),
            ),
          );
          pool = shuffled;
          await prisma.deck.update({ where: { id: deckId }, data: { discard: "[]" } });
        }

        const drawn = pool[0];
        await prisma.card.update({
          where: { id: drawn.id },
          data: { zone: "TABLE", ownerId: user.sub, position: 0 },
        });

        const fresh = await prisma.deck.findUnique({
          where: { id: deckId },
          include: { cards: { orderBy: { position: "asc" } } },
        });

        if (fresh) {
          const payload: DeckDTO = {
            id: fresh.id,
            name: fresh.name,
            discard: JSON.parse(fresh.discard) as string[],
            cards: fresh.cards.map((c) => ({
              id: c.id,
              name: c.name,
              suit: c.suit,
              value: c.value,
              zone: c.zone,
              ownerId: c.ownerId,
            })),
          };
          io.to(roomKey(roomId)).emit("deck:updated", payload);
        }

        io.to(roomKey(roomId)).emit(
          "chat:message",
          await systemMessage(roomId, `${user.name} drew ${drawn.name} from ${deck.name}.`),
        );
      } catch (error) {
        console.error("deck:draw", error);
        fail("Could not draw a card.");
      }
    });

    socket.on("disconnect", async () => {
      if (joinedRoom) await broadcastPresence(io, joinedRoom);
    });
  });
}

import { prisma } from "../src/lib/db";
import type {
  BoardDTO,
  DeckDTO,
  MemberDTO,
  MessageDTO,
  RoomStateDTO,
  TokenDTO,
  TurnEntry,
  TurnDTO,
} from "../src/lib/realtime-types";

export type Access = {
  roomId: string;
  code: string;
  isHost: boolean;
  role: "GM" | "PLAYER";
};

export async function resolveAccess(
  userId: string,
  globalRole: string,
  roomId: string,
): Promise<Access | null> {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) return null;

  if (room.hostId === userId) {
    return { roomId, code: room.code, isHost: true, role: "GM" };
  }

  const member = await prisma.roomMember.findUnique({
    where: { roomId_userId: { roomId, userId } },
  });

  if (!member) return null;
  return {
    roomId,
    code: room.code,
    isHost: member.role === "GM" || globalRole === "ADMIN",
    role: member.role === "GM" || globalRole === "ADMIN" ? "GM" : "PLAYER",
  };
}

export function toToken(token: {
  id: string;
  name: string;
  kind: string;
  color: string;
  imageUrl: string;
  x: number;
  y: number;
  size: number;
  visible: boolean;
  z: number;
  ownerId: string | null;
  characterId: string | null;
}): TokenDTO {
  return {
    id: token.id,
    name: token.name,
    kind: (token.kind as TokenDTO["kind"]) ?? "PC",
    color: token.color,
    imageUrl: token.imageUrl,
    x: token.x,
    y: token.y,
    size: token.size,
    visible: token.visible,
    z: token.z,
    ownerId: token.ownerId,
    characterId: token.characterId,
  };
}

export function toBoard(board: {
  id: string;
  name: string;
  imageUrl: string;
  gridSize: number;
  cols: number;
  rows: number;
  offsetX: number;
  offsetY: number;
  gridColor: string;
}): BoardDTO {
  return {
    id: board.id,
    name: board.name,
    imageUrl: board.imageUrl,
    gridSize: board.gridSize,
    cols: board.cols,
    rows: board.rows,
    offsetX: board.offsetX,
    offsetY: board.offsetY,
    gridColor: board.gridColor,
  };
}

export async function loadRoomState(roomId: string, viewer: { userId: string; role: "GM" | "PLAYER" }): Promise<RoomStateDTO | null> {
  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      board: true,
      members: { include: { user: true }, orderBy: { joinedAt: "asc" } },
      decks: { include: { cards: { orderBy: { position: "asc" } } } },
      turn: true,
      tokens: { orderBy: { z: "asc" } },
    },
  });
  if (!room) return null;

  const messages = await prisma.chatMessage.findMany({
    where: { roomId },
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  const members: MemberDTO[] = [
    ...(await prisma.user
      .findUnique({ where: { id: room.hostId } })
      .then((host) =>
        host
          ? [
              {
                userId: host.id,
                displayName: host.displayName,
                username: host.username,
                role: "GM" as const,
                color: host.avatarColor,
              },
            ]
          : [],
      )),
    ...room.members
      .filter((m) => m.userId !== room.hostId)
      .map((m) => ({
        userId: m.userId,
        displayName: m.user.displayName,
        username: m.user.username,
        role: (m.role === "GM" ? "GM" : "PLAYER") as "GM" | "PLAYER",
        color: m.user.avatarColor,
      })),
  ];

  const turn: TurnDTO = {
    order: room.turn ? (JSON.parse(room.turn.order) as TurnEntry[]) : [],
    current: room.turn?.current ?? 0,
    round: room.turn?.round ?? 1,
    active: room.turn?.active ?? false,
  };

  const decks: DeckDTO[] = room.decks.map((deck) => ({
    id: deck.id,
    name: deck.name,
    discard: JSON.parse(deck.discard) as string[],
    cards: deck.cards.map((card) => ({
      id: card.id,
      name: card.name,
      suit: card.suit,
      value: card.value,
      zone: card.zone,
      ownerId: card.ownerId,
    })),
  }));

  const visTokens = room.tokens.filter(
    (t) => t.visible || viewer.role === "GM" || t.ownerId === viewer.userId,
  );

  return {
    room: {
      id: room.id,
      code: room.code,
      title: room.title,
      description: room.description,
      gameType: room.gameType as "TRPG" | "BOARD",
      status: room.status,
      privacy: room.privacy,
      maxPlayers: room.maxPlayers,
      hostId: room.hostId,
      systemId: room.systemId,
    },
    board: room.board ? toBoard(room.board) : null,
    tokens: visTokens.map(toToken),
    members,
    messages: messages.reverse().map(
      (m): MessageDTO => ({
        id: m.id,
        userId: m.userId,
        authorName: m.authorName,
        body: m.body,
        kind: m.kind as MessageDTO["kind"],
        createdAt: m.createdAt.toISOString(),
      }),
    ),
    turn,
    decks,
    you: viewer,
  };
}

export async function systemMessage(roomId: string, body: string) {
  const message = await prisma.chatMessage.create({
    data: {
      roomId,
      authorName: "Chronicle",
      body,
      kind: "SYSTEM",
    },
  });
  return {
    id: message.id,
    userId: null,
    authorName: message.authorName,
    body: message.body,
    kind: "SYSTEM" as const,
    createdAt: message.createdAt.toISOString(),
  };
}

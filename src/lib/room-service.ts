import { prisma } from "./db";
import { getTemplate } from "./templates";
import { roomCode } from "./utils";

export type CreateRoomInput = {
  hostId: string;
  hostName: string;
  title: string;
  description?: string;
  templateId: string;
  privacy: "PUBLIC" | "PRIVATE";
  maxPlayers: number;
  scheduledAt?: Date | null;
};

export async function createRoomFromTemplate(input: CreateRoomInput) {
  const template = getTemplate(input.templateId);

  let code = roomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const exists = await prisma.room.findUnique({ where: { code } });
    if (!exists) break;
    code = roomCode();
  }

  const campaign = template.campaign
    ? await prisma.campaign.create({
        data: {
          hostId: input.hostId,
          title: template.campaign.title,
          description: template.campaign.description,
          systemId: template.systemId,
          npcs: {
            create: template.campaign.npcs.map((npc) => ({
              name: npc.name,
              role: npc.role,
              description: npc.description,
            })),
          },
          quests: {
            create: template.campaign.quests.map((quest) => ({
              title: quest.title,
              description: quest.description,
            })),
          },
        },
      })
    : null;

  const room = await prisma.room.create({
    data: {
      code,
      title: input.title,
      description: input.description ?? template.blurb,
      gameType: template.gameType,
      systemId: template.systemId,
      privacy: input.privacy,
      maxPlayers: input.maxPlayers,
      status: "SCHEDULED",
      scheduledAt: input.scheduledAt ?? null,
      hostId: input.hostId,
      campaignId: campaign?.id,
      board: {
        create: {
          name: template.label,
          imageUrl: template.map.image,
          cols: template.map.cols,
          rows: template.map.rows,
          gridSize: template.map.gridSize,
        },
      },
      turn: { create: { order: "[]" } },
      ...(template.deck
        ? {
            decks: {
              create: {
                name: template.deck.name,
                cards: {
                  create: template.deck.cards.map((card, index) => ({
                    name: card.name,
                    suit: card.suit,
                    value: card.value,
                    effect: card.effect,
                    zone: "DECK",
                    position: index,
                  })),
                },
              },
            },
          }
        : {}),
    },
    include: { board: true },
  });

  if (room.board) {
    for (const [index, token] of template.tokens.entries()) {
      let characterId: string | null = null;

      // Only TRPG player characters get a sheet; NPCs, props and board-game pieces do not.
      if (template.gameType === "TRPG" && token.kind === "PC") {
        const character = await prisma.character.create({
          data: {
            ownerId: input.hostId,
            roomId: room.id,
            name: token.name,
            ancestry: token.character?.ancestry ?? "Human",
            className: token.character?.className ?? "Adventurer",
            level: token.character?.level ?? 1,
            hp: token.character?.hp ?? 10,
            maxHp: token.character?.maxHp ?? 10,
            ac: token.character?.ac ?? 10,
            portrait: token.portrait ?? "",
            data: JSON.stringify(token.character?.data ?? {}),
          },
        });
        characterId = character.id;
      }

      await prisma.token.create({
        data: {
          roomId: room.id,
          boardId: room.board.id,
          name: token.name,
          kind: token.kind,
          color: token.color,
          imageUrl: token.portrait ?? "",
          x: token.x,
          y: token.y,
          z: index,
          characterId,
        },
      });
    }
  }

  await prisma.chatMessage.create({
    data: {
      roomId: room.id,
      authorName: "Chronicle",
      kind: "SYSTEM",
      body: `${input.hostName} opened “${input.title}”. The table is set.`,
    },
  });

  return room;
}

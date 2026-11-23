import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/db";
import { createRoomFromTemplate } from "../src/lib/room-service";

const PASSWORD = process.env.SEED_PASSWORD ?? "adventure123";

async function main() {
  console.log("Seeding Pixel VTT…");

  const hash = await bcrypt.hash(PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@emberfall.dev" },
    update: {},
    create: {
      username: "keeper",
      email: "admin@emberfall.dev",
      displayName: "The Keeper",
      passwordHash: hash,
      role: "ADMIN",
      avatarColor: "#c58cff",
      bio: "Maintains the hall, the ledger and the lights.",
    },
  });

  const gm = await prisma.user.upsert({
    where: { email: "gm@emberfall.dev" },
    update: {},
    create: {
      username: "gm",
      email: "gm@emberfall.dev",
      displayName: "Mother Sable",
      passwordHash: hash,
      role: "GM",
      avatarColor: "#ffc857",
      bio: "Keeper of the waystone. Runs The Emberfall Vault.",
    },
  });

  const player = await prisma.user.upsert({
    where: { email: "player@emberfall.dev" },
    update: {},
    create: {
      username: "vale",
      email: "player@emberfall.dev",
      displayName: "Vale",
      passwordHash: hash,
      role: "PLAYER",
      avatarColor: "#7dc4ff",
      bio: "Lantern keeper, occasional vault robber.",
    },
  });

  console.log(`  users: ${admin.username}, ${gm.username}, ${player.username}`);

  const existingRooms = await prisma.room.count();
  if (existingRooms > 0) {
    console.log("  rooms already exist — skipping room seed");
    return;
  }

  const emberfall = await createRoomFromTemplate({
    hostId: gm.id,
    hostName: gm.displayName,
    title: "The Emberfall Vault",
    templateId: "emberfall",
    privacy: "PUBLIC",
    maxPlayers: 5,
    scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
  });

  await prisma.room.update({ where: { id: emberfall.id }, data: { status: "LIVE" } });

  await prisma.roomMember.create({
    data: { roomId: emberfall.id, userId: player.id, role: "PLAYER" },
  });

  const vale = await prisma.token.findFirst({
    where: { roomId: emberfall.id, name: "Vale" },
  });

  if (vale) {
    await prisma.token.update({ where: { id: vale.id }, data: { ownerId: player.id } });
    if (vale.characterId) {
      await prisma.character.update({
        where: { id: vale.characterId },
        data: { ownerId: player.id },
      });
    }
  }

  const tokens = await prisma.token.findMany({
    where: { roomId: emberfall.id },
    orderBy: { z: "asc" },
  });

  await prisma.turnState.update({
    where: { roomId: emberfall.id },
    data: {
      order: JSON.stringify(
        tokens.map((token) => ({
          tokenId: token.id,
          name: token.name,
          initiative: 10 + ((token.z * 3) % 9),
        })),
      ),
      current: 0,
      round: 1,
      active: true,
    },
  });

  await prisma.chatMessage.createMany({
    data: [
      {
        roomId: emberfall.id,
        authorName: "Mother Sable",
        body: "The vault door is cold, but the lantern inside is colder. Keep to the light.",
        kind: "CHAT",
      },
      {
        roomId: emberfall.id,
        authorName: "Vale",
        body: "I have the lantern. Brann, take the front — Sera, watch the ceiling.",
        kind: "CHAT",
      },
    ],
  });

  const campaign = await prisma.campaign.findFirst({
    where: { title: "The Emberfall Vault" },
  });

  if (campaign) {
    await prisma.sessionRecord.create({
      data: {
        campaignId: campaign.id,
        userId: gm.id,
        title: "Session 0 — The ash road",
        summary:
          "The party met at the waystone, learned why the vault went dark, and agreed to open it before the next moon. No one mentioned the Warden.",
      },
    });
  }

  const lantern = await createRoomFromTemplate({
    hostId: gm.id,
    hostName: gm.displayName,
    title: "Lantern Run — Friday table",
    templateId: "lantern-run",
    privacy: "PUBLIC",
    maxPlayers: 4,
  });

  await prisma.roomMember.create({
    data: { roomId: lantern.id, userId: player.id, role: "PLAYER" },
  });

  console.log(`  rooms: ${emberfall.code} (TRPG), ${lantern.code} (BOARD)`);
  console.log(`\nDemo accounts (password: ${PASSWORD})`);
  console.log("  GM      gm@emberfall.dev");
  console.log("  Player  player@emberfall.dev");
  console.log("  Admin   admin@emberfall.dev\n");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

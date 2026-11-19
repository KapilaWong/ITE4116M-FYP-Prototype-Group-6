import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({ code: z.string().trim().min(4).max(12) });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a room code" }, { status: 400 });

  const code = parsed.data.code.toUpperCase();
  const room = await prisma.room.findUnique({
    where: { code },
    include: { members: true },
  });

  if (!room) return NextResponse.json({ error: "No table carries that code" }, { status: 404 });
  if (room.status === "ENDED") {
    return NextResponse.json({ error: "That table has closed" }, { status: 410 });
  }

  if (room.hostId === user.id) {
    return NextResponse.json({ ok: true, code: room.code });
  }

  const existing = room.members.find((member) => member.userId === user.id);
  if (!existing) {
    if (room.members.length + 1 >= room.maxPlayers) {
      return NextResponse.json({ error: "That table is full" }, { status: 409 });
    }

    await prisma.roomMember.create({
      data: { roomId: room.id, userId: user.id, role: "PLAYER" },
    });

    await prisma.chatMessage.create({
      data: {
        roomId: room.id,
        authorName: "Chronicle",
        kind: "SYSTEM",
        body: `${user.displayName} took a seat at the table.`,
      },
    });
  }

  return NextResponse.json({ ok: true, code: room.code });
}

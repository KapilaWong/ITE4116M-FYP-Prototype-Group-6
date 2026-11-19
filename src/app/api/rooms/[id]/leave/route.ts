import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return NextResponse.json({ error: "Table not found" }, { status: 404 });
  if (room.hostId === user.id) {
    return NextResponse.json({ error: "The host cannot leave their own table" }, { status: 400 });
  }

  await prisma.roomMember.deleteMany({ where: { roomId: id, userId: user.id } });

  await prisma.chatMessage.create({
    data: {
      roomId: id,
      authorName: "Chronicle",
      kind: "SYSTEM",
      body: `${user.displayName} left the table.`,
    },
  });

  return NextResponse.json({ ok: true });
}

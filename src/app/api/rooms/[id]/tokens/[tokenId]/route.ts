import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; tokenId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id, tokenId } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return NextResponse.json({ error: "Table not found" }, { status: 404 });
  if (room.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host can assign seats" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { ownerId?: string | null };
  const ownerId = body.ownerId ?? null;

  if (ownerId) {
    const member = await prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId: id, userId: ownerId } },
    });
    if (!member && room.hostId !== ownerId) {
      return NextResponse.json({ error: "That user is not seated here" }, { status: 400 });
    }
  }

  const token = await prisma.token.findUnique({ where: { id: tokenId } });
  if (!token || token.roomId !== id) {
    return NextResponse.json({ error: "Token not found" }, { status: 404 });
  }

  await prisma.token.update({ where: { id: tokenId }, data: { ownerId } });

  if (token.characterId) {
    await prisma.character.update({
      where: { id: token.characterId },
      data: { ownerId: ownerId ?? room.hostId },
    });
  }

  return NextResponse.json({ ok: true });
}

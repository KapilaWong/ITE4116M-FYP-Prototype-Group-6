import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rollFormula } from "@/lib/dice";
import type { TurnEntry } from "@/lib/realtime-types";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return NextResponse.json({ error: "Table not found" }, { status: 404 });
  if (room.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host can roll initiative" }, { status: 403 });
  }

  const tokens = await prisma.token.findMany({ where: { roomId: id } });
  if (!tokens.length) return NextResponse.json({ error: "No tokens on the board" }, { status: 400 });

  const order: TurnEntry[] = tokens
    .map((token) => ({
      tokenId: token.id,
      name: token.name,
      initiative: rollFormula("d20").total,
    }))
    .sort((a, b) => b.initiative - a.initiative);

  return NextResponse.json({ ok: true, order });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  title: z.string().trim().min(3).max(60).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(["SCHEDULED", "LIVE", "ENDED"]).optional(),
  privacy: z.enum(["PUBLIC", "PRIVATE"]).optional(),
  maxPlayers: z.coerce.number().int().min(2).max(8).optional(),
  board: z
    .object({
      cols: z.coerce.number().int().min(6).max(40).optional(),
      rows: z.coerce.number().int().min(6).max(30).optional(),
      gridSize: z.coerce.number().int().min(32).max(96).optional(),
      name: z.string().trim().max(60).optional(),
    })
    .optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const room = await prisma.room.findUnique({ where: { id } });
  if (!room) return NextResponse.json({ error: "Table not found" }, { status: 404 });
  if (room.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host can change this table" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { board, ...roomData } = parsed.data;

  await prisma.room.update({ where: { id }, data: roomData });

  if (board) {
    await prisma.board.updateMany({
      where: { roomId: id },
      data: {
        ...(board.cols !== undefined ? { cols: board.cols } : {}),
        ...(board.rows !== undefined ? { rows: board.rows } : {}),
        ...(board.gridSize !== undefined ? { gridSize: board.gridSize } : {}),
        ...(board.name !== undefined ? { name: board.name } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createRoomFromTemplate } from "@/lib/room-service";

const schema = z.object({
  title: z.string().trim().min(3, "Give the table a name").max(60),
  description: z.string().trim().max(500).optional(),
  template: z.string().default("emberfall"),
  privacy: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  maxPlayers: z.coerce.number().int().min(2).max(8).default(5),
  scheduledAt: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (user.role === "PLAYER") {
    return NextResponse.json({ error: "Only GMs can open a table" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const room = await createRoomFromTemplate({
    hostId: user.id,
    hostName: user.displayName,
    title: parsed.data.title,
    description: parsed.data.description,
    templateId: parsed.data.template,
    privacy: parsed.data.privacy,
    maxPlayers: parsed.data.maxPlayers,
    scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "room.create", target: room.code },
  });

  return NextResponse.json({ ok: true, code: room.code, roomId: room.id });
}

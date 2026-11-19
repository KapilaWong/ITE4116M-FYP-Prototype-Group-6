import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  type: z.enum(["npc", "quest", "session"]),
  name: z.string().trim().max(60).optional(),
  role: z.string().trim().max(60).optional(),
  description: z.string().trim().max(2000).optional(),
  title: z.string().trim().max(80).optional(),
  summary: z.string().trim().max(4000).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const campaign = await prisma.campaign.findUnique({ where: { id } });
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  if (campaign.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host writes the ledger" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid entry" }, { status: 400 });
  }

  const input = parsed.data;

  if (input.type === "npc") {
    if (!input.name) return NextResponse.json({ error: "NPC needs a name" }, { status: 400 });
    await prisma.npc.create({
      data: {
        campaignId: id,
        name: input.name,
        role: input.role ?? "",
        description: input.description ?? "",
      },
    });
  }

  if (input.type === "quest") {
    if (!input.title) return NextResponse.json({ error: "Quest needs a title" }, { status: 400 });
    await prisma.quest.create({
      data: {
        campaignId: id,
        title: input.title,
        description: input.description ?? "",
      },
    });
  }

  if (input.type === "session") {
    if (!input.title) return NextResponse.json({ error: "Session needs a title" }, { status: 400 });
    await prisma.sessionRecord.create({
      data: {
        campaignId: id,
        userId: user.id,
        title: input.title,
        summary: input.summary ?? "",
      },
    });
  }

  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({ status: z.enum(["OPEN", "DONE"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const { id } = await params;
  const quest = await prisma.quest.findUnique({
    where: { id },
    include: { campaign: true },
  });
  if (!quest) return NextResponse.json({ error: "Quest not found" }, { status: 404 });
  if (quest.campaign.hostId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only the host can update quests" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid status" }, { status: 400 });

  await prisma.quest.update({ where: { id }, data: { status: parsed.data.status } });
  return NextResponse.json({ ok: true });
}

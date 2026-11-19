import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  title: z.string().trim().min(3, "Title the campaign").max(80),
  description: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (user.role === "PLAYER") {
    return NextResponse.json({ error: "Only GMs keep a campaign ledger" }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const campaign = await prisma.campaign.create({
    data: {
      hostId: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? "",
    },
  });

  return NextResponse.json({ ok: true, id: campaign.id });
}

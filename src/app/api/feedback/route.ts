import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  message: z.string().trim().min(3, "Tell us a little more").max(1000),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid feedback" }, { status: 400 });
  }

  await prisma.feedback.create({
    data: { userId: user.id, rating: parsed.data.rating, message: parsed.data.message },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "feedback.create", target: String(parsed.data.rating) },
  });

  return NextResponse.json({ ok: true });
}

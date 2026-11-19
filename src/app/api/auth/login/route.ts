import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

const schema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const { identifier, password } = parsed.data;
  const normalized = identifier.toLowerCase();

  const user = await prisma.user.findFirst({
    where: { OR: [{ username: identifier }, { email: normalized }] },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Those credentials do not match" }, { status: 401 });
  }

  await createSession(user);
  await prisma.auditLog.create({
    data: { userId: user.id, action: "auth.login", target: user.username },
  });

  return NextResponse.json({ ok: true, user: { id: user.id, role: user.role } });
}

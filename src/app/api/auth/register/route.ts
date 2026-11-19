import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";

const schema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username needs at least 3 characters")
    .max(20, "Username is too long")
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers and underscore only"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password needs at least 8 characters").max(72),
  displayName: z.string().trim().min(2, "Tell us what to call you").max(40),
  asGm: z.boolean().optional(),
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
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const { username, email, password, displayName, asGm } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
    select: { username: true, email: true },
  });

  if (existing) {
    const field = existing.email === email ? "email" : "username";
    return NextResponse.json({ error: `That ${field} is already taken` }, { status: 409 });
  }

  const userCount = await prisma.user.count();

  const user = await prisma.user.create({
    data: {
      username,
      email,
      displayName,
      passwordHash: await hashPassword(password),
      role: asGm || userCount === 0 ? "GM" : "PLAYER",
      avatarColor: ["#ffc857", "#6fc45f", "#ff7a45", "#7dc4ff", "#c58cff"][userCount % 5],
    },
  });

  await prisma.auditLog.create({
    data: { userId: user.id, action: "auth.register", target: user.username },
  });

  await createSession(user);

  return NextResponse.json({ ok: true, user: { id: user.id, role: user.role } });
}

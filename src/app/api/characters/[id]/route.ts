import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  ancestry: z.string().trim().max(30).optional(),
  className: z.string().trim().max(30).optional(),
  level: z.coerce.number().int().min(1).max(20).optional(),
  hp: z.coerce.number().int().min(0).max(999).optional(),
  maxHp: z.coerce.number().int().min(1).max(999).optional(),
  ac: z.coerce.number().int().min(1).max(40).optional(),
  portrait: z.string().max(300).optional(),
  data: z
    .object({
      attributes: z.record(z.string(), z.coerce.number().int().min(1).max(30)).optional(),
      skills: z.array(z.string().max(40)).max(40).optional(),
      inventory: z.array(z.string().max(80)).max(80).optional(),
      notes: z.string().max(4000).optional(),
    })
    .optional(),
});

async function authorize(id: string) {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in first" }, { status: 401 }) };
  const character = await prisma.character.findUnique({ where: { id } });
  if (!character) return { error: NextResponse.json({ error: "Character not found" }, { status: 404 }) };
  if (character.ownerId !== user.id && user.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "This sheet is not yours" }, { status: 403 }) };
  }
  return { user, character };
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await authorize(id);
  if (auth.error) return auth.error;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid sheet" }, { status: 400 });
  }

  const input = parsed.data;
  const maxHp = input.maxHp ?? auth.character!.maxHp;

  await prisma.character.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.ancestry !== undefined ? { ancestry: input.ancestry } : {}),
      ...(input.className !== undefined ? { className: input.className } : {}),
      ...(input.level !== undefined ? { level: input.level } : {}),
      ...(input.maxHp !== undefined ? { maxHp: input.maxHp } : {}),
      ...(input.ac !== undefined ? { ac: input.ac } : {}),
      ...(input.portrait !== undefined ? { portrait: input.portrait } : {}),
      ...(input.hp !== undefined ? { hp: Math.min(input.hp, maxHp) } : {}),
      ...(input.data !== undefined ? { data: JSON.stringify(input.data) } : {}),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await authorize(id);
  if (auth.error) return auth.error;

  await prisma.character.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

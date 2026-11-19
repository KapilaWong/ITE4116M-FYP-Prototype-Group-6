import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const sheetData = z.object({
  attributes: z.record(z.string(), z.coerce.number().int().min(1).max(30)).optional(),
  skills: z.array(z.string().max(40)).max(40).optional(),
  inventory: z.array(z.string().max(80)).max(80).optional(),
  notes: z.string().max(4000).optional(),
});

const createSchema = z.object({
  name: z.string().trim().min(2, "Name the character").max(40),
  ancestry: z.string().trim().max(30).default("Human"),
  className: z.string().trim().max(30).default("Adventurer"),
  level: z.coerce.number().int().min(1).max(20).default(1),
  hp: z.coerce.number().int().min(0).max(999).default(10),
  maxHp: z.coerce.number().int().min(1).max(999).default(10),
  ac: z.coerce.number().int().min(1).max(40).default(10),
  portrait: z.string().max(300).default(""),
  data: sheetData.default({}),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid sheet" }, { status: 400 });
  }

  const input = parsed.data;
  const character = await prisma.character.create({
    data: {
      ownerId: user.id,
      name: input.name,
      ancestry: input.ancestry,
      className: input.className,
      level: input.level,
      hp: Math.min(input.hp, input.maxHp),
      maxHp: input.maxHp,
      ac: input.ac,
      portrait: input.portrait,
      data: JSON.stringify({
        attributes: input.data.attributes ?? { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
        skills: input.data.skills ?? [],
        inventory: input.data.inventory ?? [],
        notes: input.data.notes ?? "",
      }),
    },
  });

  return NextResponse.json({ ok: true, id: character.id });
}

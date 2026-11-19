import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseJson } from "@/lib/utils";
import { CharacterEditor } from "@/components/characters/character-editor";
import type { CharacterSheet } from "@/components/characters/character-editor";

export default async function CharacterPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user) redirect("/login");

  const character = await prisma.character.findUnique({
    where: { id },
    include: { token: { include: { room: true } } },
  });

  if (!character) notFound();
  if (character.ownerId !== user.id && user.role !== "ADMIN") redirect("/characters");

  const sheet: CharacterSheet = {
    id: character.id,
    name: character.name,
    ancestry: character.ancestry,
    className: character.className,
    level: character.level,
    hp: character.hp,
    maxHp: character.maxHp,
    ac: character.ac,
    portrait: character.portrait,
    data: parseJson(character.data, {
      attributes: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
      skills: [],
      inventory: [],
      notes: "",
    }),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/characters" className="link-underline text-[16px] text-[#7a6547]">
          ← All characters
        </Link>
        {character.token?.room && (
          <Link
            href={`/room/${character.token.room.code}`}
            className="pixel-btn pixel-btn--ghost pixel-btn--sm"
          >
            Seated at {character.token.room.title}
          </Link>
        )}
      </div>
      <CharacterEditor sheet={sheet} />
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PixelBadge, PixelLinkButton, PixelPanel } from "@/components/ui/pixel";
import { NewCharacter } from "@/components/characters/new-character";
import { parseJson } from "@/lib/utils";

type SheetData = {
  attributes?: Record<string, number>;
  skills?: string[];
  inventory?: string[];
};

export default async function CharactersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const characters = await prisma.character.findMany({
    where: { ownerId: user.id },
    include: { token: { include: { room: true } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line/70 pb-5">
        <div>
          <p className="display text-[9px] uppercase tracking-[0.25em] text-accent-dim">
            Character forge
          </p>
          <h1 className="display mt-3 text-[22px] text-ink">
            Your <span className="text-accent">characters</span>
          </h1>
          <p className="mt-2 text-[18px] text-[#5f4e38]">
            Sheets live in the database and follow you between tables.
          </p>
        </div>
        <NewCharacter />
      </header>

      {characters.length === 0 ? (
        <PixelPanel className="mt-6 p-8 text-center">
          <p className="display text-[12px] text-[#7a6547]">No characters yet</p>
          <p className="mt-2 text-[17px] text-[#8f7c5f]">
            Forge one, or take a seat at a table that ships pregens.
          </p>
          <PixelLinkButton href="/hall" variant="ghost" className="mt-4">
            Browse tables
          </PixelLinkButton>
        </PixelPanel>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {characters.map((character) => {
            const data = parseJson<SheetData>(character.data, {});
            const skills = data.skills?.length ?? 0;
            return (
              <Link key={character.id} href={`/characters/${character.id}`} className="group">
                <PixelPanel className="h-full overflow-hidden transition-transform group-hover:-translate-y-1">
                  <div className="flex gap-3 border-b-2 border-line p-3">
                    <div className="h-16 w-16 shrink-0 border-2 border-ink-950 bg-paper-2">
                      {character.portrait ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={character.portrait}
                          alt=""
                          className="pixelated h-full w-full object-cover"
                        />
                      ) : (
                        <span className="display grid h-full place-items-center text-[16px] text-accent">
                          {character.name.slice(0, 1)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="display truncate text-[12px] text-ink group-hover:text-accent">
                        {character.name}
                      </p>
                      <p className="mt-1 text-[15px] text-[#7a6547]">
                        Lv {character.level} {character.ancestry} {character.className}
                      </p>
                      <p className="mt-1 text-[14px] text-[#8f7c5f]">
                        HP {character.hp}/{character.maxHp} · AC {character.ac}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between p-3">
                    <div className="flex gap-2">
                      <PixelBadge tone="moss">{skills} skills</PixelBadge>
                      <PixelBadge tone="dim">{data.inventory?.length ?? 0} items</PixelBadge>
                    </div>
                    {character.token?.room ? (
                      <PixelBadge tone="torch">seated</PixelBadge>
                    ) : (
                      <PixelBadge tone="dim">idle</PixelBadge>
                    )}
                  </div>
                </PixelPanel>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

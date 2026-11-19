import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { PixelBadge, PixelLinkButton, PixelPanel } from "@/components/ui/pixel";

const features = [
  {
    icon: "▦",
    title: "Shared Battle Map",
    body: "Upload a map, snap tokens to the grid, and drag your hero. Every move syncs to the table in real time.",
    tone: "torch" as const,
  },
  {
    icon: "⟳",
    title: "Dice & Turns",
    body: "Server-rolled formulas like 2d6+3 and d20 with advantage. Initiative, rounds and the active combatant live in one tracker.",
    tone: "moss" as const,
  },
  {
    icon: "✦",
    title: "Campaign Ledger",
    body: "Characters, NPCs, quests and session records persist between nights — no more scattered notes.",
    tone: "ember" as const,
  },
  {
    icon: "◈",
    title: "The Oracle",
    body: "Reserved for a later phase. Rule guidance and generated content are intentionally not part of this build.",
    tone: "dim" as const,
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:py-14">
      <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <PixelBadge tone="torch">Adventure Pixel Theme</PixelBadge>
            <PixelBadge tone="dim">FYP · ITE4116M</PixelBadge>
          </div>

          <h1 className="font-pixel mt-5 text-[30px] leading-[1.6] text-ink text-shadow-pixel sm:text-[40px]">
            PIXEL
            <span className="text-accent"> VTT</span>
          </h1>

          <p className="mt-4 max-w-xl text-[21px] leading-relaxed text-[#4e3d2a]">
            A web-based virtual tabletop for tabletop role-playing games and tabletop nights.
            Gather your party in a browser, share a pixel map, roll in the open, and keep the
            campaign alive between sessions.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <PixelLinkButton href={user ? "/hall" : "/register"} className="text-[11px]">
              {user ? "Enter the Guild Hall" : "Forge your account"}
            </PixelLinkButton>
            <PixelLinkButton href={user ? "/characters" : "/login"} variant="ghost">
              {user ? "Your characters" : "Sign in"}
            </PixelLinkButton>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <PixelBadge tone="moss">Grass route</PixelBadge>
            <PixelBadge tone="ember">Ember ruins</PixelBadge>
            <PixelBadge tone="ghost">Tide table</PixelBadge>
            <span className="text-[15px] text-[#7a6547]">three vibes, one table</span>
          </div>

          <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t-2 border-line/70 pt-4">
            {[
              ["18", "requirements mapped"],
              ["3", "roles, enforced"],
              ["1", "database, persisted"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="display text-[18px] text-accent">{value}</dt>
                <dd className="display mt-1 text-[8px] uppercase tracking-widest text-[#7a6547]">
                  {label}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative">
          <div className="pixel-panel scanlines overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-line bg-paper-2 px-3 py-2">
              <span className="display text-[9px] uppercase tracking-widest text-[#7a6547]">
                The Emberfall Vault · Room EMBVLT
              </span>
              <span className="flex gap-1">
                <span className="h-2 w-2 bg-moss" />
                <span className="h-2 w-2 bg-sun" />
                <span className="h-2 w-2 bg-ember" />
              </span>
            </div>
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/art/maps/emberfall-vault.svg"
                alt="Pixel-art dungeon map preview"
                className="pixelated h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-ink-950/20" />
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                <span className="pixel-badge text-accent">Live table preview</span>
                <span className="display text-[8px] uppercase tracking-widest text-ink-soft">
                  4 adventurers · round 3
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t-2 border-line bg-paper-2 px-3 py-2">
              <span className="display text-[8px] uppercase tracking-widest text-accent">
                d20 → 17
              </span>
              <span className="h-1.5 flex-1 bg-line" />
              <span className="display text-[8px] uppercase tracking-widest text-[#7a6547]">
                Synced · 84 ms
              </span>
            </div>
          </div>
          <p className="display mt-3 text-center text-[8px] uppercase tracking-[0.2em] text-[#8f7c5f]">
            Preview art is generated · gameplay is server-authoritative
          </p>
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="display text-[14px] text-ink">What is on the table</h2>
          <span className="display text-[8px] uppercase tracking-widest text-[#8f7c5f]">
            core scope · no AI yet
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <PixelPanel key={feature.title} className="flex h-full flex-col p-4">
              <span className="display text-[22px] text-accent">{feature.icon}</span>
              <h3 className="display mt-3 text-[11px] text-ink">{feature.title}</h3>
              <p className="mt-2 text-[17px] leading-snug text-[#5f4e38]">{feature.body}</p>
              {feature.title === "The Oracle" && (
                <PixelBadge tone="dim" className="mt-3 self-start">
                  roadmap
                </PixelBadge>
              )}
            </PixelPanel>
          ))}
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          ["1", "Create or join", "A GM opens a table and shares a six-letter room code."],
          ["2", "Take your seat", "Players join from any browser; the party roster updates live."],
          ["3", "Play the night", "Move tokens, roll dice, advance turns, and write it into the ledger."],
        ].map(([step, title, body]) => (
          <div key={step} className="border-l-2 border-line pl-4">
            <span className="display text-[10px] text-accent">STEP {step}</span>
            <h3 className="display mt-2 text-[11px] text-ink">{title}</h3>
            <p className="mt-1 text-[17px] text-[#5f4e38]">{body}</p>
          </div>
        ))}
      </section>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t-2 border-line/70 pt-5">
        <p className="display text-[8px] uppercase tracking-widest text-[#8f7c5f]">
          Next.js · Socket.IO · Prisma · SQLite
        </p>
        <div className="flex items-center gap-3 text-[15px] text-[#7a6547]">
          <Link href="/feedback" className="link-underline">
            Send feedback
          </Link>
          <span aria-hidden>·</span>
          <Link href="/oracle" className="link-underline">
            Oracle status
          </Link>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Avatar, PixelBadge, PixelLinkButton, PixelPanel } from "@/components/ui/pixel";
import { CreateTablePanel } from "@/components/hall/create-table";
import { JoinByCode } from "@/components/hall/join-by-code";
import { formatDate } from "@/lib/utils";

const statusTone: Record<string, "torch" | "moss" | "dim"> = {
  SCHEDULED: "torch",
  LIVE: "moss",
  ENDED: "dim",
};

export default async function HallPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [openRooms, hosted, memberships, characterCount, campaignCount] = await Promise.all([
    prisma.room.findMany({
      where: { privacy: "PUBLIC", status: { not: "ENDED" }, hostId: { not: user.id } },
      include: {
        host: true,
        board: true,
        _count: { select: { members: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    prisma.room.findMany({
      where: { hostId: user.id },
      include: { board: true, _count: { select: { members: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.roomMember.findMany({
      where: { userId: user.id, room: { hostId: { not: user.id } } },
      include: { room: { include: { host: true, board: true, _count: { select: { members: true } } } } },
      orderBy: { joinedAt: "desc" },
      take: 6,
    }),
    prisma.character.count({ where: { ownerId: user.id } }),
    prisma.campaign.count({ where: { hostId: user.id } }),
  ]);

  const yourTables = [
    ...hosted.map((room) => ({ room, role: "GM" as const })),
    ...memberships.map((membership) => ({ room: membership.room, role: "PLAYER" as const })),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line/70 pb-5">
        <div>
          <p className="display text-[9px] uppercase tracking-[0.25em] text-accent-dim">
            Gathering place
          </p>
          <h1 className="display mt-3 text-[26px] text-ink">
            The Guild <span className="text-accent">Hall</span>
          </h1>
          <p className="mt-2 max-w-xl text-[18px] text-[#5f4e38]">
            Welcome back, {user.displayName}. Take a seat, open a table, or copy a code to your party.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Avatar name={user.displayName} color={user.avatarColor} size={44} />
          <div>
            <p className="display text-[10px] text-ink">{user.displayName}</p>
            <p className="mt-1 text-[15px] text-[#7a6547]">
              @{user.username} · <span className="text-accent">{user.role}</span>
            </p>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-7">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="display text-[12px] text-ink">Your tables</h2>
              <PixelBadge tone="dim">{yourTables.length} seats</PixelBadge>
            </div>

            {yourTables.length === 0 ? (
              <PixelPanel className="p-6 text-center">
                <p className="display text-[11px] text-[#7a6547]">No seat claimed yet</p>
                <p className="mt-2 text-[17px] text-[#8f7c5f]">
                  Join an open table below, or open one of your own.
                </p>
              </PixelPanel>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {yourTables.map(({ room, role }) => (
                  <Link key={room.id} href={`/room/${room.code}`} className="group block">
                    <PixelPanel className="h-full p-3 transition-transform group-hover:-translate-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="display text-[11px] leading-relaxed text-ink group-hover:text-accent">
                            {room.title}
                          </p>
                          <p className="mt-1 text-[15px] text-[#7a6547]">
                            {room.gameType === "TRPG" ? "TRPG" : "Board game"} ·{" "}
                            {room._count.members + 1}/{room.maxPlayers} seats
                          </p>
                        </div>
                        <PixelBadge tone={role === "GM" ? "torch" : "ghost"}>{role}</PixelBadge>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-line pt-2">
                        <span className="display text-[9px] uppercase tracking-widest text-ink-soft">
                          {room.code}
                        </span>
                        <PixelBadge tone={statusTone[room.status] ?? "dim"}>{room.status}</PixelBadge>
                      </div>
                    </PixelPanel>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="display text-[12px] text-ink">Open tables</h2>
              <PixelBadge tone="dim">public · recruiting</PixelBadge>
            </div>

            {openRooms.length === 0 ? (
              <PixelPanel className="p-6 text-center">
                <p className="display text-[11px] text-[#7a6547]">The hall is quiet</p>
                <p className="mt-2 text-[17px] text-[#8f7c5f]">
                  No public tables right now. Be the one who opens one.
                </p>
              </PixelPanel>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {openRooms.map((room) => {
                  const seatsTaken = room._count.members + 1;
                  const full = seatsTaken >= room.maxPlayers;
                  return (
                    <PixelPanel key={room.id} className="overflow-hidden">
                      <div className="relative h-24 w-full overflow-hidden border-b-2 border-line bg-paper">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={room.board?.imageUrl ?? "/art/maps/emberfall-vault.svg"}
                          alt=""
                          className="pixelated h-full w-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 to-transparent" />
                        <div className="absolute bottom-2 left-2">
                          <PixelBadge tone={statusTone[room.status] ?? "dim"}>{room.status}</PixelBadge>
                        </div>
                        <div className="absolute bottom-2 right-2">
                          <PixelBadge tone={full ? "blood" : "moss"}>
                            {seatsTaken}/{room.maxPlayers}
                          </PixelBadge>
                        </div>
                      </div>
                      <div className="p-3">
                        <p className="display text-[11px] leading-relaxed text-ink">{room.title}</p>
                        <p className="mt-1 line-clamp-2 text-[15px] text-[#7a6547]">{room.description}</p>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[14px] text-[#8f7c5f]">
                            GM {room.host.displayName}
                          </span>
                          <PixelLinkButton
                            href={`/room/${room.code}`}
                            size="sm"
                            variant={full ? "ghost" : "primary"}
                          >
                            {full ? "View" : "Join"}
                          </PixelLinkButton>
                        </div>
                        {room.scheduledAt && (
                          <p className="mt-2 border-t border-line pt-2 text-[14px] text-[#8f7c5f]">
                            Next: {formatDate(room.scheduledAt)}
                          </p>
                        )}
                      </div>
                    </PixelPanel>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {user.role === "PLAYER" ? (
            <PixelPanel className="p-4" title="Host a table" eyebrow="GM access">
              <p className="text-[16px] leading-snug text-[#5f4e38]">
                Your account is a <span className="text-accent">Player</span>. Ask a GM to promote you
                before opening a table, or join one from the hall.
              </p>
            </PixelPanel>
          ) : (
            <CreateTablePanel />
          )}

          <JoinByCode />
          <OracleCard />
        </aside>
      </div>
    </div>
  );
}

function OracleCard() {
  return (
    <PixelPanel className="p-4" eyebrow="Reserved" title="The Oracle">
      <p className="text-[16px] leading-snug text-[#5f4e38]">
        Rule answers, generated scenes and session summaries are deliberately paused for this milestone.
        The panel exists, the provider interface exists, the model does not.
      </p>
      <Link href="/oracle" className="link-underline mt-3 inline-block text-[15px] text-accent">
        Read the roadmap →
      </Link>
    </PixelPanel>
  );
}

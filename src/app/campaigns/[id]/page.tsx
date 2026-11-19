import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PixelBadge, PixelPanel } from "@/components/ui/pixel";
import { LedgerTools } from "@/components/campaigns/ledger-tools";
import { QuestToggle } from "@/components/campaigns/quest-toggle";
import { formatDate } from "@/lib/utils";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const { id } = await params;
  if (!user) redirect("/login");

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      host: true,
      npcs: { orderBy: { name: "asc" } },
      quests: { orderBy: { status: "asc" } },
      sessionRecords: { orderBy: { playedAt: "desc" } },
      rooms: true,
    },
  });

  if (!campaign) notFound();

  const isHost = campaign.hostId === user.id || user.role === "ADMIN";

  if (!isHost) {
    const membership = await prisma.roomMember.findFirst({
      where: { userId: user.id, room: { campaignId: campaign.id } },
    });
    if (!membership) redirect("/campaigns");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/campaigns" className="link-underline text-[16px] text-[#7a6547]">
        ← All campaigns
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4 border-b-2 border-line/70 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <PixelBadge tone="torch">{campaign.systemId}</PixelBadge>
            <PixelBadge tone="dim">host {campaign.host.displayName}</PixelBadge>
          </div>
          <h1 className="display mt-3 text-[22px] leading-relaxed text-ink">{campaign.title}</h1>
          <p className="mt-2 max-w-2xl text-[17px] text-[#5f4e38]">{campaign.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {campaign.rooms.map((room) => (
            <Link key={room.id} href={`/room/${room.code}`} className="pixel-btn pixel-btn--ghost pixel-btn--sm">
              {room.title}
            </Link>
          ))}
        </div>
      </header>

      {isHost && (
        <div className="mt-5">
          <LedgerTools campaignId={campaign.id} />
        </div>
      )}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <PixelPanel title={`Quests · ${campaign.quests.length}`} eyebrow="Objectives">
            <ul className="divide-y-2 divide-line">
              {campaign.quests.length === 0 && (
                <li className="px-4 py-3 text-[16px] text-[#8f7c5f]">No quests recorded.</li>
              )}
              {campaign.quests.map((quest) => (
                <li key={quest.id} className="flex items-start gap-3 px-4 py-3">
                  <QuestToggle
                    questId={quest.id}
                    status={quest.status}
                    disabled={!isHost}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[17px] ${
                        quest.status === "DONE" ? "text-[#8f7c5f] line-through" : "text-ink"
                      }`}
                    >
                      {quest.title}
                    </p>
                    {quest.description && (
                      <p className="mt-1 text-[15px] text-[#7a6547]">{quest.description}</p>
                    )}
                  </div>
                  <PixelBadge tone={quest.status === "DONE" ? "moss" : "torch"}>
                    {quest.status}
                  </PixelBadge>
                </li>
              ))}
            </ul>
          </PixelPanel>

          <PixelPanel title={`Session records · ${campaign.sessionRecords.length}`} eyebrow="Chronicle">
            <ul className="divide-y-2 divide-line">
              {campaign.sessionRecords.length === 0 && (
                <li className="px-4 py-3 text-[16px] text-[#8f7c5f]">No sessions recorded.</li>
              )}
              {campaign.sessionRecords.map((record) => (
                <li key={record.id} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="display text-[10px] text-ink">{record.title}</p>
                    <span className="text-[13px] text-[#9c8869]">{formatDate(record.playedAt)}</span>
                  </div>
                  {record.summary && (
                    <p className="mt-1 whitespace-pre-wrap text-[15px] text-[#5f4e38]">{record.summary}</p>
                  )}
                </li>
              ))}
            </ul>
          </PixelPanel>
        </div>

        <PixelPanel title={`NPCs · ${campaign.npcs.length}`} eyebrow="Cast">
          <ul className="divide-y-2 divide-line">
            {campaign.npcs.length === 0 && (
              <li className="px-4 py-3 text-[16px] text-[#8f7c5f]">No NPCs recorded.</li>
            )}
            {campaign.npcs.map((npc) => (
              <li key={npc.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="display text-[10px] text-ink">{npc.name}</p>
                  {npc.role && <PixelBadge tone="dim">{npc.role}</PixelBadge>}
                </div>
                {npc.description && (
                  <p className="mt-1 text-[15px] text-[#5f4e38]">{npc.description}</p>
                )}
              </li>
            ))}
          </ul>
        </PixelPanel>
      </div>
    </div>
  );
}

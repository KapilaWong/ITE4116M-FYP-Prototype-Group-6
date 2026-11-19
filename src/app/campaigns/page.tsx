import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PixelBadge, PixelLinkButton, PixelPanel } from "@/components/ui/pixel";
import { NewCampaign } from "@/components/campaigns/new-campaign";
import { formatDate } from "@/lib/utils";

export default async function CampaignsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const campaigns = await prisma.campaign.findMany({
    where: {
      OR: [
        { hostId: user.id },
        { rooms: { some: { members: { some: { userId: user.id } } } } },
      ],
    },
    include: {
      rooms: true,
      _count: { select: { npcs: true, quests: true, sessionRecords: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-line/70 pb-5">
        <div>
          <p className="display text-[9px] uppercase tracking-[0.25em] text-accent-dim">Campaign ledger</p>
          <h1 className="display mt-3 text-[22px] text-ink">
            Long <span className="text-accent">campaigns</span>
          </h1>
          <p className="mt-2 text-[18px] text-[#5f4e38]">
            NPCs, quests and session records — stored, not lost in a group chat.
          </p>
        </div>
        {(user.role === "GM" || user.role === "ADMIN") && <NewCampaign />}
      </header>

      {campaigns.length === 0 ? (
        <PixelPanel className="mt-6 p-8 text-center">
          <p className="display text-[12px] text-[#7a6547]">The ledger is empty</p>
          <p className="mt-2 text-[17px] text-[#8f7c5f]">
            Open a TRPG table to seed a campaign, or write one from scratch.
          </p>
          <PixelLinkButton href="/hall" variant="ghost" className="mt-4">
            Go to the hall
          </PixelLinkButton>
        </PixelPanel>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {campaigns.map((campaign) => (
            <Link key={campaign.id} href={`/campaigns/${campaign.id}`} className="group">
              <PixelPanel className="h-full p-4 transition-transform group-hover:-translate-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="display text-[13px] leading-relaxed text-ink group-hover:text-accent">
                    {campaign.title}
                  </h2>
                  <PixelBadge tone={campaign.hostId === user.id ? "torch" : "ghost"}>
                    {campaign.hostId === user.id ? "host" : "player"}
                  </PixelBadge>
                </div>
                <p className="mt-2 line-clamp-2 text-[16px] text-[#5f4e38]">{campaign.description}</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t-2 border-line pt-3">
                  {[
                    ["NPCs", campaign._count.npcs],
                    ["Quests", campaign._count.quests],
                    ["Sessions", campaign._count.sessionRecords],
                  ].map(([label, value]) => (
                    <div key={String(label)}>
                      <dt className="display text-[8px] uppercase tracking-widest text-[#8f7c5f]">{label}</dt>
                      <dd className="display mt-1 text-[14px] text-accent">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-[13px] text-[#9c8869]">
                  {campaign.rooms.length} table{campaign.rooms.length === 1 ? "" : "s"} · updated{" "}
                  {formatDate(campaign.updatedAt)}
                </p>
              </PixelPanel>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

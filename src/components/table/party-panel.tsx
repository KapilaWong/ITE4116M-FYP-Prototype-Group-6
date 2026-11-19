"use client";

import Link from "next/link";
import { Avatar, HpBar, PixelBadge } from "@/components/ui/pixel";
import type { MemberDTO, PresenceEntry, TokenDTO, TurnDTO } from "@/lib/realtime-types";

export function PartyPanel({
  members,
  presence,
  tokens,
  you,
  turn,
}: {
  members: MemberDTO[];
  presence: PresenceEntry[];
  tokens: TokenDTO[];
  you: { userId: string; role: "GM" | "PLAYER" };
  turn: TurnDTO;
}) {
  const online = new Set(presence.map((entry) => entry.userId));
  const myToken = tokens.find((token) => token.ownerId === you.userId);
  const activeId = turn.active ? turn.order[turn.current]?.tokenId : null;

  return (
    <div className="space-y-4 p-3">
      <section>
        <h3 className="display text-[9px] uppercase tracking-widest text-[#7a6547]">
          Party · {members.length}
        </h3>
        <ul className="mt-2 space-y-1.5">
          {members.map((member) => (
            <li
              key={member.userId}
              className="flex items-center gap-2 border-2 border-line bg-paper-2 px-2 py-1.5"
            >
              <span className="relative">
                <Avatar name={member.displayName} color={member.color} size={26} />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 border border-ink-950 ${
                    online.has(member.userId) ? "bg-moss" : "bg-ink-500"
                  }`}
                  title={online.has(member.userId) ? "online" : "away"}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] leading-tight text-ink">
                  {member.displayName}
                  {member.userId === you.userId && (
                    <span className="ml-1 text-[12px] text-accent">(you)</span>
                  )}
                </p>
                <p className="truncate text-[12px] text-[#8f7c5f]">@{member.username}</p>
              </div>
              {member.role === "GM" && <PixelBadge tone="torch">GM</PixelBadge>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="display text-[9px] uppercase tracking-widest text-[#7a6547]">
          On the board · {tokens.length}
        </h3>
        <ul className="mt-2 space-y-1">
          {tokens.map((token) => (
            <li
              key={token.id}
              className={`flex items-center gap-2 border-l-2 px-2 py-1 ${
                activeId === token.id ? "border-accent bg-sun/10" : "border-line"
              }`}
            >
              <span
                className="grid h-4 w-4 shrink-0 place-items-center overflow-hidden border border-ink-950"
                style={{ background: token.color }}
              >
                {token.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={token.imageUrl} alt="" className="pixelated h-full w-full object-cover" />
                ) : null}
              </span>
              <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{token.name}</span>
              {token.ownerId === you.userId ? (
                <PixelBadge tone="moss">yours</PixelBadge>
              ) : (
                <span className="display text-[8px] uppercase tracking-widest text-[#9c8869]">
                  {token.kind}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {myToken?.characterId && (
        <Link
          href={`/characters/${myToken.characterId}`}
          className="pixel-btn pixel-btn--ghost pixel-btn--sm w-full"
        >
          Open sheet · {myToken.name}
        </Link>
      )}

      <div className="border-t-2 border-line pt-2">
        <div className="flex items-center justify-between text-[14px] text-[#7a6547]">
          <span>Connection</span>
          <span className="text-grass-deep">server-authoritative</span>
        </div>
      </div>
    </div>
  );
}

export function CharacterStrip({
  name,
  className,
  hp,
  maxHp,
  portrait,
  color,
}: {
  name: string;
  className: string;
  hp: number;
  maxHp: number;
  portrait?: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {portrait ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={portrait}
          alt=""
          className="pixelated h-10 w-10 border-2 border-ink-950 object-cover"
        />
      ) : (
        <Avatar name={name} color={color} size={40} />
      )}
      <div className="min-w-0 flex-1">
        <p className="display truncate text-[10px] text-ink">{name}</p>
        <p className="truncate text-[13px] text-[#8f7c5f]">{className}</p>
        <div className="mt-1 flex items-center gap-2">
          <HpBar hp={hp} maxHp={maxHp} />
          <span className="display text-[8px] text-[#7a6547]">
            {hp}/{maxHp}
          </span>
        </div>
      </div>
    </div>
  );
}

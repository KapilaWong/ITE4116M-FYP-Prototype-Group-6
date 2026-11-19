"use client";

import { PixelBadge, PixelButton } from "@/components/ui/pixel";
import type { TurnDTO } from "@/lib/realtime-types";

export function TurnTracker({
  turn,
  isGm,
  onAdvance,
}: {
  turn: TurnDTO;
  isGm: boolean;
  onAdvance: (delta: number) => void;
}) {
  const active = turn.active && turn.order.length > 0 ? turn.order[turn.current] : null;

  return (
    <section className="border-t-2 border-line">
      <header className="flex items-center justify-between px-3 py-2">
        <h3 className="display text-[9px] uppercase tracking-widest text-[#7a6547]">Initiative</h3>
        <PixelBadge tone={turn.active ? "moss" : "dim"}>
          {turn.active ? `round ${turn.round}` : "idle"}
        </PixelBadge>
      </header>

      {turn.order.length === 0 ? (
        <p className="px-3 pb-3 text-[15px] text-[#8f7c5f]">
          No combatants yet. The GM can roll initiative from the table controls.
        </p>
      ) : (
        <>
          <ol className="space-y-1 px-3 pb-2">
            {turn.order.map((entry, index) => {
              const current = index === turn.current && turn.active;
              return (
                <li
                  key={`${entry.tokenId}-${index}`}
                  className={`flex items-center gap-2 border-l-2 px-2 py-1 ${
                    current ? "border-accent bg-sun/10" : "border-line"
                  }`}
                >
                  <span className={`display w-5 text-[8px] ${current ? "text-accent" : "text-[#9c8869]"}`}>
                    {entry.initiative}
                  </span>
                  <span
                    className={`flex-1 truncate text-[15px] ${current ? "text-ink" : "text-[#5f4e38]"}`}
                  >
                    {entry.name}
                  </span>
                  {current && <span className="display text-[8px] uppercase text-accent">turn</span>}
                </li>
              );
            })}
          </ol>

          {isGm && (
            <div className="flex gap-2 border-t-2 border-line p-2">
              <PixelButton size="sm" variant="ghost" className="flex-1" onClick={() => onAdvance(-1)}>
                ← prev
              </PixelButton>
              <PixelButton size="sm" className="flex-1" onClick={() => onAdvance(1)}>
                next →
              </PixelButton>
            </div>
          )}
        </>
      )}

      {active && (
        <p className="border-t-2 border-line px-3 py-2 text-[14px] text-[#7a6547]">
          Active: <span className="text-accent">{active.name}</span>
        </p>
      )}
    </section>
  );
}

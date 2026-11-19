"use client";

import { PixelBadge, PixelButton, PixelTextarea } from "@/components/ui/pixel";

const ROADMAP = [
  ["Rules Oracle", "Answer rule questions from an approved reference pack, with citations."],
  ["Scene Weaver", "Generate NPC dialogue, hooks and room descriptions from campaign context."],
  ["Session Scribe", "Summarise a night from chat, rolls and the event log — GM approves before saving."],
];

export function OraclePanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-paper/60 p-4">
      <div className="pixel-panel w-full max-w-lg">
        <header className="flex items-start justify-between border-b-2 border-line px-4 py-3">
          <div>
            <p className="display text-[9px] uppercase tracking-widest text-accent-dim">Reserved</p>
            <h2 className="display mt-1 text-[14px] text-ink">The Oracle</h2>
          </div>
          <PixelBadge tone="dim">not implemented</PixelBadge>
        </header>

        <div className="space-y-4 p-4">
          <p className="border-l-2 border-accent-dim bg-sun/5 px-3 py-2 text-[16px] leading-snug text-[#4a3928]">
            This milestone ships the table, not the intelligence. The Oracle is wired behind a provider
            interface and disabled by configuration.
          </p>

          <ul className="space-y-2">
            {ROADMAP.map(([title, body]) => (
              <li key={title} className="border-2 border-line bg-paper-2 p-2">
                <p className="display text-[9px] uppercase tracking-widest text-[#7a6547]">{title}</p>
                <p className="mt-1 text-[15px] text-[#5f4e38]">{body}</p>
              </li>
            ))}
          </ul>

          <PixelTextarea
            label="Ask the oracle (disabled)"
            rows={2}
            placeholder="What does the Hollow Warden do on its turn?"
            disabled
          />

          <div className="flex items-center justify-between border-t-2 border-line pt-3">
            <span className="text-[14px] text-[#8f7c5f]">AI_PROVIDER=disabled</span>
            <PixelButton size="sm" variant="ghost" onClick={onClose}>
              Back to the table
            </PixelButton>
          </div>
        </div>
      </div>
    </div>
  );
}

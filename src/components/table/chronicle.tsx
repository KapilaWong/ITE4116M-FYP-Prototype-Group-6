"use client";

import { useEffect, useRef, useState } from "react";
import type { MessageDTO } from "@/lib/realtime-types";
import { PixelButton } from "@/components/ui/pixel";

function clock(iso: string) {
  return iso.slice(11, 16);
}

export function Chronicle({
  messages,
  onSend,
}: {
  messages: MessageDTO[];
  onSend: (body: string) => void;
}) {
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    onSend(body);
    setText("");
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between border-b-2 border-line bg-paper-2/70 px-3 py-2">
        <h2 className="display text-[10px] uppercase tracking-widest text-ink">Chronicle</h2>
        <span className="display text-[8px] uppercase tracking-widest text-[#8f7c5f]">live</span>
      </header>

      <div ref={scroller} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {messages.length === 0 && (
          <p className="text-[16px] text-[#8f7c5f]">The chronicle is blank. Say something.</p>
        )}
        {messages.map((message) => {
          const roll = message.kind === "ROLL";
          const system = message.kind === "SYSTEM";
          return (
            <article
              key={message.id}
              className={
                system
                  ? "border-l-2 border-line-strong pl-2 text-[15px] italic text-[#7a6547]"
                  : roll
                    ? "border-2 border-accent-dim bg-sun/5 px-2 py-1.5"
                    : "border-l-2 border-line pl-2"
              }
            >
              {!system && (
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`display text-[7px] uppercase tracking-wider ${roll ? "text-accent" : "text-[#4e3d2a]"}`}>
                    {message.authorName}
                    {roll && " · rolls"}
                  </span>
                  <span className="text-[13px] text-[#9c8869]">{clock(message.createdAt)}</span>
                </div>
              )}
              <p className={`mt-0.5 break-words ${roll ? "font-mono text-[15px] text-accent" : "text-[16px] text-ink"}`}>
                {message.body}
              </p>
            </article>
          );
        })}
      </div>

      <form onSubmit={submit} className="border-t-2 border-line/70 p-2">
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Speak to the table…"
            maxLength={400}
            className="pixel-input flex-1 py-1.5 text-[16px]"
            aria-label="Chat message"
          />
          <PixelButton type="submit" size="sm" disabled={!text.trim()}>
            Send
          </PixelButton>
        </div>
      </form>
    </section>
  );
}

"use client";

import { useState } from "react";
import { PixelButton, PixelPanel, PixelTextarea } from "@/components/ui/pixel";

export function FeedbackForm() {
  const [rating, setRating] = useState(4);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, message }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not send feedback");
        return;
      }
      setDone(true);
      setMessage("");
    } catch {
      setError("The pigeon got lost. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PixelPanel tone="torch" className="p-4" title="Feedback form" eyebrow="UAT">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <span className="pixel-label">How did the table feel?</span>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className={`display h-10 w-10 border-2 text-[10px] ${
                  value <= rating
                    ? "border-accent bg-sun text-ink-950"
                    : "border-line bg-paper text-[#8f7c5f]"
                }`}
                aria-label={`${value} of 5`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>

        <PixelTextarea
          label="What should improve first?"
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1000}
          required
          placeholder="The dice tray is great, but I could not find how to leave…"
        />

        {error && <p className="text-[15px] text-[#b42318]">{error}</p>}
        {done && <p className="text-[15px] text-grass-deep">Recorded. Thank you — it goes straight to the ledger.</p>}

        <PixelButton type="submit" disabled={busy || message.trim().length < 3}>
          {busy ? "Sending…" : "Send feedback"}
        </PixelButton>
      </form>
    </PixelPanel>
  );
}

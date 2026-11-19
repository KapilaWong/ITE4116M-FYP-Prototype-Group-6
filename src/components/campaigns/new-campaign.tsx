"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelInput, PixelPanel, PixelTextarea } from "@/components/ui/pixel";

export function NewCampaign() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: String(data.get("title") ?? ""),
          description: String(data.get("description") ?? ""),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not open the ledger");
        return;
      }
      router.push(`/campaigns/${payload.id}`);
      router.refresh();
    } catch {
      setError("The ledger is locked. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return <PixelButton onClick={() => setOpen(true)}>New campaign</PixelButton>;
  }

  return (
    <PixelPanel tone="torch" className="w-full max-w-md p-4" title="Open a ledger" eyebrow="Campaign">
      <form onSubmit={onSubmit} className="space-y-2">
        <PixelInput label="Title" name="title" required autoFocus maxLength={80} />
        <PixelTextarea label="Premise" name="description" rows={3} maxLength={1000} />
        {error && <p className="text-[15px] text-[#b42318]">{error}</p>}
        <div className="flex gap-2">
          <PixelButton type="submit" className="flex-1" disabled={busy}>
            {busy ? "Writing…" : "Open ledger"}
          </PixelButton>
          <PixelButton type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </PixelButton>
        </div>
      </form>
    </PixelPanel>
  );
}

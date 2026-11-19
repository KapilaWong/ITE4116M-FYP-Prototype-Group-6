"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelInput, PixelPanel, PixelTextarea } from "@/components/ui/pixel";

type Mode = "npc" | "quest" | "session";

export function LedgerTools({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);

    const body =
      mode === "npc"
        ? {
            type: "npc",
            name: String(data.get("name") ?? ""),
            role: String(data.get("role") ?? ""),
            description: String(data.get("description") ?? ""),
          }
        : mode === "quest"
          ? {
              type: "quest",
              title: String(data.get("title") ?? ""),
              description: String(data.get("description") ?? ""),
            }
          : {
              type: "session",
              title: String(data.get("title") ?? ""),
              summary: String(data.get("summary") ?? ""),
            };

    try {
      const response = await fetch(`/api/campaigns/${campaignId}/entries`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not write that entry");
        return;
      }
      setMode(null);
      router.refresh();
    } catch {
      setError("The ink did not take. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!mode) {
    return (
      <div className="flex flex-wrap gap-2">
        <PixelButton size="sm" variant="ghost" onClick={() => setMode("npc")}>
          + NPC
        </PixelButton>
        <PixelButton size="sm" variant="ghost" onClick={() => setMode("quest")}>
          + Quest
        </PixelButton>
        <PixelButton size="sm" variant="ghost" onClick={() => setMode("session")}>
          + Session record
        </PixelButton>
      </div>
    );
  }

  return (
    <PixelPanel tone="torch" className="max-w-xl p-4" title={`Add ${mode}`} eyebrow="Ledger">
      <form onSubmit={onSubmit} className="space-y-2">
        {mode === "npc" && (
          <>
            <PixelInput label="Name" name="name" required autoFocus maxLength={60} />
            <PixelInput label="Role" name="role" placeholder="Quest giver" maxLength={60} />
            <PixelTextarea label="Description" name="description" rows={3} maxLength={2000} />
          </>
        )}
        {mode === "quest" && (
          <>
            <PixelInput label="Title" name="title" required autoFocus maxLength={80} />
            <PixelTextarea label="Description" name="description" rows={2} maxLength={2000} />
          </>
        )}
        {mode === "session" && (
          <>
            <PixelInput label="Title" name="title" required autoFocus maxLength={80} />
            <PixelTextarea label="Summary" name="summary" rows={4} maxLength={4000} />
          </>
        )}
        {error && <p className="text-[15px] text-[#b42318]">{error}</p>}
        <div className="flex gap-2">
          <PixelButton type="submit" className="flex-1" disabled={busy}>
            {busy ? "Writing…" : "Write entry"}
          </PixelButton>
          <PixelButton type="button" variant="ghost" onClick={() => setMode(null)}>
            Cancel
          </PixelButton>
        </div>
      </form>
    </PixelPanel>
  );
}

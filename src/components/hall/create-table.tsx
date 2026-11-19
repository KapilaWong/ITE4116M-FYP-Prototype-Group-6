"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelInput, PixelPanel, PixelSelect, PixelTextarea } from "@/components/ui/pixel";
import { TEMPLATES } from "@/lib/templates";

export function CreateTablePanel() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    const body = {
      title: String(data.get("title") ?? ""),
      description: String(data.get("description") ?? ""),
      template: String(data.get("template") ?? "emberfall"),
      privacy: String(data.get("privacy") ?? "PUBLIC"),
      maxPlayers: Number(data.get("maxPlayers") ?? 5),
      scheduledAt: data.get("scheduledAt") ? String(data.get("scheduledAt")) : undefined,
    };

    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not open the table");
        return;
      }
      router.push(`/room/${payload.code}`);
      router.refresh();
    } catch {
      setError("The table could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <PixelPanel tone="torch" className="p-4" eyebrow="Game master" title="Open a table">
        <p className="text-[16px] leading-snug text-[#5f4e38]">
          Start from a prepared template — map, tokens and pregens included.
        </p>
        <PixelButton className="mt-3 w-full" onClick={() => setOpen(true)}>
          New table
        </PixelButton>
      </PixelPanel>
    );
  }

  return (
    <PixelPanel tone="torch" className="p-4" eyebrow="Game master" title="Open a table">
      <form onSubmit={onSubmit} className="space-y-3">
        <PixelInput label="Table name" name="title" placeholder="The Emberfall Vault" required autoFocus />
        <PixelTextarea
          label="Blurb"
          name="description"
          rows={2}
          placeholder="A lantern-lit dungeon crawl for 2–4 adventurers."
        />
        <PixelSelect label="Template" name="template" defaultValue="emberfall">
          {Object.values(TEMPLATES).map((template) => (
            <option key={template.id} value={template.id}>
              {template.label} · {template.gameType}
            </option>
          ))}
        </PixelSelect>
        <div className="grid grid-cols-2 gap-2">
          <PixelSelect label="Privacy" name="privacy" defaultValue="PUBLIC">
            <option value="PUBLIC">Public</option>
            <option value="PRIVATE">Private</option>
          </PixelSelect>
          <PixelInput label="Max players" name="maxPlayers" type="number" min={2} max={8} defaultValue={4} />
        </div>
        <PixelInput label="Schedule (optional)" name="scheduledAt" type="datetime-local" />

        {error && (
          <p className="border-l-2 border-blood bg-blood/10 px-3 py-2 text-[15px] text-[#b42318]">
            {error}
          </p>
        )}

        <div className="flex gap-2">
          <PixelButton type="submit" disabled={busy} className="flex-1">
            {busy ? "Preparing…" : "Open table"}
          </PixelButton>
          <PixelButton type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </PixelButton>
        </div>
      </form>
    </PixelPanel>
  );
}

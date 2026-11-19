"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelInput, PixelPanel } from "@/components/ui/pixel";

export function JoinByCode() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/rooms/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not join");
        return;
      }
      router.push(`/room/${payload.code}`);
      router.refresh();
    } catch {
      setError("Could not reach the table.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PixelPanel className="p-4" eyebrow="Have a code?" title="Join a table">
      <form onSubmit={onSubmit} className="space-y-3">
        <PixelInput
          label="Room code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="EMBVLT"
          maxLength={8}
          className="display text-center text-[16px] tracking-[0.3em]"
          required
        />
        {error && <p className="text-[15px] text-[#b42318]">{error}</p>}
        <PixelButton type="submit" variant="ghost" className="w-full" disabled={busy}>
          {busy ? "Knocking…" : "Knock on the door"}
        </PixelButton>
      </form>
    </PixelPanel>
  );
}

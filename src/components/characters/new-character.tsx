"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PixelButton, PixelInput, PixelPanel, PixelSelect } from "@/components/ui/pixel";

const blank = {
  attributes: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
  skills: ["Athletics", "Insight"],
  inventory: ["Lantern", "Rations (3)"],
  notes: "",
};

export function NewCharacter() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData(event.currentTarget);

    const body = {
      name: String(data.get("name") ?? ""),
      ancestry: String(data.get("ancestry") ?? "Human"),
      className: String(data.get("className") ?? "Adventurer"),
      level: Number(data.get("level") ?? 1),
      hp: Number(data.get("hp") ?? 10),
      maxHp: Number(data.get("maxHp") ?? 10),
      ac: Number(data.get("ac") ?? 10),
      portrait: "",
      data: blank,
    };

    try {
      const response = await fetch("/api/characters", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not create the character");
        return;
      }
      router.push(`/characters/${payload.id}`);
      router.refresh();
    } catch {
      setError("The forge is cold. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return <PixelButton onClick={() => setOpen(true)}>New character</PixelButton>;
  }

  return (
    <PixelPanel tone="torch" className="w-full max-w-md p-4" title="Forge a character" eyebrow="New sheet">
      <form onSubmit={onSubmit} className="space-y-2">
        <PixelInput label="Name" name="name" required autoFocus maxLength={40} />
        <div className="grid grid-cols-2 gap-2">
          <PixelSelect label="Ancestry" name="ancestry" defaultValue="Human">
            {["Human", "Elf", "Dwarf", "Halfling", "Orc", "Tiefling"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </PixelSelect>
          <PixelInput label="Class" name="className" defaultValue="Adventurer" maxLength={30} />
        </div>
        <div className="grid grid-cols-4 gap-2">
          <PixelInput label="Level" name="level" type="number" min={1} max={20} defaultValue={1} />
          <PixelInput label="HP" name="hp" type="number" min={1} defaultValue={10} />
          <PixelInput label="Max HP" name="maxHp" type="number" min={1} defaultValue={10} />
          <PixelInput label="AC" name="ac" type="number" min={1} defaultValue={10} />
        </div>
        {error && <p className="text-[15px] text-[#b42318]">{error}</p>}
        <div className="flex gap-2">
          <PixelButton type="submit" className="flex-1" disabled={busy}>
            {busy ? "Forging…" : "Forge"}
          </PixelButton>
          <PixelButton type="button" variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </PixelButton>
        </div>
      </form>
    </PixelPanel>
  );
}

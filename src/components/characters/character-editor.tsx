"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HpBar, PixelButton, PixelInput, PixelPanel, PixelTextarea } from "@/components/ui/pixel";

export type CharacterSheet = {
  id: string;
  name: string;
  ancestry: string;
  className: string;
  level: number;
  hp: number;
  maxHp: number;
  ac: number;
  portrait: string;
  data: {
    attributes: Record<string, number>;
    skills: string[];
    inventory: string[];
    notes: string;
  };
};

const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];

function modifier(score: number) {
  const mod = Math.floor((score - 10) / 2);
  return `${mod >= 0 ? "+" : ""}${mod}`;
}

export function CharacterEditor({ sheet }: { sheet: CharacterSheet }) {
  const router = useRouter();
  const [form, setForm] = useState(sheet);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof CharacterSheet>(key: K, value: CharacterSheet[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  const setData = <K extends keyof CharacterSheet["data"]>(key: K, value: CharacterSheet["data"][K]) =>
    setForm((prev) => ({ ...prev, data: { ...prev.data, [key]: value } }));

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch(`/api/characters/${sheet.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          ancestry: form.ancestry,
          className: form.className,
          level: form.level,
          hp: form.hp,
          maxHp: form.maxHp,
          ac: form.ac,
          data: form.data,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error ?? "Could not save the sheet");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("The ink smudged. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(`Retire ${sheet.name}? This cannot be undone.`)) return;
    setBusy(true);
    const response = await fetch(`/api/characters/${sheet.id}`, { method: "DELETE" });
    if (response.ok) {
      router.push("/characters");
      router.refresh();
    } else {
      setBusy(false);
      setError("Could not retire this character.");
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <PixelPanel tone="torch" className="p-4">
          <div className="flex gap-4">
            <div className="h-24 w-24 shrink-0 border-2 border-ink-950 bg-paper-2">
              {form.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.portrait} alt="" className="pixelated h-full w-full object-cover" />
              ) : (
                <span className="display grid h-full place-items-center text-[30px] text-accent">
                  {form.name.slice(0, 1)}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <PixelInput
                label="Name"
                value={form.name}
                maxLength={40}
                onChange={(event) => set("name", event.target.value)}
                className="display text-[14px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <PixelInput
                  label="Ancestry"
                  value={form.ancestry}
                  onChange={(event) => set("ancestry", event.target.value)}
                />
                <PixelInput
                  label="Class"
                  value={form.className}
                  onChange={(event) => set("className", event.target.value)}
                />
              </div>
            </div>
          </div>
        </PixelPanel>

        <PixelPanel className="p-4" title="Ability scores" eyebrow="Sheet">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {ABILITIES.map((ability) => (
              <div key={ability} className="border-2 border-line bg-paper-2 p-2 text-center">
                <p className="display text-[9px] uppercase tracking-widest text-[#7a6547]">{ability}</p>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={form.data.attributes[ability] ?? 10}
                  onChange={(event) =>
                    setData("attributes", {
                      ...form.data.attributes,
                      [ability]: Number(event.target.value),
                    })
                  }
                  className="mt-1 w-full bg-transparent text-center text-[20px] text-ink outline-none"
                />
                <p className="display text-[9px] text-accent">
                  {modifier(form.data.attributes[ability] ?? 10)}
                </p>
              </div>
            ))}
          </div>
        </PixelPanel>

        <div className="grid gap-4 sm:grid-cols-2">
          <PixelPanel className="p-4" title="Skills" eyebrow="Proficiencies">
            <PixelTextarea
              rows={5}
              value={form.data.skills.join("\n")}
              onChange={(event) =>
                setData(
                  "skills",
                  event.target.value.split("\n").map((item) => item.trim()).filter(Boolean),
                )
              }
              placeholder="One per line"
            />
          </PixelPanel>
          <PixelPanel className="p-4" title="Inventory" eyebrow="Pack">
            <PixelTextarea
              rows={5}
              value={form.data.inventory.join("\n")}
              onChange={(event) =>
                setData(
                  "inventory",
                  event.target.value.split("\n").map((item) => item.trim()).filter(Boolean),
                )
              }
              placeholder="One item per line"
            />
          </PixelPanel>
        </div>

        <PixelPanel className="p-4" title="Notes" eyebrow="Ledger">
          <PixelTextarea
            rows={4}
            value={form.data.notes}
            onChange={(event) => setData("notes", event.target.value)}
            placeholder="Oaths, debts, and things the party should not forget."
          />
        </PixelPanel>
      </div>

      <aside className="space-y-4">
        <PixelPanel className="p-4" title="Vitals" eyebrow="Status">
          <div className="flex items-end justify-between">
            <div>
              <p className="display text-[9px] uppercase tracking-widest text-[#7a6547]">Hit points</p>
              <p className="display mt-1 text-[22px] text-ink">
                {form.hp}
                <span className="text-[11px] text-[#8f7c5f]">/{form.maxHp}</span>
              </p>
            </div>
            <p className="display text-[10px] text-accent">AC {form.ac}</p>
          </div>
          <div className="mt-2">
            <HpBar hp={form.hp} maxHp={form.maxHp} />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <PixelInput
              label="HP"
              type="number"
              value={form.hp}
              onChange={(event) => set("hp", Number(event.target.value))}
            />
            <PixelInput
              label="Max"
              type="number"
              value={form.maxHp}
              onChange={(event) => set("maxHp", Number(event.target.value))}
            />
            <PixelInput
              label="AC"
              type="number"
              value={form.ac}
              onChange={(event) => set("ac", Number(event.target.value))}
            />
          </div>
          <PixelInput
            label="Level"
            type="number"
            min={1}
            max={20}
            value={form.level}
            onChange={(event) => set("level", Number(event.target.value))}
            className="mt-2"
          />
        </PixelPanel>

        <PixelPanel className="p-4" eyebrow="Save" title="Commit changes">
          {error && <p className="mb-2 text-[15px] text-[#b42318]">{error}</p>}
          {saved && <p className="mb-2 text-[15px] text-grass-deep">Sheet saved to the ledger.</p>}
          <PixelButton className="w-full" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save sheet"}
          </PixelButton>
          <PixelButton className="mt-2 w-full" variant="danger" onClick={remove} disabled={busy}>
            Retire character
          </PixelButton>
        </PixelPanel>
      </aside>
    </div>
  );
}

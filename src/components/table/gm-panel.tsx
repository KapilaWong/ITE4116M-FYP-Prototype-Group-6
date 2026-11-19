"use client";

import { useState } from "react";
import { PixelBadge, PixelButton, PixelInput, PixelPanel, PixelSelect } from "@/components/ui/pixel";
import type { RoomStateDTO, TurnEntry } from "@/lib/realtime-types";

type Props = {
  state: RoomStateDTO;
  onAddToken: (name: string, kind: "PC" | "NPC" | "PROP", color: string) => void;
  onSetOrder: (order: TurnEntry[]) => void;
  onStatus: (status: string) => void;
  onAssign: (tokenId: string, ownerId: string | null) => void;
  onClose: () => void;
};

export function GmPanel({ state, onAddToken, onSetOrder, onStatus, onAssign, onClose }: Props) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"PC" | "NPC" | "PROP">("NPC");
  const [color, setColor] = useState("#ff7a45");
  const [busy, setBusy] = useState(false);
  const [grid, setGrid] = useState({
    cols: state.board?.cols ?? 16,
    rows: state.board?.rows ?? 12,
    gridSize: state.board?.gridSize ?? 56,
  });

  async function rollInitiative() {
    setBusy(true);
    try {
      const response = await fetch(`/api/rooms/${state.room.id}/initiative`, { method: "POST" });
      const payload = await response.json();
      if (response.ok) onSetOrder(payload.order as TurnEntry[]);
    } finally {
      setBusy(false);
    }
  }

  async function uploadMap(file: File) {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`/api/rooms/${state.room.id}/map`, { method: "POST", body: form });
      if (response.ok) window.location.reload();
    } finally {
      setBusy(false);
    }
  }

  async function saveGrid() {
    setBusy(true);
    try {
      const response = await fetch(`/api/rooms/${state.room.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ board: grid }),
      });
      if (response.ok) window.location.reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-paper/60">
      <div className="flex h-full w-full max-w-md flex-col border-l-2 border-line-strong bg-paper">
        <header className="flex items-center justify-between border-b-2 border-line px-4 py-3">
          <div>
            <p className="display text-[9px] uppercase tracking-widest text-accent-dim">Game master</p>
            <h2 className="display mt-1 text-[12px] text-ink">Table controls</h2>
          </div>
          <PixelButton size="sm" variant="ghost" onClick={onClose}>
            Close
          </PixelButton>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <PixelPanel className="p-3" title="Table status" eyebrow="Session">
            <div className="flex flex-wrap gap-2">
              {["SCHEDULED", "LIVE", "ENDED"].map((status) => (
                <PixelButton
                  key={status}
                  size="sm"
                  variant={state.room.status === status ? "primary" : "ghost"}
                  onClick={() => onStatus(status)}
                >
                  {status}
                </PixelButton>
              ))}
            </div>
            <p className="mt-2 text-[14px] text-[#8f7c5f]">
              Code <span className="text-accent">{state.room.code}</span> · {state.members.length} seated
            </p>
          </PixelPanel>

          <PixelPanel className="p-3" title="Place a token" eyebrow="Board">
            <div className="space-y-2">
              <PixelInput
                label="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Lantern Wisp"
                maxLength={40}
              />
              <div className="grid grid-cols-2 gap-2">
                <PixelSelect
                  label="Kind"
                  value={kind}
                  onChange={(event) => setKind(event.target.value as "PC" | "NPC" | "PROP")}
                >
                  <option value="PC">PC</option>
                  <option value="NPC">NPC</option>
                  <option value="PROP">Prop</option>
                </PixelSelect>
                <label className="block">
                  <span className="pixel-label">Colour</span>
                  <input
                    type="color"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                    className="h-[38px] w-full cursor-pointer border-2 border-line-strong bg-paper p-1"
                  />
                </label>
              </div>
              <PixelButton
                size="sm"
                className="w-full"
                disabled={!name.trim()}
                onClick={() => {
                  onAddToken(name.trim(), kind, color);
                  setName("");
                }}
              >
                Place at centre
              </PixelButton>
            </div>
          </PixelPanel>

          <PixelPanel className="p-3" title="Turn order" eyebrow="Combat">
            <p className="text-[15px] text-[#5f4e38]">
              Rolls a d20 per token and sorts highest first. The GM advances turns on the tracker.
            </p>
            <PixelButton size="sm" className="mt-2 w-full" disabled={busy} onClick={rollInitiative}>
              {busy ? "Rolling…" : "Roll initiative (d20)"}
            </PixelButton>
          </PixelPanel>

          <PixelPanel className="p-3" title="Assign tokens" eyebrow="Seats">
            <div className="space-y-2">
              {state.tokens.map((token) => (
                <div key={token.id} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 border border-ink-950" style={{ background: token.color }} />
                  <span className="min-w-0 flex-1 truncate text-[15px]">{token.name}</span>
                  <select
                    className="pixel-input w-32 py-1 text-[14px]"
                    value={token.ownerId ?? ""}
                    onChange={(event) => onAssign(token.id, event.target.value || null)}
                  >
                    <option value="">Unassigned</option>
                    {state.members.map((member) => (
                      <option key={member.userId} value={member.userId}>
                        {member.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[14px] text-[#8f7c5f]">
              Assigned players may move that token and edit its linked character sheet.
            </p>
          </PixelPanel>

          <PixelPanel className="p-3" title="Map & grid" eyebrow="Board">
            <div className="grid grid-cols-3 gap-2">
              <PixelInput
                label="Cols"
                type="number"
                min={6}
                max={40}
                value={grid.cols}
                onChange={(event) => setGrid({ ...grid, cols: Number(event.target.value) })}
              />
              <PixelInput
                label="Rows"
                type="number"
                min={6}
                max={30}
                value={grid.rows}
                onChange={(event) => setGrid({ ...grid, rows: Number(event.target.value) })}
              />
              <PixelInput
                label="Cell px"
                type="number"
                min={32}
                max={96}
                value={grid.gridSize}
                onChange={(event) => setGrid({ ...grid, gridSize: Number(event.target.value) })}
              />
            </div>
            <div className="mt-2 flex gap-2">
              <PixelButton size="sm" variant="ghost" className="flex-1" onClick={saveGrid} disabled={busy}>
                Save grid
              </PixelButton>
              <label className="pixel-btn pixel-btn--ghost pixel-btn--sm flex-1 cursor-pointer">
                Upload map
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadMap(file);
                  }}
                />
              </label>
            </div>
            <p className="mt-2 text-[13px] text-[#8f7c5f]">PNG/JPG/WebP up to 5 MB. Saving reloads the board.</p>
          </PixelPanel>

          <div className="flex items-center justify-between border-t-2 border-line pt-3">
            <PixelBadge tone="dim">AI reserved</PixelBadge>
            <span className="text-[14px] text-[#8f7c5f]">Provider: disabled</span>
          </div>
        </div>
      </div>
    </div>
  );
}

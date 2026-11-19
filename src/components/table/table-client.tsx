"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PixelBadge, PixelButton, PixelLinkButton } from "@/components/ui/pixel";
import { getSocket } from "@/lib/socket-client";
import type {
  MessageDTO,
  PresenceEntry,
  RoomStateDTO,
  TokenDTO,
  TurnEntry,
} from "@/lib/realtime-types";
import { BoardStage } from "./board-stage";
import { Chronicle } from "./chronicle";
import { PartyPanel } from "./party-panel";
import { TurnTracker } from "./turn-tracker";
import { GmPanel } from "./gm-panel";
import { OraclePanel } from "./oracle-panel";

type Toast = { kind: "info" | "error" | "success"; message: string };

export function TableClient({ initialState }: { initialState: RoomStateDTO }) {
  const router = useRouter();
  const roomId = initialState.room.id;
  const isGm = initialState.you.role === "GM";

  const [state, setState] = useState(initialState);
  const [presence, setPresence] = useState<PresenceEntry[]>([]);
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [gmOpen, setGmOpen] = useState(false);
  const [oracleOpen, setOracleOpen] = useState(false);
  const [formula, setFormula] = useState("d20");
  const [mode, setMode] = useState<"normal" | "advantage" | "disadvantage">("normal");
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const socket = getSocket();

    const join = () => socket.emit("room:join", { roomId });
    const onConnect = () => {
      setConnected(true);
      join();
    };
    const onDisconnect = () => setConnected(false);

    if (socket.connected) {
      setConnected(true);
      join();
    }

    const onState = (next: RoomStateDTO) => setState(next);
    const onPresence = (entries: PresenceEntry[]) => setPresence(entries);
    const onMoved = (token: { id: string; x: number; y: number }) =>
      setState((prev) => ({
        ...prev,
        tokens: prev.tokens.map((entry) =>
          entry.id === token.id ? { ...entry, x: token.x, y: token.y } : entry,
        ),
      }));
    const onAdded = (token: TokenDTO) =>
      setState((prev) => ({ ...prev, tokens: [...prev.tokens, token] }));
    const onRemoved = ({ tokenId }: { tokenId: string }) =>
      setState((prev) => ({ ...prev, tokens: prev.tokens.filter((t) => t.id !== tokenId) }));
    const onMessage = (message: MessageDTO) =>
      setState((prev) => ({ ...prev, messages: [...prev.messages, message].slice(-150) }));
    const onTurn = (turn: RoomStateDTO["turn"]) => setState((prev) => ({ ...prev, turn }));
    const onDeck = (deck: RoomStateDTO["decks"][number]) =>
      setState((prev) => ({ ...prev, decks: prev.decks.map((d) => (d.id === deck.id ? deck : d)) }));
    const onToast = (payload: Toast) => setToast(payload);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onState);
    socket.on("presence", onPresence);
    socket.on("token:moved", onMoved);
    socket.on("token:added", onAdded);
    socket.on("token:removed", onRemoved);
    socket.on("chat:message", onMessage);
    socket.on("turn:updated", onTurn);
    socket.on("deck:updated", onDeck);
    socket.on("toast", onToast);

    return () => {
      socket.emit("room:leave", { roomId });
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onState);
      socket.off("presence", onPresence);
      socket.off("token:moved", onMoved);
      socket.off("token:added", onAdded);
      socket.off("token:removed", onRemoved);
      socket.off("chat:message", onMessage);
      socket.off("turn:updated", onTurn);
      socket.off("deck:updated", onDeck);
      socket.off("toast", onToast);
    };
  }, [roomId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const board = state.board;
  const activeTurn = state.turn.active ? state.turn.order[state.turn.current] : null;

  function moveToken(tokenId: string, x: number, y: number) {
    setState((prev) => ({
      ...prev,
      tokens: prev.tokens.map((token) => (token.id === tokenId ? { ...token, x, y } : token)),
    }));
    getSocket().emit("token:move", { roomId, tokenId, x, y });
  }

  function sendChat(body: string) {
    getSocket().emit("chat:send", { roomId, body });
  }

  function roll(formulaValue: string, modeValue: typeof mode) {
    const value = formulaValue.trim();
    if (!value) return;
    getSocket().emit("dice:roll", { roomId, formula: value, mode: modeValue });
  }

  function addToken(name: string, kind: "PC" | "NPC" | "PROP", color: string) {
    const cols = board?.cols ?? 10;
    const rows = board?.rows ?? 10;
    getSocket().emit("token:add", {
      roomId,
      name,
      kind,
      color,
      x: Math.floor(cols / 2) - 1,
      y: Math.floor(rows / 2) - 1,
    });
  }

  function setOrder(order: TurnEntry[]) {
    getSocket().emit("turn:set", { roomId, order, active: order.length > 0 });
    setToast({ kind: "success", message: "Initiative rolled. Round 1 begins." });
  }

  function advance(delta: number) {
    getSocket().emit("turn:advance", { roomId, delta });
  }

  async function setStatus(status: string) {
    setState((prev) => ({ ...prev, room: { ...prev.room, status } }));
    const response = await fetch(`/api/rooms/${roomId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      setToast({ kind: "error", message: "Could not change the table status." });
    } else {
      setToast({ kind: "success", message: `Table marked ${status.toLowerCase()}.` });
      router.refresh();
    }
  }

  async function assign(tokenId: string, ownerId: string | null) {
    const response = await fetch(`/api/rooms/${roomId}/tokens/${tokenId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ownerId }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setToast({ kind: "error", message: payload.error ?? "Could not assign that token." });
      return;
    }
    setState((prev) => ({
      ...prev,
      tokens: prev.tokens.map((token) => (token.id === tokenId ? { ...token, ownerId } : token)),
    }));
    setToast({ kind: "success", message: ownerId ? "Seat assigned." : "Token released." });
  }

  async function leaveTable() {
    setLeaving(true);
    getSocket().emit("room:leave", { roomId });
    const response = await fetch(`/api/rooms/${roomId}/leave`, { method: "POST" });
    if (response.ok) {
      router.push("/hall");
      router.refresh();
    } else {
      const payload = await response.json().catch(() => ({}));
      setToast({ kind: "error", message: payload.error ?? "Could not leave." });
      setLeaving(false);
    }
  }

  const deck = state.decks[0];

  return (
    <div className="flex flex-col lg:h-screen lg:overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b-2 border-line bg-cream/95 px-3 py-2 backdrop-blur">
        <PixelLinkButton href="/hall" size="sm" variant="ghost">
          ← Hall
        </PixelLinkButton>

        <div className="min-w-0">
          <h1 className="display truncate text-[12px] text-ink">{state.room.title}</h1>
          <p className="text-[13px] text-[#8f7c5f]">
            {state.room.gameType === "TRPG" ? "TRPG" : "Board game"} ·{" "}
            {state.members.length}/{state.room.maxPlayers} seated
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(state.room.code);
            setToast({ kind: "success", message: `Room code ${state.room.code} copied.` });
          }}
          className="display border-2 border-line bg-paper px-2.5 py-1.5 text-[11px] tracking-[0.25em] text-accent hover:border-accent"
          title="Copy room code"
        >
          {state.room.code}
        </button>

        <PixelBadge tone={state.room.status === "LIVE" ? "moss" : state.room.status === "ENDED" ? "dim" : "torch"}>
          {state.room.status}
        </PixelBadge>

        <span className="flex items-center gap-1.5 text-[14px] text-[#7a6547]">
          <span className={`h-2 w-2 ${connected ? "bg-moss" : "bg-blood"}`} />
          {connected ? "synced" : "reconnecting"}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <PixelButton size="sm" variant="ghost" onClick={() => setOracleOpen(true)}>
            Oracle
          </PixelButton>
          {isGm && (
            <PixelButton size="sm" variant="ghost" onClick={() => setGmOpen(true)}>
              GM controls
            </PixelButton>
          )}
          <PixelButton size="sm" variant="danger" onClick={leaveTable} disabled={leaving}>
            {leaving ? "Leaving…" : "Leave"}
          </PixelButton>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 bg-[#eaf9cf]/40 p-2 lg:grid-cols-[258px_minmax(0,1fr)_300px]">
        <div className="order-2 flex h-64 min-h-0 flex-col lg:order-1 lg:h-auto">
          <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border-2 border-ink-950 bg-cream shadow-[0_4px_0_#3b2a17]">
            <Chronicle messages={state.messages} onSend={sendChat} />
          </div>
        </div>

        <div className="order-1 flex min-h-0 flex-col gap-2 lg:order-2">
          <div
            className="relative h-[52vh] min-h-[320px] flex-none overflow-hidden rounded-lg border-2 border-ink-950 shadow-[0_4px_0_#3b2a17] lg:h-auto lg:min-h-0 lg:flex-1"
            style={{
              backgroundColor: "#bfe4ff",
              backgroundImage: "url('/art/maps/sky-tile.svg')",
              backgroundSize: "128px 128px",
            }}
          >
            {board ? (
              <BoardStage
                board={board}
                tokens={state.tokens}
                activeTokenId={activeTurn?.tokenId ?? null}
                canMove={(token) => isGm || token.ownerId === initialState.you.userId}
                onMove={moveToken}
              />
            ) : (
              <div className="grid h-full place-items-center">
                <p className="display text-[10px] uppercase tracking-widest text-[#8f7c5f]">
                  This table has no board
                </p>
              </div>
            )}
          </div>

          <div className="rounded-lg border-2 border-ink-950 bg-cream p-2 shadow-[0_4px_0_#3b2a17]">
            <div className="flex flex-wrap items-center gap-2">
              {[
                ["d20", "d20"],
                ["d6", "d6"],
                ["2d6+3", "2d6+3"],
                ["4d6kl3", "4d6kl3"],
              ].map(([label, value]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => roll(value, mode)}
                  className="pixel-btn pixel-btn--ghost pixel-btn--sm"
                >
                  {label}
                </button>
              ))}

              <span className="mx-1 hidden h-6 w-px bg-line sm:block" />

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  roll(formula, mode);
                }}
                className="flex flex-1 flex-wrap items-center gap-2"
              >
                <input
                  value={formula}
                  onChange={(event) => setFormula(event.target.value)}
                  className="pixel-input min-w-[110px] flex-1 py-1.5 text-[15px]"
                  placeholder="2d6+3"
                  maxLength={60}
                  aria-label="Dice formula"
                />
                <select
                  value={mode}
                  onChange={(event) => setMode(event.target.value as typeof mode)}
                  className="pixel-input w-[118px] py-1.5 text-[14px]"
                  aria-label="Roll mode"
                >
                  <option value="normal">normal</option>
                  <option value="advantage">advantage</option>
                  <option value="disadvantage">disadvantage</option>
                </select>
                <PixelButton type="submit" size="sm">
                  Roll
                </PixelButton>
              </form>
            </div>
          </div>
        </div>

        <aside className="order-3 min-h-0">
          <div className="flex h-full min-h-0 flex-col overflow-y-auto rounded-lg border-2 border-ink-950 bg-cream shadow-[0_4px_0_#3b2a17]">
            <PartyPanel
              members={state.members}
              presence={presence}
              tokens={state.tokens}
              you={initialState.you}
              turn={state.turn}
            />
            <TurnTracker turn={state.turn} isGm={isGm} onAdvance={advance} />

            {deck && (
              <section className="border-t-2 border-line p-3">
                <div className="flex items-center justify-between">
                  <h3 className="display text-[11px] uppercase tracking-widest text-[#7a6547]">
                    {deck.name}
                  </h3>
                  <PixelBadge tone="dim">
                    {deck.cards.filter((card) => card.zone === "DECK").length} left
                  </PixelBadge>
                </div>
                <p className="mt-1 text-[14px] text-[#8f7c5f]">
                  Discard: {deck.cards.filter((card) => card.zone === "DISCARD").length}
                </p>
                <PixelButton
                  size="sm"
                  variant="ghost"
                  className="mt-2 w-full"
                  onClick={() => getSocket().emit("deck:draw", { roomId, deckId: deck.id })}
                >
                  Draw a card
                </PixelButton>
              </section>
            )}

            <div className="border-t-2 border-line p-3">
              <p className="text-[13px] leading-snug text-[#9c8869]">
                Drag your token to move. Scroll to zoom. Everything is validated and stored by the
                server.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {toast && (
        <div
          className={`fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 border-2 px-4 py-2 text-[15px] shadow-[3px_3px_0_#08060f] ${
            toast.kind === "error"
              ? "border-blood bg-[#fde8e6] text-[#b42318]"
              : toast.kind === "success"
                ? "border-moss bg-[#e6f6e9] text-grass-deep"
                : "border-accent bg-[#fff4d6] text-accent"
          }`}
          role="status"
        >
          {toast.message}
        </div>
      )}

      {gmOpen && isGm && (
        <GmPanel
          state={state}
          onAddToken={addToken}
          onSetOrder={setOrder}
          onStatus={setStatus}
          onAssign={assign}
          onClose={() => setGmOpen(false)}
        />
      )}

      {oracleOpen && <OraclePanel onClose={() => setOracleOpen(false)} />}
    </div>
  );
}

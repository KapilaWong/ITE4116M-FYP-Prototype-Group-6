"use client";

import dynamic from "next/dynamic";
import type { BoardDTO, TokenDTO } from "@/lib/realtime-types";

const BoardCanvas = dynamic(() => import("./board-canvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full w-full place-items-center bg-paper">
      <p className="display animate-pulse text-[10px] uppercase tracking-widest text-accent-dim">
        Unrolling the map…
      </p>
    </div>
  ),
});

export function BoardStage({
  board,
  tokens,
  activeTokenId,
  canMove,
  onMove,
}: {
  board: BoardDTO;
  tokens: TokenDTO[];
  activeTokenId?: string | null;
  canMove: (token: TokenDTO) => boolean;
  onMove: (tokenId: string, x: number, y: number) => void;
}) {
  return (
    <BoardCanvas
      board={board}
      tokens={tokens}
      activeTokenId={activeTokenId}
      canMove={canMove}
      onMove={onMove}
    />
  );
}

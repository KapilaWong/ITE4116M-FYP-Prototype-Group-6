"use client";

import { useEffect, useRef } from "react";
import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
} from "pixi.js";
import type { BoardDTO, TokenDTO } from "@/lib/realtime-types";

type Props = {
  board: BoardDTO;
  tokens: TokenDTO[];
  activeTokenId?: string | null;
  canMove: (token: TokenDTO) => boolean;
  onMove: (tokenId: string, x: number, y: number) => void;
  onSelect?: (tokenId: string | null) => void;
};

/** Loads through the Pixi asset loader, which handles SVG textures reliably. */
async function loadTexture(url: string): Promise<Texture> {
  const texture = await Assets.load(url);
  texture.source.scaleMode = "nearest";
  return texture;
}

export default function BoardCanvas({
  board,
  tokens,
  activeTokenId,
  canMove,
  onMove,
  onSelect,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const worldRef = useRef<Container | null>(null);
  const layerRef = useRef<Container | null>(null);
  const viewRef = useRef({ scale: 1, x: 0, y: 0 });
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const renderRef = useRef<(() => void) | null>(null);
  const texturesRef = useRef(new Map<string, Texture>());

  const dataRef = useRef({ tokens, activeTokenId, canMove, onMove, onSelect, board });
  dataRef.current = { tokens, activeTokenId, canMove, onMove, onSelect, board };

  // ---------------------------------------------------------------- setup
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let ready = false;
    let app: Application | null = null;
    let cleanupWheel: (() => void) | null = null;

    const destroyApp = () => {
      if (!app || !ready) return;
      try {
        app.destroy(true, { children: true });
      } catch {
        // Pixi can throw if the renderer was already torn down; nothing to recover.
      }
      app = null;
    };

    const renderTokens = () => {
      const layer = layerRef.current;
      const geometry = dataRef.current.board;
      if (!layer) return;

      layer.removeChildren().forEach((child) => child.destroy({ children: true }));

      const g = geometry.gridSize;
      for (const token of dataRef.current.tokens) {
        const container = new Container();
        container.label = token.id;
        container.x = token.x * g;
        container.y = token.y * g;
        container.eventMode = "static";
        container.cursor = dataRef.current.canMove(token) ? "grab" : "default";

        const size = g * token.size;
        const pad = Math.max(3, Math.round(g * 0.08));
        const inner = size - pad * 2;
        const active = dataRef.current.activeTokenId === token.id;

        const shadow = new Graphics();
        shadow.rect(pad + 3, pad + 4, inner, inner).fill({ color: 0x000000, alpha: 0.45 });
        container.addChild(shadow);

        const body = new Graphics();
        body
          .poly([
            pad + 5, pad,
            size - pad - 5, pad,
            size - pad, pad + 5,
            size - pad, size - pad - 5,
            size - pad - 5, size - pad,
            pad + 5, size - pad,
            pad, size - pad - 5,
            pad, pad + 5,
          ])
          .fill(token.color)
          .stroke({ width: 2, color: active ? 0xffc857 : 0x08060f });
        container.addChild(body);

        if (active) {
          const ring = new Graphics();
          ring
            .rect(pad - 4, pad - 4, inner + 8, inner + 8)
            .stroke({ width: 2, color: 0xffc857, alpha: 0.5 });
          container.addChild(ring);
        }

        if (token.imageUrl) {
          const texture = texturesRef.current.get(token.imageUrl);
          if (texture) {
            texture.source.scaleMode = "nearest";
            const sprite = new Sprite(texture);
            sprite.width = inner - 6;
            sprite.height = inner - 6;
            sprite.position.set(pad + 3, pad + 3);
            container.addChild(sprite);
          }
        }

        if (!token.imageUrl || !texturesRef.current.has(token.imageUrl)) {
          const initial = new Text({
            text: token.name.slice(0, 1).toUpperCase(),
            style: {
              fontFamily: "monospace",
              fontSize: Math.round(size * 0.4),
              fontWeight: "700",
              fill: 0x120d24,
            },
          });
          initial.anchor.set(0.5);
          initial.position.set(size / 2, size / 2 - 1);
          container.addChild(initial);
        }

        const label = new Text({
          text: token.name,
          style: {
            fontFamily: "monospace",
            fontSize: 10,
            fill: 0xf3e3c3,
            stroke: { color: 0x08060f, width: 3 },
          },
        });
        label.anchor.set(0.5, 0);
        label.position.set(size / 2, size - pad + 1);
        container.addChild(label);

        container.on("pointerdown", (event) => {
          event.stopPropagation();
          dataRef.current.onSelect?.(token.id);
          if (!dataRef.current.canMove(token)) return;
          const parent = container.parent;
          if (!parent) return;
          const point = parent.toLocal(event.global);
          dragRef.current = {
            id: token.id,
            dx: point.x - container.x,
            dy: point.y - container.y,
          };
          container.cursor = "grabbing";
        });

        layer.addChild(container);
      }
    };

    renderRef.current = renderTokens;

    const boot = async () => {
      app = new Application();
      await app.init({
        resizeTo: host,
        backgroundAlpha: 0,
        antialias: false,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
      });

      if (disposed) {
        destroyApp();
        return;
      }
      ready = true;

      appRef.current = app;
      host.innerHTML = "";
      host.appendChild(app.canvas as HTMLCanvasElement);

      const canvas = app.canvas as HTMLCanvasElement;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.imageRendering = "pixelated";

      const world = new Container();
      app.stage.addChild(world);
      worldRef.current = world;

      const layer = new Container();
      world.addChild(layer);
      layerRef.current = layer;

      app.stage.eventMode = "static";
      app.stage.hitArea = new Rectangle(0, 0, app.screen.width, app.screen.height);

      const geometry = dataRef.current.board;
      const width = geometry.cols * geometry.gridSize;
      const height = geometry.rows * geometry.gridSize;

      const frame = new Graphics();
      frame
        .rect(-6, -6, width + 12, height + 12)
        .fill(0x2f2117)
        .stroke({ width: 3, color: 0x3b2a17 });
      world.addChildAt(frame, 0);

      const floor = new Graphics();
      floor.rect(0, 0, width, height).fill(0x7ac74f);
      world.addChildAt(floor, 1);

      const fit = () => {
        const scale = Math.min(app!.screen.width / width, app!.screen.height / height) * 0.94;
        const x = (app!.screen.width - width * scale) / 2;
        const y = (app!.screen.height - height * scale) / 2;
        viewRef.current = { scale, x, y };
        world.scale.set(scale);
        world.position.set(x, y);
      };

      try {
        const texture = await Assets.load(geometry.imageUrl);
        if (disposed) return;
        texture.source.scaleMode = "nearest";
        const sprite = new Sprite(texture);
        sprite.width = width;
        sprite.height = height;
        world.addChildAt(sprite, 2);
      } catch {
        const fallback = new Graphics();
        for (let cy = 0; cy < geometry.rows; cy++) {
          for (let cx = 0; cx < geometry.cols; cx++) {
            if ((cx + cy) % 2 === 0) {
              fallback
                .rect(cx * geometry.gridSize, cy * geometry.gridSize, geometry.gridSize, geometry.gridSize)
                .fill(0x1b1638);
            }
          }
        }
        world.addChildAt(fallback, 2);
      }

      const grid = new Graphics();
      for (let col = 1; col < geometry.cols; col++) {
        grid.moveTo(col * geometry.gridSize, 0).lineTo(col * geometry.gridSize, height);
      }
      for (let row = 1; row < geometry.rows; row++) {
        grid.moveTo(0, row * geometry.gridSize).lineTo(width, row * geometry.gridSize);
      }
      grid.stroke({ width: 1, color: 0x2f2117, alpha: 0.14 });
      world.addChildAt(grid, 3);

      fit();
      renderTokens();

      app.stage.on("pointerdown", () => {
        panRef.current = { x: 0, y: 0 };
        dataRef.current.onSelect?.(null);
      });

      app.stage.on("pointermove", (event) => {
        const view = viewRef.current;

        if (dragRef.current) {
          const drag = dragRef.current;
          const point = world.toLocal(event.global);
          const container = layer.children.find((child) => child.label === drag.id);
          if (container) {
            container.x = Math.round((point.x - drag.dx) / 8) * 8;
            container.y = Math.round((point.y - drag.dy) / 8) * 8;
          }
          return;
        }

        const pan = panRef.current;
        if (pan) {
          if (pan.x === 0 && pan.y === 0) {
            pan.x = event.global.x;
            pan.y = event.global.y;
            return;
          }
          view.x += event.global.x - pan.x;
          view.y += event.global.y - pan.y;
          pan.x = event.global.x;
          pan.y = event.global.y;
          world.position.set(view.x, view.y);
        }
      });

      const endDrag = () => {
        panRef.current = null;
        const drag = dragRef.current;
        dragRef.current = null;
        if (!drag) return;

        const geometryNow = dataRef.current.board;
        const token = dataRef.current.tokens.find((t) => t.id === drag.id);
        const container = layer.children.find((child) => child.label === drag.id);
        if (!token || !container) return;

        const g = geometryNow.gridSize;
        const x = Math.max(0, Math.min(geometryNow.cols - token.size, Math.round(container.x / g)));
        const y = Math.max(0, Math.min(geometryNow.rows - token.size, Math.round(container.y / g)));
        container.x = x * g;
        container.y = y * g;
        dataRef.current.onMove(token.id, x, y);
      };

      app.stage.on("pointerup", endDrag);
      app.stage.on("pointerupoutside", endDrag);

      const wheel = (event: WheelEvent) => {
        event.preventDefault();
        const view = viewRef.current;
        const rect = canvas.getBoundingClientRect();
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        const factor = event.deltaY < 0 ? 1.12 : 0.89;
        const next = Math.min(2.4, Math.max(0.35, view.scale * factor));
        const ratio = next / view.scale;
        view.x = px - (px - view.x) * ratio;
        view.y = py - (py - view.y) * ratio;
        view.scale = next;
        world.position.set(view.x, view.y);
        world.scale.set(next);
      };

      canvas.addEventListener("wheel", wheel, { passive: false });
      cleanupWheel = () => canvas.removeEventListener("wheel", wheel);
    };

    void boot();

    return () => {
      disposed = true;
      cleanupWheel?.();
      renderRef.current = null;
      host.innerHTML = "";
      destroyApp();
      appRef.current = null;
      worldRef.current = null;
      layerRef.current = null;
    };
  }, [board.imageUrl, board.cols, board.rows, board.gridSize]);

  // ---------------------------------------------------------------- updates
  useEffect(() => {
    let cancelled = false;
    const urls = [...new Set(tokens.map((token) => token.imageUrl).filter(Boolean))];
    const missing = urls.filter((url) => !texturesRef.current.has(url));

    if (!missing.length) {
      renderRef.current?.();
      return;
    }

    void Promise.all(
      missing.map(async (url) => {
        try {
          const texture = await loadTexture(url);
          texturesRef.current.set(url, texture);
        } catch (error) {
          console.warn("Could not load token art", url, error);
        }
      }),
    ).then(() => {
      if (!cancelled) renderRef.current?.();
    });

    return () => {
      cancelled = true;
    };
  }, [tokens, activeTokenId, canMove]);

  return (
    <div className="relative h-full w-full">
      <div ref={hostRef} className="h-full w-full touch-none" />
      <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-2">
        <span className="pixel-badge text-accent">{board.name}</span>
        <span className="pixel-badge text-ink-soft">
          {board.cols}×{board.rows}
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-2 right-2 hidden sm:block">
        <span className="pixel-badge text-[#7a6547]">scroll to zoom · drag to pan</span>
      </div>
    </div>
  );
}

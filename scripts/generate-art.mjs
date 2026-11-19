// Generates the pixel art set as SVG (crisp, dependency-free, deterministic).
// Bright pocket-RPG palette: sunny grass, sandstone ruins, felt tabletops.
// Run: node scripts/generate-art.mjs
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outMaps = path.join(root, "public", "art", "maps");
const outTokens = path.join(root, "public", "art", "tokens");

const C = {
  outline: "#3b2a17",
  grass: "#7ac74f",
  grass2: "#6dbb43",
  grass3: "#8fd55f",
  grassDark: "#4f9d3a",
  sand: "#e8d8a8",
  sand2: "#ddc894",
  sand3: "#f2e6c1",
  stone: "#b9a273",
  wall: "#8a6a45",
  wallHi: "#b08a5a",
  wallDark: "#6b4f34",
  water: "#4fb3e8",
  waterHi: "#9fe0ff",
  torch: "#ffb703",
  torchDeep: "#e07a00",
  ember: "#e5484d",
  cream: "#fff8e3",
  bark: "#9a6a3e",
  bark2: "#b07a4a",
  felt: "#5fae54",
  feltHi: "#79c96c",
};

function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? " " + extra : ""}/>`;

function svg(width, height, body, viewBox = null) {
  const box = viewBox ? `0 0 ${viewBox} ${viewBox}` : `0 0 ${width} ${height}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box}" shape-rendering="crispEdges">${body}</svg>\n`;
}

function grassTuft(x, y, color) {
  return `${rect(x, y, 2, 4, color)}${rect(x + 3, y + 1, 2, 3, color)}${rect(x + 6, y, 2, 4, color)}`;
}

function emberfallVault() {
  const cols = 16;
  const rows = 12;
  const cell = 64;
  const w = cols * cell;
  const h = rows * cell;
  const rand = mulberry32(1337);
  const parts = [];

  parts.push(rect(0, 0, w, h, C.grass2));

  // Grass floor with patchwork and flowers
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const n = rand();
      const fill = n > 0.72 ? C.grass3 : n > 0.38 ? C.grass : C.grass2;
      parts.push(rect(x * cell, y * cell, cell, cell, fill));
      if (rand() > 0.55) {
        parts.push(grassTuft(x * cell + 8 + rand() * 40, y * cell + 30 + rand() * 20, C.grassDark));
      }
      if (rand() > 0.9) {
        parts.push(rect(x * cell + 20 + rand() * 24, y * cell + 16 + rand() * 24, 4, 4, "#fff3b0"));
        parts.push(rect(x * cell + 24 + rand() * 18, y * cell + 20 + rand() * 20, 3, 3, "#ff9f9f"));
      }
    }
  }

  // Sandy path winding from the door down the middle
  const pathTiles = [
    [7, 10], [8, 10], [7, 9], [8, 9], [7, 8], [8, 8],
    [6, 7], [7, 7], [8, 7], [9, 7], [7, 6], [8, 6], [7, 5], [8, 5], [7, 4], [8, 4],
  ];
  for (const [px, py] of pathTiles) {
    parts.push(rect(px * cell, py * cell, cell, cell, C.sand3));
    parts.push(rect(px * cell, py * cell + cell - 3, cell, 3, C.sand2));
    parts.push(rect(px * cell + cell - 3, py * cell, 3, cell - 3, C.sand2));
  }

  // Sunlit stone chamber in the middle
  for (let y = 3; y <= 7; y++) {
    for (let x = 4; x <= 11; x++) {
      parts.push(rect(x * cell, y * cell, cell, cell, C.sand));
      parts.push(rect(x * cell, y * cell + cell - 2, cell, 2, C.sand2));
      parts.push(rect(x * cell + cell - 2, y * cell, 2, cell - 2, C.sand2));
    }
  }

  // Border walls (sandstone, with grass creeping over)
  for (let x = 0; x < cols; x++) {
    for (const y of [0, rows - 1]) {
      parts.push(rect(x * cell, y * cell, cell, cell, C.wall));
      parts.push(rect(x * cell + 2, y * cell + 2, cell - 4, 8, C.wallHi));
      parts.push(rect(x * cell, y * cell + cell - 8, cell, 8, C.wallDark));
    }
  }
  for (let y = 1; y < rows - 1; y++) {
    for (const x of [0, cols - 1]) {
      parts.push(rect(x * cell, y * cell, cell, cell, C.wall));
      parts.push(rect(x * cell + (x === 0 ? 4 : cell - 10), y * cell, 6, cell, C.wallHi));
    }
  }

  // Water channel along the left inside edge
  for (let y = 2; y <= 9; y++) {
    parts.push(rect(cell, y * cell, cell, cell, C.water));
    parts.push(rect(cell + 6, y * cell + 10, cell - 12, 6, C.waterHi, 'opacity="0.5"'));
    parts.push(rect(cell + 14, y * cell + 34, cell - 24, 4, C.waterHi, 'opacity="0.35"'));
  }
  parts.push(rect(cell + cell, 2 * cell, 6, 8 * cell, C.wallDark, 'opacity="0.35"'));

  // Ruined pillars
  for (const [px, py] of [[4, 2], [11, 8], [9, 9]]) {
    const x = px * cell + 18;
    const y = py * cell + 12;
    parts.push(rect(x, y, 26, 36, C.stone));
    parts.push(rect(x + 4, y + 4, 18, 6, "#d7c39a"));
    parts.push(rect(x + 8, y + 36, 10, 8, C.wallDark));
    parts.push(grassTuft(x, y + 40, C.grassDark));
  }

  // Sigil circles (ember gold)
  for (const [sx, sy] of [[5.6, 5.2], [8.0, 4.3], [10.4, 6.3]]) {
    const cx = sx * cell;
    const cy = sy * cell;
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${cell * 0.86}" fill="#ffd166" opacity="0.22"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${cell * 0.86}" fill="none" stroke="${C.torchDeep}" stroke-width="5" opacity="0.8"/>`);
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${cell * 0.52}" fill="none" stroke="${C.torch}" stroke-width="4"/>`);
    parts.push(`<path d="M${cx - 12} ${cy} h24 M${cx} ${cy - 12} v24" stroke="${C.torchDeep}" stroke-width="4"/>`);
  }

  // Sealed ember door at the top
  parts.push(rect(8 * cell + 6, 0, cell - 12, cell - 5, C.wallDark));
  parts.push(rect(8 * cell + 12, 4, cell - 24, cell - 14, "#ffd166"));
  parts.push(rect(8 * cell + 18, 10, cell - 36, cell - 26, C.torch));
  parts.push(rect(8 * cell + 24, 16, cell - 48, cell - 38, C.ember));

  // Braziers
  for (const [bx, by] of [[2.8, 2.4], [13.2, 9.2], [8.0, 8.3]]) {
    const x = bx * cell;
    const y = by * cell;
    parts.push(`<circle cx="${x}" cy="${y}" r="${cell}" fill="${C.torch}" opacity="0.12"/>`);
    parts.push(rect(x - 12, y + 8, 24, 8, C.wallDark));
    parts.push(rect(x - 8, y + 2, 16, 8, "#b08a5a"));
    parts.push(rect(x - 5, y - 10, 10, 14, C.torch));
    parts.push(rect(x - 2, y - 18, 4, 10, C.ember));
  }

  // Moss and fallen leaves
  for (let i = 0; i < 60; i++) {
    const x = Math.floor((1 + rand() * (cols - 2)) * cell);
    const y = Math.floor((1 + rand() * (rows - 2)) * cell);
    const size = 4 + Math.floor(rand() * 7);
    parts.push(rect(x, y, size, size, rand() > 0.5 ? C.grassDark : "#3f7a37", 'opacity="0.5"'));
  }

  return svg(w, h, parts.join(""));
}

function lanternRun() {
  const cols = 12;
  const rows = 8;
  const cell = 64;
  const w = cols * cell;
  const h = rows * cell;
  const rand = mulberry32(77);
  const parts = [];

  parts.push(rect(0, 0, w, h, C.bark));

  // Warm wooden tabletop planks
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const n = rand();
      parts.push(rect(x * cell, y * cell, cell, cell, n > 0.55 ? C.bark2 : "#a87244"));
      parts.push(rect(x * cell, y * cell + cell - 4, cell, 4, "#7d5530"));
      if (n > 0.82) parts.push(rect(x * cell + 8, y * cell + 22, 42, 3, "#8a5c34"));
    }
  }

  // Green felt track
  const track = [
    [1, 6], [2, 6], [3, 5], [4, 5], [5, 4], [6, 4],
    [7, 4], [8, 5], [9, 5], [10, 4], [10, 3],
  ];
  for (const [tx, ty] of track) {
    parts.push(rect(tx * cell + 3, ty * cell + 16, cell - 6, 32, C.felt));
    parts.push(rect(tx * cell + 8, ty * cell + 22, cell - 16, 20, C.feltHi, 'opacity="0.7"'));
    parts.push(rect(tx * cell + 22, ty * cell + 30, 20, 4, C.cream, 'opacity="0.75"'));
  }

  // Candle with warm halo
  parts.push(`<circle cx="${9.6 * cell}" cy="${1.8 * cell}" r="${cell * 1.4}" fill="${C.torch}" opacity="0.16"/>`);
  parts.push(`<circle cx="${9.6 * cell}" cy="${1.8 * cell}" r="${cell * 0.7}" fill="${C.torch}" opacity="0.2"/>`);
  parts.push(rect(9.6 * cell - 9, 1.8 * cell - 4, 18, 22, C.cream));
  parts.push(rect(9.6 * cell - 3, 1.8 * cell - 16, 6, 12, C.torch));
  parts.push(rect(9.6 * cell - 1, 1.8 * cell - 22, 2, 8, C.ember));

  // Fanned cards
  for (let i = 0; i < 5; i++) {
    const x = 2.1 * cell + i * 15;
    const y = 1.9 * cell + Math.abs(i - 2) * 3;
    parts.push(
      `<g transform="rotate(${(i - 2) * 9} ${x + 12} ${y + 18})">${rect(x, y, 26, 38, C.outline)}${rect(x + 2, y + 2, 22, 34, C.cream)}${rect(x + 7, y + 7, 12, 12, i % 2 ? C.ember : C.water)}${rect(x + 9, y + 24, 8, 3, C.torch)}</g>`,
    );
  }

  // Coins
  for (let i = 0; i < 12; i++) {
    const x = (7.6 + rand() * 2.6) * cell;
    const y = (5.6 + rand() * 1.4) * cell;
    parts.push(rect(x, y, 9, 7, C.torch));
    parts.push(rect(x + 2, y + 2, 5, 3, "#fff3b0"));
  }

  // Tankards at the edges
  parts.push(rect(0.1 * cell, 0.5 * cell, 34, 44, "#6b4f34"));
  parts.push(rect(0.1 * cell + 5, 0.5 * cell + 5, 22, 28, "#c9a35c"));
  parts.push(rect(0.1 * cell + 30, 0.5 * cell + 10, 12, 22, "#6b4f34"));
  parts.push(rect(11.2 * cell, 6.3 * cell, 34, 44, "#6b4f34"));
  parts.push(rect(11.2 * cell + 5, 6.3 * cell + 5, 22, 28, "#c9a35c"));

  // Lantern token
  parts.push(`<circle cx="${6.1 * cell}" cy="${2.9 * cell}" r="${cell * 0.7}" fill="${C.torch}" opacity="0.25"/>`);
  parts.push(rect(6 * cell + 18, 2.5 * cell, 28, 34, C.outline));
  parts.push(rect(6 * cell + 21, 2.5 * cell + 3, 22, 24, C.torch));
  parts.push(rect(6 * cell + 25, 2.5 * cell + 7, 14, 14, "#fff3b0"));

  return svg(w, h, parts.join(""));
}

function portrait({ bg, cloak, cloakDark, skin, hair, accent, accessory }) {
  const parts = [];
  parts.push(rect(0, 0, 32, 32, bg));

  // sky + grass backdrop
  parts.push(rect(0, 24, 32, 8, "#8fd55f"));
  parts.push(rect(0, 24, 32, 2, "#6dbb43"));
  parts.push(rect(2, 26, 3, 4, "#4f9d3a"));
  parts.push(rect(26, 27, 3, 3, "#4f9d3a"));

  // shoulders / cloak
  parts.push(rect(4, 22, 24, 10, cloakDark));
  parts.push(rect(6, 20, 20, 10, cloak));
  parts.push(rect(9, 24, 14, 6, cloakDark));

  // neck
  parts.push(rect(13, 18, 6, 4, skin));

  // head
  parts.push(rect(10, 7, 12, 12, skin));
  parts.push(rect(11, 6, 10, 2, skin));

  // hair / hood
  parts.push(rect(9, 5, 14, 4, hair));
  parts.push(rect(9, 9, 3, 8, hair));
  parts.push(rect(20, 9, 3, 8, hair));

  // eyes
  parts.push(rect(13, 12, 2, 2, "#2f2117"));
  parts.push(rect(18, 12, 2, 2, "#2f2117"));
  parts.push(rect(13, 15, 6, 1, "#b57a5a"));

  if (accessory === "lantern") {
    parts.push(rect(24, 14, 6, 8, "#6b4f34"));
    parts.push(rect(25, 15, 4, 5, accent));
    parts.push(rect(26, 21, 2, 2, "#6b4f34"));
    parts.push(`<circle cx="27" cy="18" r="7" fill="${C.torch}" opacity="0.3"/>`);
  }

  if (accessory === "beard") {
    parts.push(rect(11, 17, 10, 3, hair));
    parts.push(rect(12, 19, 8, 3, hair));
    parts.push(rect(14, 22, 4, 2, hair));
    parts.push(rect(5, 22, 6, 5, "#8b8f9a"));
    parts.push(rect(4, 23, 8, 2, "#c3c7d1"));
  }

  if (accessory === "quill") {
    parts.push(rect(24, 10, 2, 12, C.cream));
    parts.push(rect(26, 8, 2, 6, accent));
    parts.push(rect(24, 22, 2, 2, C.ember));
    parts.push(`<circle cx="25" cy="14" r="6" fill="${accent}" opacity="0.3"/>`);
  }

  parts.push(rect(0, 0, 32, 32, "none", `stroke="${accent}" stroke-width="1" opacity="0.6"`));
  return svg(256, 256, parts.join(""), 32);
}

await mkdir(outMaps, { recursive: true });
await mkdir(outTokens, { recursive: true });

const sky = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">` +
  `<g fill="#ffffff" opacity="0.65">` +
  `<rect x="8" y="18" width="20" height="5"/><rect x="12" y="14" width="11" height="4"/><rect x="16" y="11" width="5" height="3"/>` +
  `<rect x="42" y="46" width="16" height="4"/><rect x="46" y="43" width="9" height="3"/>` +
  `</g><g fill="#dff3ff" opacity="0.7"><rect x="30" y="34" width="12" height="4"/><rect x="8" y="52" width="8" height="3"/></g></svg>`;
await writeFile(path.join(outMaps, "sky-tile.svg"), sky);

await writeFile(path.join(outMaps, "emberfall-vault.svg"), emberfallVault());
await writeFile(path.join(outMaps, "lantern-run.svg"), lanternRun());

await writeFile(
  path.join(outTokens, "vale.svg"),
  portrait({
    bg: "#bfe9ff",
    cloak: "#3aa0e0",
    cloakDark: "#2f7fb5",
    skin: "#f0c39a",
    hair: "#3b2a17",
    accent: "#2f8fd8",
    accessory: "lantern",
  }),
);

await writeFile(
  path.join(outTokens, "brann.svg"),
  portrait({
    bg: "#ffe3b3",
    cloak: "#e5484d",
    cloakDark: "#b42318",
    skin: "#e0a878",
    hair: "#b4692f",
    accent: "#e5484d",
    accessory: "beard",
  }),
);

await writeFile(
  path.join(outTokens, "sera.svg"),
  portrait({
    bg: "#e6d9ff",
    cloak: "#8a5cf0",
    cloakDark: "#6a3fc4",
    skin: "#f5d2b0",
    hair: "#fff3d6",
    accent: "#8a5cf0",
    accessory: "quill",
  }),
);

console.log("Art written to public/art/{maps,tokens}/*.svg");

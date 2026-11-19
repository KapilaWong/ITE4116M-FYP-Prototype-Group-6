import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATES } from "../../src/lib/templates";
import { roomCode } from "../../src/lib/utils";

describe("table templates", () => {
  it("ships a TRPG and a board-game template", () => {
    const types = Object.values(TEMPLATES).map((template) => template.gameType);
    assert.ok(types.includes("TRPG"));
    assert.ok(types.includes("BOARD"));
  });

  it("every template has a map and tokens inside the grid", () => {
    for (const template of Object.values(TEMPLATES)) {
      assert.match(template.map.image, /^\/art\/maps\//);
      assert.ok(template.map.cols > 5);
      assert.ok(template.tokens.length > 0);
      for (const token of template.tokens) {
        assert.ok(token.x >= 0 && token.x < template.map.cols, `${template.id} token x`);
        assert.ok(token.y >= 0 && token.y < template.map.rows, `${template.id} token y`);
      }
    }
  });

  it("board templates provide a deck with unique cards", () => {
    for (const template of Object.values(TEMPLATES).filter((t) => t.gameType === "BOARD")) {
      assert.ok(template.deck && template.deck.cards.length > 5);
      const names = template.deck!.cards.map((card) => card.name);
      assert.equal(new Set(names).size, names.length);
    }
  });
});

describe("room codes", () => {
  it("generates short, unambiguous codes", () => {
    for (let i = 0; i < 100; i++) {
      const code = roomCode();
      assert.equal(code.length, 6);
      assert.match(code, /^[A-HJ-NP-Z2-9]+$/);
    }
  });
});

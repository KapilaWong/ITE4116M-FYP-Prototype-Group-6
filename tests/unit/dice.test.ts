import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DiceError, parseFormula, rollFormula } from "../../src/lib/dice";

describe("parseFormula", () => {
  it("parses a bare die", () => {
    assert.deepEqual(parseFormula("d20"), {
      terms: [{ count: 1, sides: 20, keep: null, keepHigh: false }],
      modifier: 0,
    });
  });

  it("parses multiple dice with a modifier", () => {
    assert.deepEqual(parseFormula("2d6+3"), {
      terms: [{ count: 2, sides: 6, keep: null, keepHigh: false }],
      modifier: 3,
    });
  });

  it("parses negative modifiers and whitespace", () => {
    assert.deepEqual(parseFormula(" 1d8 - 1 "), {
      terms: [{ count: 1, sides: 8, keep: null, keepHigh: false }],
      modifier: -1,
    });
  });

  it("parses keep-highest and keep-lowest", () => {
    const high = parseFormula("2d20kh1").terms[0];
    assert.equal(high.count, 2);
    assert.equal(high.keep, 1);
    assert.equal(high.keepHigh, true);

    const low = parseFormula("4d6kl3").terms[0];
    assert.equal(low.count, 4);
    assert.equal(low.keep, 3);
    assert.equal(low.keepHigh, false);
  });

  it("rejects nonsense", () => {
    for (const input of ["", "abc", "2d6+", "d", "2x6"]) {
      assert.throws(() => parseFormula(input), DiceError, input);
    }
  });

  it("rejects impossible dice", () => {
    assert.throws(() => parseFormula("d1"), /sides/);
    assert.throws(() => parseFormula("51d6"), /count/);
    assert.throws(() => parseFormula("2d6kh3"), /Keep/);
    assert.throws(() => parseFormula("d6+1000"), /Modifier/);
  });
});

describe("rollFormula", () => {
  it("sums dice and modifier", () => {
    const result = rollFormula("2d6+3", { rng: () => 4 });
    assert.equal(result.dice.length, 2);
    assert.equal(result.total, 11);
    assert.equal(result.modifier, 3);
  });

  it("keeps the highest dice", () => {
    const values = [5, 15];
    let index = 0;
    const result = rollFormula("2d20kh1", { rng: () => values[index++] });
    const kept = result.dice.filter((die) => !die.dropped);
    assert.equal(kept.length, 1);
    assert.equal(kept[0].value, 15);
    assert.equal(result.total, 15);
  });

  it("keeps the lowest dice", () => {
    const values = [1, 2, 3, 4];
    let index = 0;
    const result = rollFormula("4d6kl3", { rng: () => values[index++] });
    assert.equal(result.dice.find((die) => die.dropped)?.value, 4);
    assert.equal(result.total, 6);
  });

  it("applies advantage to the first d20", () => {
    const values = [5, 18];
    let index = 0;
    const result = rollFormula("d20", { mode: "advantage", rng: () => values[index++] });
    assert.equal(result.dice.length, 2);
    assert.equal(result.total, 18);
    assert.equal(result.dice.filter((die) => die.dropped).length, 1);
  });

  it("applies disadvantage to the first d20", () => {
    const values = [19, 3];
    let index = 0;
    const result = rollFormula("d20+2", { mode: "disadvantage", rng: () => values[index++] });
    assert.equal(result.total, 5);
  });

  it("never returns dice outside their range with the crypto rng", () => {
    for (let i = 0; i < 300; i++) {
      const result = rollFormula("3d6");
      for (const die of result.dice) {
        assert.ok(die.value >= 1 && die.value <= 6, `rolled ${die.value}`);
      }
    }
  });
});

import { randomInt } from "node:crypto";

export type DiceMode = "normal" | "advantage" | "disadvantage";

export type DiceTerm = { count: number; sides: number; keep: number | null; keepHigh: boolean };
export type DieResult = { sides: number; value: number; dropped: boolean };

export type RollResult = {
  formula: string;
  label: string;
  mode: DiceMode;
  dice: DieResult[];
  modifier: number;
  total: number;
};

export class DiceError extends Error {}

const LIMITS = { count: 1, sides: 2, maxCount: 50, maxSides: 1000, maxModifier: 999 };

/**
 * Supports: d20, 2d6+3, 1d8-1, 2d20kh1, 4d6kl3
 * Whitespace and uppercase are tolerated.
 */
export function parseFormula(raw: string): { terms: DiceTerm[]; modifier: number } {
  const input = raw.trim().toLowerCase().replace(/\s+/g, "");
  if (!input) throw new DiceError("Formula is empty");

  const terms: DiceTerm[] = [];
  let modifier = 0;

  const pattern = /([+-]?)(?:(\d*)d(\d+)(?:k([hl])(\d+))?|(\d+))/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input))) {
    if (match.index !== cursor) throw new DiceError(`Unexpected input at "${input.slice(cursor)}"`);
    cursor = pattern.lastIndex;

    const sign = match[1] === "-" ? -1 : 1;

    if (match[6] !== undefined) {
      modifier += sign * Number(match[6]);
      continue;
    }

    const count = match[2] === "" || match[2] === undefined ? 1 : Number(match[2]);
    const sides = Number(match[3]);

    if (!Number.isInteger(count) || count < LIMITS.count || count > LIMITS.maxCount)
      throw new DiceError(`Dice count must be between 1 and ${LIMITS.maxCount}`);
    if (!Number.isInteger(sides) || sides < LIMITS.sides || sides > LIMITS.maxSides)
      throw new DiceError(`Dice sides must be between 2 and ${LIMITS.maxSides}`);

    const keepHigh = match[4] === "h";
    const keepCount = match[5] !== undefined ? Number(match[5]) : null;
    if (keepCount !== null && (keepCount < 1 || keepCount > count))
      throw new DiceError("Keep value must be between 1 and the dice count");

    terms.push({ count, sides, keep: keepCount, keepHigh });
  }

  if (cursor !== input.length) throw new DiceError(`Unexpected input at "${input.slice(cursor)}"`);
  if (!terms.length && modifier === 0) throw new DiceError("Formula has no dice");
  if (Math.abs(modifier) > LIMITS.maxModifier)
    throw new DiceError(`Modifier must be within ±${LIMITS.maxModifier}`);

  return { terms, modifier };
}

export type Rng = (sides: number) => number;

const cryptoRng: Rng = (sides) => randomInt(1, sides + 1);

export function rollFormula(
  raw: string,
  options: { mode?: DiceMode; rng?: Rng; label?: string } = {},
): RollResult {
  const { terms, modifier } = parseFormula(raw);
  const rng = options.rng ?? cryptoRng;
  const mode = options.mode ?? "normal";
  const dice: DieResult[] = [];

  for (const term of terms) {
    const values: number[] = [];
    for (let i = 0; i < term.count; i++) {
      values.push(rng(term.sides));
    }

    let kept = values.map(() => true);

    if (term.keep !== null && term.keep < term.count) {
      const sorted = [...values].sort((a, b) => (term.keepHigh ? b - a : a - b));
      const keepSet = new Set(sorted.slice(0, term.keep));
      kept = values.map((v) => {
        const idx = keepSet.has(v);
        if (idx) keepSet.delete(v);
        return idx;
      });
    }

    values.forEach((value, i) => {
      dice.push({ sides: term.sides, value, dropped: !kept[i] });
    });
  }

  // Advantage / disadvantage applies to the first d20 pool (the check die).
  if (mode !== "normal") {
    const firstD20 = dice.find((d) => d.sides === 20 && !d.dropped);
    if (firstD20) {
      const second = rng(20);
      const secondDie: DieResult = { sides: 20, value: second, dropped: false };
      dice.push(secondDie);
      const dropSecond =
        mode === "advantage" ? second <= firstD20.value : second >= firstD20.value;
      if (dropSecond) secondDie.dropped = true;
      else firstD20.dropped = true;
    }
  }

  const total = dice.reduce((sum, d) => sum + (d.dropped ? 0 : d.value), modifier);

  return {
    formula: raw.trim(),
    label: options.label ?? "",
    mode,
    dice,
    modifier,
    total,
  };
}

export function describeRoll(result: RollResult) {
  const parts = result.dice.map((d) =>
    d.dropped ? `~~${d.value}~~` : String(d.value),
  );
  return `${result.formula} → [${parts.join(", ")}]${
    result.modifier ? ` ${result.modifier > 0 ? "+" : ""}${result.modifier}` : ""
  } = **${result.total}**`;
}

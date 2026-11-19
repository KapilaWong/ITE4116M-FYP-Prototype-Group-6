export type StarterToken = {
  name: string;
  kind: "PC" | "NPC" | "PROP";
  color: string;
  x: number;
  y: number;
  portrait?: string;
  character?: {
    ancestry: string;
    className: string;
    level: number;
    hp: number;
    maxHp: number;
    ac: number;
    data: Record<string, unknown>;
  };
};

export type TableTemplate = {
  id: string;
  label: string;
  blurb: string;
  gameType: "TRPG" | "BOARD";
  systemId: string;
  map: { image: string; cols: number; rows: number; gridSize: number };
  tokens: StarterToken[];
  deck?: { name: string; cards: { name: string; suit: string; value: number; effect: string }[] };
  campaign?: { title: string; description: string; npcs: { name: string; role: string; description: string }[]; quests: { title: string; description: string }[] };
};

const attrs = (values: Record<string, number>) => ({
  attributes: values,
  skills: ["Athletics", "Insight", "Survival"],
  inventory: ["Lantern", "Rope (50 ft)", "Rations (3)"],
  notes: "",
});

export const TEMPLATES: Record<string, TableTemplate> = {
  emberfall: {
    id: "emberfall",
    label: "The Emberfall Vault",
    blurb: "A lantern-lit dungeon crawl for 2–4 adventurers. Pregens included.",
    gameType: "TRPG",
    systemId: "emberfall",
    map: { image: "/art/maps/emberfall-vault.svg", cols: 16, rows: 12, gridSize: 56 },
    tokens: [
      {
        name: "Vale",
        kind: "PC",
        color: "#7dc4ff",
        x: 3,
        y: 8,
        portrait: "/art/tokens/vale.svg",
        character: {
          ancestry: "Human",
          className: "Lantern Keeper",
          level: 2,
          hp: 19,
          maxHp: 22,
          ac: 14,
          data: attrs({ STR: 12, DEX: 14, CON: 13, INT: 10, WIS: 15, CHA: 11 }),
        },
      },
      {
        name: "Brann",
        kind: "PC",
        color: "#ff7a45",
        x: 4,
        y: 9,
        portrait: "/art/tokens/brann.svg",
        character: {
          ancestry: "Dwarf",
          className: "Vault Warden",
          level: 2,
          hp: 26,
          maxHp: 26,
          ac: 17,
          data: attrs({ STR: 16, DEX: 9, CON: 15, INT: 10, WIS: 12, CHA: 10 }),
        },
      },
      {
        name: "Sera",
        kind: "PC",
        color: "#c58cff",
        x: 5,
        y: 8,
        portrait: "/art/tokens/sera.svg",
        character: {
          ancestry: "Elf",
          className: "Ember Scribe",
          level: 2,
          hp: 15,
          maxHp: 17,
          ac: 12,
          data: attrs({ STR: 8, DEX: 15, CON: 12, INT: 16, WIS: 13, CHA: 12 }),
        },
      },
      { name: "Hollow Warden", kind: "NPC", color: "#e2493f", x: 11, y: 4 },
      { name: "Ember Brazier", kind: "PROP", color: "#ffc857", x: 8, y: 6 },
    ],
    campaign: {
      title: "The Emberfall Vault",
      description:
        "Below the ash fields of Emberfall, a sealed vault keeps a lantern that has burned for three hundred years. The party has been hired to find out why it went dark.",
      npcs: [
        {
          name: "Mother Sable",
          role: "Quest giver",
          description: "Keeper of the waystone. Pays in old coins and older warnings.",
        },
        {
          name: "The Hollow Warden",
          role: "Guardian",
          description: "A suit of armour with nothing inside, still honouring a broken oath.",
        },
      ],
      quests: [
        { title: "Open the Vault", description: "Find the three sigils that unlock the ember door." },
        { title: "Relight the Lantern", description: "Return the ember to the vault's heart without waking the Warden." },
        { title: "Bring Word to Sable", description: "Report what the dark was hiding." },
      ],
    },
  },

  "lantern-run": {
    id: "lantern-run",
    label: "Lantern Run",
    blurb: "A push-your-luck card race for 2–4 players. Draw, bank, or burn.",
    gameType: "BOARD",
    systemId: "lantern-run",
    map: { image: "/art/maps/lantern-run.svg", cols: 12, rows: 8, gridSize: 56 },
    tokens: [
      { name: "Runner One", kind: "PC", color: "#7dc4ff", x: 2, y: 6 },
      { name: "Runner Two", kind: "PC", color: "#6fc45f", x: 3, y: 6 },
      { name: "The Lantern", kind: "PROP", color: "#ffc857", x: 6, y: 3 },
    ],
    deck: {
      name: "Lantern Deck",
      cards: [
        { name: "Gutter", suit: "Ash", value: 1, effect: "Lose 1 banked light." },
        { name: "Spark", suit: "Ash", value: 2, effect: "Draw again." },
        { name: "Wick", suit: "Ash", value: 3, effect: "Nothing happens." },
        { name: "Glow", suit: "Ember", value: 4, effect: "Bank 1 light." },
        { name: "Flare", suit: "Ember", value: 5, effect: "Bank 2 light." },
        { name: "Cinder", suit: "Ember", value: 6, effect: "Burn the top card." },
        { name: "Moonrise", suit: "Moon", value: 4, effect: "Peek at the top card." },
        { name: "Tide", suit: "Moon", value: 5, effect: "Return a card to the deck." },
        { name: "Eclipse", suit: "Moon", value: 7, effect: "Every runner loses 1 light." },
        { name: "Thorn", suit: "Thorn", value: 2, effect: "Snag: end your turn." },
        { name: "Bramble", suit: "Thorn", value: 3, effect: "Snag: discard a card." },
        { name: "Briar", suit: "Thorn", value: 6, effect: "Snag: lose 2 light." },
      ],
    },
  },
};

export function getTemplate(id: string | undefined | null) {
  return TEMPLATES[id ?? "emberfall"] ?? TEMPLATES.emberfall;
}

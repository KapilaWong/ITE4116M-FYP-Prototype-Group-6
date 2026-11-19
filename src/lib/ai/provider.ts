/**
 * AI is intentionally not implemented in this milestone.
 *
 * The rest of the app only talks to this interface, so adding a local model later
 * (Ollama / llama.cpp) is a new provider class plus configuration — no UI rewrites.
 */

export type AiKind = "RULES" | "CONTENT" | "SUMMARY";

export type AiContext = {
  roomTitle?: string;
  campaign?: string;
  systemId?: string;
  history?: string[];
};

export type AiReply = {
  kind: AiKind;
  status: "DISABLED" | "MOCK" | "OK";
  text: string;
  provider: string;
};

export interface AiProvider {
  readonly name: string;
  readonly enabled: boolean;
  answerRules(question: string, ctx: AiContext): Promise<AiReply>;
  generateContent(prompt: string, ctx: AiContext): Promise<AiReply>;
  summarizeSession(notes: string, ctx: AiContext): Promise<AiReply>;
}

const DISABLED_TEXT =
  "The Oracle is dormant. AI assistance is reserved for a later phase and is not part of this build.";

export class DisabledAiProvider implements AiProvider {
  readonly name = "disabled";
  readonly enabled = false;

  private reply(kind: AiKind): AiReply {
    return { kind, status: "DISABLED", text: DISABLED_TEXT, provider: this.name };
  }

  async answerRules(): Promise<AiReply> {
    return this.reply("RULES");
  }
  async generateContent(): Promise<AiReply> {
    return this.reply("CONTENT");
  }
  async summarizeSession(): Promise<AiReply> {
    return this.reply("SUMMARY");
  }
}

/**
 * Development-only canned responses. Useful for demoing the panel's layout
 * without pretending an AI is running.
 */
export class MockAiProvider implements AiProvider {
  readonly name = "mock";
  readonly enabled = true;

  async answerRules(question: string): Promise<AiReply> {
    return {
      kind: "RULES",
      status: "MOCK",
      provider: this.name,
      text: `[mock] "${question}" would be answered from the approved rule reference for this system.`,
    };
  }

  async generateContent(prompt: string): Promise<AiReply> {
    return {
      kind: "CONTENT",
      status: "MOCK",
      provider: this.name,
      text: `[mock] A scene hook for "${prompt}": lantern light spills across a collapsed vault door…`,
    };
  }

  async summarizeSession(notes: string): Promise<AiReply> {
    return {
      kind: "SUMMARY",
      status: "MOCK",
      provider: this.name,
      text: `[mock] Summary of ${notes.length} characters of notes would appear here.`,
    };
  }
}

export function getAiProvider(): AiProvider {
  switch ((process.env.AI_PROVIDER ?? "disabled").toLowerCase()) {
    case "mock":
      return new MockAiProvider();
    default:
      return new DisabledAiProvider();
  }
}

export const AI_ROADMAP = [
  "Rule Q&A grounded in an approved reference pack (RAG)",
  "NPC dialogue and scene hooks from campaign context",
  "Session summaries generated from the event log",
];

import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getAiProvider } from "@/lib/ai/provider";

const schema = z.object({
  kind: z.enum(["RULES", "CONTENT", "SUMMARY"]),
  prompt: z.string().trim().max(2000).default(""),
});

export async function GET() {
  const provider = getAiProvider();
  return NextResponse.json({
    provider: provider.name,
    enabled: provider.enabled,
    note: provider.enabled ? "Mock provider" : "AI is reserved for a later phase",
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Unknown AI request" }, { status: 400 });
  }

  const provider = getAiProvider();
  if (!provider.enabled) {
    return NextResponse.json(
      {
        status: "DISABLED",
        provider: provider.name,
        text: "The Oracle is disabled in this build. No model is called and no data leaves the server.",
      },
      { status: 503 },
    );
  }

  const reply =
    parsed.data.kind === "RULES"
      ? await provider.answerRules(parsed.data.prompt, {})
      : parsed.data.kind === "CONTENT"
        ? await provider.generateContent(parsed.data.prompt, {})
        : await provider.summarizeSession(parsed.data.prompt, {});

  return NextResponse.json(reply);
}

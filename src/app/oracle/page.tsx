import Link from "next/link";
import { getAiProvider, AI_ROADMAP } from "@/lib/ai/provider";
import { PixelBadge, PixelLinkButton, PixelPanel } from "@/components/ui/pixel";

export const metadata = { title: "The Oracle — reserved · Pixel VTT" };

export default function OraclePage() {
  const provider = getAiProvider();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PixelBadge tone="dim">Reserved feature</PixelBadge>
      <h1 className="display mt-4 text-[30px] leading-[1.5] text-ink">
        The <span className="text-accent">Oracle</span> is dormant.
      </h1>
      <p className="mt-3 max-w-2xl text-[19px] text-[#5f4e38]">
        This build deliberately leaves AI out. What exists is the seam it will plug into: a provider
        interface, a disabled API route, a reserved panel, reserved database tables and a configuration
        flag. Nothing calls a model, and nothing leaves the server.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          ["Provider", provider.name],
          ["Enabled", provider.enabled ? "yes" : "no"],
          ["Transport", "POST /api/ai"],
        ].map(([label, value]) => (
          <PixelPanel key={label} className="p-4">
            <p className="display text-[8px] uppercase tracking-widest text-[#8f7c5f]">{label}</p>
            <p className="display mt-2 text-[12px] text-accent">{value}</p>
          </PixelPanel>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <PixelPanel className="p-4" title="Roadmap" eyebrow="Later phase">
          <ul className="space-y-3">
            {AI_ROADMAP.map((item, index) => (
              <li key={item} className="flex gap-3">
                <span className="display text-[10px] text-accent">{index + 1}</span>
                <p className="text-[16px] text-[#4e3d2a]">{item}</p>
              </li>
            ))}
          </ul>
        </PixelPanel>

        <PixelPanel className="p-4" title="The seam" eyebrow="Implementation">
          <pre className="overflow-x-auto border-2 border-line bg-paper p-3 text-[13px] leading-relaxed text-[#5f4e38]">
{`interface AiProvider {
  answerRules(q, ctx): Promise<AiReply>
  generateContent(p, ctx): Promise<AiReply>
  summarizeSession(n, ctx): Promise<AiReply>
}

AI_PROVIDER=disabled | mock
// future: ollama + local model`}
          </pre>
          <p className="mt-3 text-[15px] text-[#7a6547]">
            Swapping in a local model is a new class, not a rewrite. The disabled route returns{" "}
            <span className="text-accent">503</span> and writes nothing to <code>ai_requests</code>.
          </p>
        </PixelPanel>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <PixelLinkButton href="/hall">Back to the hall</PixelLinkButton>
        <Link href="/feedback" className="pixel-btn pixel-btn--ghost">
          Send feedback
        </Link>
      </div>
    </div>
  );
}

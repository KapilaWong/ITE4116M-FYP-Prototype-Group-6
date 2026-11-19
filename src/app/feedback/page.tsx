import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getAiProvider, AI_ROADMAP } from "@/lib/ai/provider";
import { PixelBadge, PixelPanel, PixelTextarea } from "@/components/ui/pixel";
import { FeedbackForm } from "@/components/feedback-form";

export default async function FeedbackPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/feedback");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="display text-[9px] uppercase tracking-[0.25em] text-accent-dim">Evaluation</p>
      <h1 className="display mt-3 text-[26px] text-ink">
        Tell us what <span className="text-accent">creaked</span>.
      </h1>
      <p className="mt-2 text-[18px] text-[#5f4e38]">
        Feedback is stored with your account and read during UAT. It takes a minute.
      </p>

      <div className="mt-6">
        <FeedbackForm />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <PixelPanel className="p-4" title="AI status" eyebrow="Reserved">
          <p className="text-[16px] text-[#5f4e38]">
            Provider <span className="text-accent">{getAiProvider().name}</span>. The Oracle is not part of
            this milestone.
          </p>
          <ul className="mt-3 space-y-1 text-[15px] text-[#7a6547]">
            {AI_ROADMAP.map((item) => (
              <li key={item}>→ {item}</li>
            ))}
          </ul>
        </PixelPanel>

        <PixelPanel className="p-4" title="Report a bug" eyebrow="Also useful">
          <PixelTextarea
            rows={3}
            placeholder="Disable JS? Please describe what you clicked."
            disabled
            label="Bug form ships after UAT week"
          />
          <p className="mt-2 text-[14px] text-[#8f7c5f]">
            For now include the room code and the exact formula you rolled.
          </p>
        </PixelPanel>
      </div>

      <p className="mt-6 text-center">
        <Link href="/hall" className="link-underline text-[16px] text-[#7a6547]">
          ← Back to the Guild Hall
        </Link>
      </p>
    </div>
  );
}

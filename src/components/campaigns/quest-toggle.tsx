"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function QuestToggle({
  questId,
  status,
  disabled,
}: {
  questId: string;
  status: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const done = status === "DONE";

  async function toggle() {
    if (disabled || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/quests/${questId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: done ? "OPEN" : "DONE" }),
      });
      if (response.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled || busy}
      aria-label={done ? "Reopen quest" : "Complete quest"}
      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 text-[12px] ${
        done
          ? "border-moss bg-moss/20 text-grass-deep"
          : "border-line-strong bg-paper text-transparent hover:border-accent"
      } ${disabled ? "cursor-default opacity-60" : "cursor-pointer"}`}
    >
      ✓
    </button>
  );
}

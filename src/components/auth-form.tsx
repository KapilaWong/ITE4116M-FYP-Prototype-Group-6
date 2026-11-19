"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PixelButton, PixelInput, PixelPanel } from "@/components/ui/pixel";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    const body =
      mode === "login"
        ? {
            identifier: String(data.get("identifier") ?? ""),
            password: String(data.get("password") ?? ""),
          }
        : {
            username: String(data.get("username") ?? ""),
            email: String(data.get("email") ?? ""),
            displayName: String(data.get("displayName") ?? ""),
            password: String(data.get("password") ?? ""),
            asGm: data.get("asGm") === "on",
          };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error ?? "Something went wrong");
        return;
      }

      router.push("/hall");
      router.refresh();
    } catch {
      setError("The tavern door is stuck. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-5xl items-center px-4 py-10">
      <div className="grid w-full gap-8 md:grid-cols-[1fr_420px]">
        <div className="hidden md:block">
          <p className="display text-[9px] uppercase tracking-[0.25em] text-accent-dim">
            {mode === "login" ? "The door is warded" : "A new name in the ledger"}
          </p>
          <h1 className="display mt-4 text-[28px] leading-[1.6] text-ink">
            {mode === "login" ? (
              <>
                Speak the
                <br />
                <span className="text-accent">passphrase.</span>
              </>
            ) : (
              <>
                Carve your
                <br />
                <span className="text-accent">name.</span>
              </>
            )}
          </h1>
          <p className="mt-4 max-w-sm text-[19px] leading-relaxed text-[#5f4e38]">
            {mode === "login"
              ? "Your characters, campaigns and table seats are waiting where you left them."
              : "One account holds your characters, your tables and the campaign ledger. No email confirmation, no fuss."}
          </p>

          <div className="mt-8 space-y-3 border-l-2 border-line pl-4">
            <p className="text-[17px] text-[#7a6547]">
              <span className="text-accent">→</span> Passwords hashed with bcrypt
            </p>
            <p className="text-[17px] text-[#7a6547]">
              <span className="text-accent">→</span> Seven-day signed session cookie
            </p>
            <p className="text-[17px] text-[#7a6547]">
              <span className="text-accent">→</span> Role-based table permissions
            </p>
          </div>
        </div>

        <PixelPanel tone="torch" className="p-5">
          <h2 className="display text-[13px] text-ink">
            {mode === "login" ? "Sign in" : "Create account"}
          </h2>
          <p className="mt-2 text-[16px] text-[#7a6547]">
            {mode === "login" ? "Use your username or email." : "You can host tables right away."}
          </p>

          <form onSubmit={onSubmit} className="mt-5 space-y-3">
            {mode === "login" ? (
              <PixelInput
                label="Username or email"
                name="identifier"
                autoComplete="username"
                required
                autoFocus
              />
            ) : (
              <>
                <PixelInput
                  label="Display name"
                  name="displayName"
                  placeholder="Vale of the Lantern"
                  autoComplete="nickname"
                  required
                  autoFocus
                />
                <PixelInput
                  label="Username"
                  name="username"
                  placeholder="vale"
                  autoComplete="username"
                  pattern="[a-zA-Z0-9_]{3,20}"
                  title="3-20 letters, numbers or underscore"
                  required
                />
                <PixelInput
                  label="Email"
                  name="email"
                  type="email"
                  placeholder="vale@example.com"
                  autoComplete="email"
                  required
                />
              </>
            )}

            <PixelInput
              label="Password"
              name="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={mode === "register" ? 8 : undefined}
              required
            />

            {mode === "register" && (
              <label className="flex cursor-pointer items-start gap-2 border-2 border-line bg-paper-2 p-3">
                <input type="checkbox" name="asGm" className="mt-1 accent-[#ffc857]" />
                <span className="text-[16px] leading-snug text-[#4e3d2a]">
                  I plan to <span className="text-accent">host</span> tables (GM role)
                </span>
              </label>
            )}

            {error && (
              <p className="border-l-2 border-blood bg-blood/10 px-3 py-2 text-[16px] text-[#b42318]">
                {error}
              </p>
            )}

            <PixelButton type="submit" disabled={busy} className="w-full">
              {busy ? "Working…" : mode === "login" ? "Enter the hall" : "Forge account"}
            </PixelButton>
          </form>

          <p className="mt-4 text-center text-[16px] text-[#7a6547]">
            {mode === "login" ? "No account yet? " : "Already sworn in? "}
            <Link href={mode === "login" ? "/register" : "/login"} className="link-underline text-accent">
              {mode === "login" ? "Create one" : "Sign in"}
            </Link>
          </p>
        </PixelPanel>
      </div>
    </div>
  );
}

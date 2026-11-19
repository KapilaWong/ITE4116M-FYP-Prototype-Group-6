"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, PixelBadge } from "@/components/ui/pixel";
import { cn } from "@/lib/utils";

type NavUser = {
  displayName: string;
  username: string;
  role: string;
  color: string;
} | null;

const links = [
  { href: "/hall", label: "Guild Hall" },
  { href: "/characters", label: "Characters" },
  { href: "/campaigns", label: "Campaigns" },
];

export function SiteNav({ user }: { user: NavUser }) {
  const pathname = usePathname();

  // The table uses the full viewport; its own header carries the room controls.
  if (pathname.startsWith("/room/")) return null;

  return (
    <header className="sticky top-0 z-50 border-b-2 border-line bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="group flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center border-2 border-ink-950 bg-sun text-[10px] text-ink-950 shadow-[2px_2px_0_#08060f]">
            ◈
          </span>
          <span className="font-pixel text-[12px] text-parchment transition-colors group-hover:text-accent">
            PIXEL<span className="text-accent">VTT</span>
          </span>
        </Link>

        {user && (
          <nav className="ml-2 hidden items-center gap-1 md:flex">
            {links.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "display border-2 border-transparent px-3 py-2 text-[10px] uppercase tracking-wider transition-colors",
                    active
                      ? "border-line bg-paper-2 text-accent"
                      : "text-[#7a6547] hover:border-line hover:text-ink",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden items-center gap-2 sm:flex">
                <Avatar name={user.displayName} color={user.color} size={28} />
                <div className="leading-none">
                  <p className="text-[15px] text-ink">{user.displayName}</p>
                  <p className="display mt-1 text-[8px] uppercase tracking-widest text-accent-dim">
                    {user.role}
                  </p>
                </div>
              </div>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="pixel-btn pixel-btn--ghost pixel-btn--sm"
                  title="Sign out"
                >
                  Leave
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="pixel-btn pixel-btn--ghost pixel-btn--sm">
                Sign in
              </Link>
              <Link href="/register" className="pixel-btn pixel-btn--sm hidden sm:inline-flex">
                Join
              </Link>
            </>
          )}
          <PixelBadge tone="dim" className="hidden lg:inline-flex">
            v0.1
          </PixelBadge>
        </div>
      </div>
    </header>
  );
}

import type { Metadata } from "next";
import { Press_Start_2P, VT323, Pixelify_Sans } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { SiteNav } from "@/components/site-nav";

const press = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press",
  display: "swap",
});

const pixelify = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-pixelify",
  display: "swap",
});

const vt = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pixel VTT — Adventure Tabletop",
  description:
    "A web-based virtual tabletop for TRPGs and tabletop nights, wrapped in an adventure pixel theme.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${press.variable} ${vt.variable} ${pixelify.variable}`}>
      <body>
        <SiteNav
          user={
            user
              ? {
                  displayName: user.displayName,
                  username: user.username,
                  role: user.role,
                  color: user.avatarColor,
                }
              : null
          }
        />
        <main className="min-h-[calc(100vh-64px)]">{children}</main>
      </body>
    </html>
  );
}

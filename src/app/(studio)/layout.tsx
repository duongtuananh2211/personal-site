import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Nunito } from "next/font/google";
import Script from "next/script";
import { profile } from "@/content/profile";
import { siteUrl } from "@/lib/site";

// Root layout riêng cho trang chủ kiểu agent (/) và trang hồ sơ kính mờ (/profile).
// Tách khỏi (main) để CSS của hai giao diện không đè lên nhau.

const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SRC ?? "https://cloud.umami.is/script.js";

// Chữ của trang hồ sơ kính mờ.
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "vietnamese"], display: "swap" });
// Chữ giao diện của khung agent.
const ui = Be_Vietnam_Pro({
  variable: "--font-ui",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
});
// Chữ đơn cách cho tên file, lệnh và log.
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin", "vietnamese"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${profile.name} — ${profile.title}`,
    template: `%s — ${profile.name}`,
  },
  description: profile.summary,
  openGraph: {
    title: `${profile.name} — ${profile.title}`,
    description: profile.summary,
    type: "website",
    locale: "vi_VN",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function StudioRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${nunito.variable} ${ui.variable} ${mono.variable}`}>
      <body>
        {children}
        {umamiId && <Script src={umamiSrc} data-website-id={umamiId} strategy="afterInteractive" />}
      </body>
    </html>
  );
}

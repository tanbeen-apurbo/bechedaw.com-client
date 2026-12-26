import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DM_Sans, Sora } from "next/font/google";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { AiAssistant } from "@/components/layout/ai-assistant";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-sora",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Bechedaw.com — Buy & Sell in Your Community",
    template: "%s · Bechedaw.com",
  },
  description:
    "Bechedaw.com is a community buy and sell marketplace in Bangladesh. Discover approved listings, chat with Bechedaw Assistant, and check out securely with Stripe.",
  applicationName: "Bechedaw.com",
  keywords: ["Bechedaw", "marketplace", "buy and sell", "Bangladesh", "online shopping"],
};

export const viewport: Viewport = {
  themeColor: "#0a4635",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${dmSans.variable}`}>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased">
        <Providers>
          <a
            href="#main-content"
            className="sr-only z-[100] rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to main content
          </a>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
          </div>
          <AiAssistant />
        </Providers>
      </body>
    </html>
  );
}

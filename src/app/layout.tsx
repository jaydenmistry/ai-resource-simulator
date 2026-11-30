import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import SiteHeader from "@/components/shell/SiteHeader";
import MotionProvider from "@/components/ui/MotionProvider";
import "./globals.css";

// Only downloaded on devices without SF Pro: Apple devices match the system font first.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-inter", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "The Receipt · what AI costs",
  description:
    "Ask a real AI a question and see the electricity, water, and minerals behind the answer. Then decide how a Georgia town spends its compute.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f3ec" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per request so Next can stamp this request's CSP nonce on its scripts.
  await connection();
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-callout">
        <MotionProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-16 sm:pt-12">{children}</main>
          <footer className="px-4 pb-8 text-center text-footnote text-muted">
            AI for Humans final project · Jayden Mistry · Fall 2026
          </footer>
        </MotionProvider>
      </body>
    </html>
  );
}

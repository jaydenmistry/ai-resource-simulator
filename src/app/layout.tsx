import type { Metadata, Viewport } from "next";
import SiteHeader from "@/components/shell/SiteHeader";
import MotionProvider from "@/components/ui/MotionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Receipt — what AI costs",
  description:
    "Ask a real AI a question and see the electricity, water, and minerals behind the answer. Then decide how a Georgia town spends its compute.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f3ec" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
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

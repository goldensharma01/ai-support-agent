import type { Metadata, Viewport } from "next";
import {
  ConditionalSiteFooter,
  ConditionalSiteHeader,
} from "@/components/conditional-site-header";
import { LazySupportChatWidget } from "@/components/lazy-support-chat-widget";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "SupportAI — Intelligent customer support",
  description:
    "AI-powered answers, smart tickets, and real-time insights — RAG on your docs, Next.js, Supabase.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f9fafb] font-sans text-zinc-900 antialiased">
        <ConditionalSiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <ConditionalSiteFooter>
          <SiteFooter />
        </ConditionalSiteFooter>
        <LazySupportChatWidget />
      </body>
    </html>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type NavItem = {
  href: string;
  label: string;
  badge?: string;
};

const mainNav: NavItem[] = [
  { href: "#admin-dashboard", label: "Dashboard" },
  { href: "#admin-analytics", label: "Analytics" },
  { href: "#admin-tickets", label: "Tickets" },
  { href: "#admin-conversations", label: "Conversations" },
];

const knowledgeNav: NavItem[] = [
  { href: "#admin-knowledge", label: "Knowledge base" },
];

const bottomNav: NavItem[] = [
  { href: "#admin-settings", label: "Settings & integrations" },
];

function NavIcon({ name }: { name: string }) {
  const common = "h-5 w-5 shrink-0";
  switch (name) {
    case "dashboard":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zM14 13a1 1 0 011-1h4a1 1 0 011 1v6a1 1 0 01-1 1h-4a1 1 0 01-1-1v-6z" />
        </svg>
      );
    case "tickets":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
        </svg>
      );
    case "chat":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      );
    case "book":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case "chart":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case "gear":
      return (
        <svg className={common} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return <span className={common} />;
  }
}

function iconFor(href: string) {
  if (href.includes("dashboard")) return "dashboard";
  if (href.includes("tickets")) return "tickets";
  if (href.includes("conversations")) return "chat";
  if (href.includes("knowledge")) return "book";
  if (href.includes("analytics")) return "chart";
  return "gear";
}

function SidebarLink({
  item,
  activeHash,
  onNavigate,
}: {
  item: NavItem;
  activeHash: string;
  onNavigate?: () => void;
}) {
  const reallyActive = activeHash === item.href;

  return (
    <a
      href={item.href}
      onClick={onNavigate}
      className={`flex items-center gap-3.5 rounded-2xl px-4 py-3 text-[15px] font-semibold transition ${
        reallyActive
          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-900/40"
          : "text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100"
      }`}
    >
      <NavIcon name={iconFor(item.href)} />
      {item.label}
      {item.badge ? (
        <span className="ml-auto rounded-full bg-zinc-700 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
          {item.badge}
        </span>
      ) : null}
    </a>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hash, setHash] = useState(() =>
    typeof window === "undefined" ? "" : window.location.hash || "#admin-dashboard",
  );

  const syncHash = useCallback(() => {
    if (typeof window === "undefined") return;
    setHash(window.location.hash || "#admin-dashboard");
  }, []);

  useEffect(() => {
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [syncHash]);

  const activeHash = hash || "#admin-dashboard";
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  return (
    <div className="flex h-screen overflow-hidden bg-[#f5f7fb]">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close admin menu overlay"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-zinc-950/45 backdrop-blur-sm md:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-80 max-w-[86vw] flex-shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-gradient-to-b from-zinc-950 via-indigo-950 to-zinc-950 text-white shadow-2xl shadow-indigo-950/20 transition-transform duration-200 md:sticky md:top-0 md:z-auto md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-24 items-center gap-4 border-b border-white/10 px-6">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-indigo-700 shadow-lg shadow-black/20">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </span>
          <div>
            <p className="text-base font-bold tracking-tight text-white">SupportAI</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-indigo-100/55">Admin workspace</p>
          </div>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto p-4">
          <div>
            <p className="mb-2 px-4 text-[11px] font-bold uppercase tracking-wider text-indigo-100/45">
              Main
            </p>
            <div className="space-y-1">
              {mainNav.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  activeHash={activeHash}
                  onNavigate={closeSidebar}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 px-4 text-[11px] font-bold uppercase tracking-wider text-indigo-100/45">
              Knowledge
            </p>
            <div className="space-y-1">
              {knowledgeNav.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  activeHash={activeHash}
                  onNavigate={closeSidebar}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 px-4 text-[11px] font-bold uppercase tracking-wider text-indigo-100/45">
              More
            </p>
            <div className="space-y-1">
              {bottomNav.map((item) => (
                <SidebarLink
                  key={item.href}
                  item={item}
                  activeHash={activeHash}
                  onNavigate={closeSidebar}
                />
              ))}
            </div>
          </div>
        </nav>

        <div className="border-t border-white/10 p-5">
          <Link
            href="/"
            className="flex items-center justify-center rounded-2xl border border-white/15 bg-white/10 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            ← Back to website
          </Link>
        </div>
      </aside>

      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 shadow-sm md:hidden">
          <button
            type="button"
            aria-label="Open admin menu"
            onClick={() => setSidebarOpen(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-sm"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <span className="text-sm font-bold text-zinc-900">SupportAI</span>
          <Link href="/" className="text-xs font-medium text-indigo-600">
            Home
          </Link>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2 md:hidden">
          {[...mainNav, ...knowledgeNav, ...bottomNav].map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={closeSidebar}
              className="shrink-0 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700"
            >
              {item.label}
            </a>
          ))}
        </div>

        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 px-4 py-3 shadow-sm backdrop-blur-xl sm:px-8 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-900 sm:text-2xl">
                Dashboard
              </h1>
              <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm">
                SupportAI — conversations, tickets, and knowledge
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-zinc-500 sm:inline">
                {new Intl.DateTimeFormat("en-IN", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                }).format(new Date())}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                AD
              </span>
            </div>
          </div>
        </header>

        <div className="min-w-0 flex-1 space-y-6 p-3 sm:space-y-8 sm:p-6 xl:p-8">{children}</div>
      </div>
    </div>
  );
}

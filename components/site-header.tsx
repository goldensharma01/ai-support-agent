"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/#features", label: "Features" },
  { href: "/#support-chat-embed", label: "Support" },
] as const;

function LogoMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-900/20 sm:h-11 sm:w-11">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-indigo-100/70 bg-white/80 px-2 py-2 shadow-sm shadow-indigo-950/[0.05] backdrop-blur-xl sm:px-3 sm:py-3">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 rounded-[1.2rem] border border-indigo-200/80 bg-white/95 px-3 py-2 text-zinc-950 shadow-[0_18px_45px_-32px_rgba(49,46,129,0.50)] ring-1 ring-white sm:gap-3 sm:rounded-[1.4rem] sm:px-5 lg:flex-nowrap">
        <Link href="/" className="group flex min-w-0 items-center gap-2 font-semibold tracking-tight text-zinc-950 sm:gap-3">
          <LogoMark />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-sm sm:text-base">
              Support<span className="text-indigo-600">AI</span>
            </span>
            <span className="hidden text-[11px] font-semibold text-zinc-500 sm:inline">
              Customer support automation
            </span>
          </span>
        </Link>

        <nav className="order-3 flex w-full items-center justify-start overflow-x-auto rounded-2xl border border-indigo-100 bg-indigo-50/70 p-1 shadow-inner shadow-indigo-950/[0.03] sm:justify-center md:order-none md:w-auto">
          {links.map(({ href, label }) => {
            const active =
              href === "/" ? pathname === "/" || pathname === "" : false;
            return (
              <Link
                key={href}
                href={href}
                className={`shrink-0 rounded-xl px-3 py-2 text-sm font-semibold transition sm:px-3.5 ${
                  active
                    ? "bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-100"
                    : "text-zinc-600 hover:bg-white/80 hover:text-zinc-950"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1 rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 lg:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_5px_rgba(16,185,129,0.14)]" />
            Online
          </div>
          <Link
            href="/admin/login"
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-900/20 transition hover:-translate-y-0.5 hover:bg-indigo-700 sm:px-4 sm:text-sm"
          >
            Admin Login
          </Link>
          <Link
            href="/#support-chat-embed"
            className="hidden rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-bold text-indigo-700 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-100 sm:inline-flex"
          >
            Live chat
          </Link>
        </div>
      </div>
    </header>
  );
}

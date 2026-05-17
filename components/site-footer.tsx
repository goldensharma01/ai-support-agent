const socialLinks = [
  {
    href: "https://www.linkedin.com",
    label: "LinkedIn",
    path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 6.5A2.5 2.5 0 1 0 4 1.5a2.5 2.5 0 0 0 0 5z",
  },
  {
    href: "https://x.com",
    label: "X",
    path: "M4 4h4.6l4.1 5.7L17.8 4H21l-6.8 7.6L22 22h-4.6l-4.8-6.5L6.8 22H3.5l7.6-8.6L4 4zm3.1 2 11.3 14h.8L7.9 6h-.8z",
  },
  {
    href: "https://www.instagram.com",
    label: "Instagram",
    path: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 6.2A3.8 3.8 0 1 0 12 15.8a3.8 3.8 0 0 0 0-7.6zM18 6.5a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z",
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mx-auto mb-6 mt-8 w-full max-w-6xl px-3 sm:mb-8 sm:mt-10 sm:px-6">
      <div className="overflow-hidden rounded-[1.5rem] border border-indigo-200/80 bg-gradient-to-br from-white via-slate-50 to-indigo-50 p-5 text-zinc-950 shadow-[0_24px_70px_-42px_rgba(49,46,129,0.48)] ring-1 ring-white sm:rounded-[2rem] sm:p-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-indigo-600">
              SupportAI
            </p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-600">
              Faster answers, smarter tickets, and a cleaner customer support workflow.
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-center gap-2">
            {socialLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                aria-label={item.label}
                title={item.label}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-700 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d={item.path} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

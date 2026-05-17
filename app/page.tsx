import { HomeActivityTracker } from "@/components/home-activity-tracker";
import { uiBadge, uiPageBg } from "@/lib/ui";

const features = [
  {
    title: "AI-powered answers",
    body: "Your knowledge base + RAG — grounded replies with citations, fewer hallucinations.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    tone: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  },
  {
    title: "Smart ticket creation",
    body: "When the model is unsure, escalate to a ticket so your team can follow up with context.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
      </svg>
    ),
    tone: "bg-violet-50 text-violet-600 ring-violet-100",
  },
  {
    title: "Real-time insights",
    body: "Team dashboard for volume, resolution, and knowledge coverage — built for clear decisions.",
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
      </svg>
    ),
    tone: "bg-zinc-100 text-zinc-700 ring-zinc-200",
  },
];

export default function Home() {
  return (
    <div className={`${uiPageBg} flex flex-col`}>
      <HomeActivityTracker />
      <main className="relative mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-12 lg:py-16">
        <section className="relative overflow-hidden rounded-[1.5rem] border border-indigo-200/80 bg-white shadow-[0_28px_80px_-42px_rgba(49,46,129,0.50)] ring-1 ring-white sm:rounded-[2rem]">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(99,102,241,0.10),transparent_34%),radial-gradient(circle_at_86%_20%,rgba(99,102,241,0.10),transparent_34%)]" />
          <div className="relative grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-12">
            <div className="text-center lg:text-left">
              <span className={uiBadge}>● AI-powered support · 24/7</span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl sm:leading-[1.04] lg:text-6xl lg:leading-[1.02]">
                Smart Support
                <br />
                <span className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Powered by AI Automation
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg lg:mx-0">
                Automate customer conversations, resolve tickets instantly, and provide 24/7
                intelligent assistance with AI trained specifically for your business.
              </p>
              <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                <a
                  href="#support-chat-embed"
                  className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-3 text-base font-black text-white shadow-xl shadow-indigo-900/20 transition hover:-translate-y-0.5 hover:shadow-indigo-900/30"
                >
                  Start Chat
                </a>
                <a
                  href="/admin/login"
                  className="inline-flex items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-3 text-base font-bold text-zinc-800 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  Admin Login
                </a>
              </div>
            </div>

            <div className="relative flex justify-center lg:justify-end" aria-hidden>
              <div className="relative aspect-square w-full max-w-[min(100%,300px)] sm:max-w-[min(100%,360px)]">
                <div className="absolute inset-0 rounded-[2rem] border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-slate-50 shadow-inner ring-1 ring-white" />
                <div className="absolute inset-4 flex flex-col items-center justify-center rounded-3xl border border-white bg-white/95 text-zinc-950 shadow-[0_40px_80px_-45px_rgba(79,70,229,0.50)] ring-1 ring-indigo-50 sm:inset-6">
                  <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-xl shadow-indigo-900/20 sm:h-28 sm:w-28">
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="12" cy="8" r="3" />
                      <path d="M6 20v-1a4 4 0 014-4h4a4 4 0 014 4v1" />
                    </svg>
                  </div>
                  <p className="mt-4 text-center text-sm font-semibold text-zinc-900">SupportAI assistant</p>
                  <p className="mt-1 text-center text-xs text-zinc-500">Instant answers powered by your docs</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mt-8 scroll-mt-24 rounded-[1.5rem] border border-indigo-200/80 bg-white p-5 shadow-[0_24px_70px_-44px_rgba(49,46,129,0.46)] ring-1 ring-white sm:mt-10 sm:rounded-[2rem] sm:p-8">
          <h2 className="text-center text-2xl font-bold text-zinc-900 sm:text-3xl">
            Everything in one flow
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-zinc-600">
            From first question to ticket and automation — fewer tabs, clearer outcomes.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-[0_18px_45px_-34px_rgba(49,46,129,0.35)] transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-[0_22px_55px_-34px_rgba(49,46,129,0.46)]"
              >
                <div className={`inline-flex rounded-xl p-3 ring-1 ${f.tone}`}>
                  {f.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold text-zinc-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="support-chat-embed" className="mt-8 scroll-mt-24 rounded-[1.5rem] border border-indigo-200/80 bg-gradient-to-br from-white via-slate-50 to-indigo-50/80 p-3 shadow-[0_28px_80px_-42px_rgba(49,46,129,0.52)] ring-1 ring-white sm:mt-10 sm:rounded-[2rem] sm:p-5">
          <div id="support-chat-embed-root" className="min-h-[560px] w-full sm:min-h-[500px]" />
        </section>

        <section
          id="pricing"
          className="mt-8 scroll-mt-24 overflow-hidden rounded-[1.5rem] border border-indigo-200/80 bg-white shadow-[0_28px_80px_-42px_rgba(49,46,129,0.50)] ring-1 ring-white sm:mt-10 sm:rounded-[2rem]"
        >
          <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
            <div className="border-b border-indigo-100 bg-gradient-to-br from-white via-indigo-50/70 to-slate-50 p-7 text-zinc-950 sm:p-10 lg:border-b-0 lg:border-r">
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-indigo-600">
                Support command card
              </p>
              <h2 className="mt-4 max-w-md text-3xl font-bold tracking-tight sm:text-4xl">
                Launch support without making customers wait.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-zinc-600">
                A polished chat entry point, instant AI answers, and a clean handoff when human
                follow-up is needed.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#support-chat-embed"
                  className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-900/20 transition hover:-translate-y-0.5 hover:bg-indigo-700"
                >
                  Start live chat
                </a>
                <a
                  href="/admin/login"
                  className="rounded-2xl border border-indigo-100 bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-indigo-50"
                >
                  Admin login
                </a>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  { label: "Availability", value: "24/7", detail: "Always ready" },
                  { label: "Escalation", value: "1 click", detail: "Ticket handoff" },
                  { label: "Answers", value: "AI", detail: "Knowledge based" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-3xl border border-zinc-200 bg-zinc-50 p-5 shadow-sm"
                  >
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">
                      {item.label}
                    </p>
                    <p className="mt-3 text-3xl font-black tracking-tight text-zinc-950">
                      {item.value}
                    </p>
                    <p className="mt-1 text-sm font-medium text-zinc-600">{item.detail}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-3xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/70 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-indigo-950">Customer conversation flow</p>
                    <p className="mt-1 text-sm leading-6 text-indigo-900/70">
                      Chat starts, AI responds, and complex issues move into a support ticket with
                      context attached.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-emerald-700 shadow-sm">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    Live ready
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}

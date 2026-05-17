"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { uiCode } from "@/lib/ui";

const TABS = [
  "Flow",
  "Tech Stack",
  "Build Plan",
  "File Structure",
  "Code Snippets",
  "User Journey",
  "What you will learn",
] as const;

type Tab = (typeof TABS)[number];

export function ProjectLearningTabs() {
  const [tab, setTab] = useState<Tab>("Flow");

  return (
    <UiPanel className="!p-0">
      <div className="scrollbar-thin flex gap-1 overflow-x-auto border-b border-zinc-100/90 bg-zinc-50/50 px-2 py-2 dark:border-zinc-800 dark:bg-zinc-950/40 sm:px-3">
        {TABS.map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-gradient-to-b from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-900/20"
                  : "text-zinc-600 hover:bg-white/90 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>
      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        {tab === "Flow" ? <FlowPanel /> : null}
        {tab === "Tech Stack" ? <TechStackPanel /> : null}
        {tab === "Build Plan" ? <BuildPlanPanel /> : null}
        {tab === "File Structure" ? <FileStructurePanel /> : null}
        {tab === "Code Snippets" ? <SnippetsPanel /> : null}
        {tab === "User Journey" ? <JourneyPanel /> : null}
        {tab === "What you will learn" ? <LearnPanel /> : null}
      </div>
    </UiPanel>
  );
}

function FlowPanel() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
        End-to-end flow
      </p>
      <ol className="space-y-3">
        <FlowStep n={1} title="User opens website">
          Landing + floating <strong className="text-zinc-900 dark:text-white">chat widget</strong>{" "}
          (bottom-right).
        </FlowStep>
        <FlowStep n={2} title="Chat widget opens">
          The user submits a question into the chat interface.
        </FlowStep>
        <FlowStep n={3} title="AI documents search (RAG)">
          Query embed → Supabase{" "}
          <code className={uiCode}>pgvector</code> match → grounded answer + citations.
        </FlowStep>
        <FlowStep n={4} title="Answer found?">
          <span className="text-emerald-700 dark:text-emerald-400">Yes</span> → immediate
          answer + sources.
          <br />
          <span className="text-amber-700 dark:text-amber-400">No / escalate</span>{" "}
          → <strong className="text-zinc-900 dark:text-white">Create support ticket</strong>{" "}
          (transcript attached).
        </FlowStep>
        <FlowStep n={5} title="n8n automation">
          <code className={uiCode}>N8N_WEBHOOK_URL</code> par event (e.g.{" "}
          <code className={uiCode}>ticket.created</code>) — workflow: email summary,
          Slack, CRM.
        </FlowStep>
        <FlowStep n={6} title="Admin dashboard">
          <Link
            className="font-semibold text-violet-600 underline decoration-violet-300 underline-offset-2 hover:text-violet-700 dark:text-violet-400"
            href="/admin"
          >
            /admin
          </Link>{" "}
          par queue, analytics, ingest, tickets, automation test.
        </FlowStep>
      </ol>
    </div>
  );
}

function FlowStep({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 text-xs font-bold text-white shadow-md dark:from-zinc-600 dark:to-zinc-800">
        {n}
      </span>
      <div>
        <p className="font-semibold text-zinc-900 dark:text-white">{title}</p>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">{children}</p>
      </div>
    </li>
  );
}

function TechStackPanel() {
  const items = [
    { label: "Framework", value: "Next.js 16 (App Router) + React 19" },
    { label: "UI", value: "Tailwind CSS 4" },
    { label: "Database", value: "Supabase Postgres + pgvector + RLS" },
    { label: "Auth", value: "Supabase Auth (middleware session refresh)" },
    { label: "AI / RAG", value: "OpenAI embeddings + chat; LangChain deps" },
    { label: "Automation", value: "n8n webhooks (outbound from API routes)" },
    { label: "Deploy", value: "Vercel + Supabase cloud" },
  ];
  return (
    <ul className="space-y-2 text-sm">
      {items.map((row) => (
        <li
          key={row.label}
          className="flex flex-col gap-0.5 rounded-xl border border-zinc-100 bg-zinc-50/50 px-4 py-3 sm:flex-row sm:justify-between dark:border-zinc-800 dark:bg-zinc-950/40"
        >
          <span className="font-semibold text-zinc-900 dark:text-white">
            {row.label}
          </span>
          <span className="text-zinc-600 dark:text-zinc-400">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

function BuildPlanPanel() {
  const rows = [
    "1. Next.js + Supabase + env + health",
    "2. Ingestion: chunk + embed → knowledge_chunks",
    "3. RAG: match_knowledge_chunks + grounded chat",
    "4. Tickets + messages + status/assignee",
    "5. Admin: analytics + queue + HITL KB draft",
    "6. n8n: lifecycle webhooks + test ping",
    "7. Vercel: connect repo, env vars, deploy",
  ];
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      {rows.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ol>
  );
}

function FileStructurePanel() {
  const tree = `ai-support-agent/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                 # Landing + learning tabs
│   ├── admin/page.tsx           # Admin dashboard
│   ├── globals.css
│   └── api/
│       ├── health/route.ts
│       ├── ingest/route.ts
│       ├── chat/route.ts
│       ├── knowledge/sources/route.ts
│       ├── analytics/overview/route.ts
│       ├── automation/n8n-test/route.ts
│       └── tickets/...          # CRUD + suggest-reply
├── components/                  # UI widgets + panels
├── lib/
│   ├── rag/grounded-answer.ts
│   ├── embeddings/, supabase/, n8n.ts, chunking.ts, ...
├── middleware.ts
├── supabase/migrations/         # SQL (vector, RAG, tickets)
└── .env.example`;
  return (
    <pre className="max-h-[420px] overflow-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 text-xs leading-relaxed text-emerald-100/90 dark:border-zinc-700">
      {tree}
    </pre>
  );
}

function SnippetsPanel() {
  return (
    <div className="space-y-6 text-sm">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          .env.local (core)
        </p>
        <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 text-xs text-emerald-100/90 dark:border-zinc-700">
          {`OPENAI_API_KEY=sk-...
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
INGEST_API_SECRET=change-me
N8N_WEBHOOK_URL=https://n8n.../webhook/...
N8N_WEBHOOK_SECRET=optional`}
        </pre>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          RAG chat (fetch)
        </p>
        <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 text-xs text-emerald-100/90 dark:border-zinc-700">
          {`const res = await fetch("/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(secret ? { "x-ingest-secret": secret } : {}),
  },
  body: JSON.stringify({ query: "Refund policy?" }),
});
const { answer, citations } = await res.json();`}
        </pre>
      </div>
    </div>
  );
}

function JourneyPanel() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
      <p>
        <strong className="text-zinc-900 dark:text-white">Visitor</strong> opens the site,
        clicks the chat icon, and submits a question.
      </p>
      <p>
        <strong className="text-zinc-900 dark:text-white">System</strong> searches documents with RAG and returns an answer with citations.
      </p>
      <p>
        <strong className="text-zinc-900 dark:text-white">Escalation</strong>{" "}
        ticket → Supabase + n8n webhook → email/Slack (n8n flow).
      </p>
      <p>
        <strong className="text-zinc-900 dark:text-white">Admin</strong>{" "}
        <Link
          href="/admin"
          className="font-semibold text-violet-600 underline decoration-violet-300 underline-offset-2 dark:text-violet-400"
        >
          /admin
        </Link>{" "}
        par operations.
      </p>
    </div>
  );
}

function LearnPanel() {
  const items = [
    "AI agents / tool-style flows (RAG + escalation)",
    "RAG chatbot (retrieval + grounded generation)",
    "Next.js App Router + API routes",
    "Supabase DB + Auth wiring (SSR clients)",
    "n8n automation (webhook-driven)",
    "Vector embeddings (pgvector + match RPC)",
    "Admin dashboard patterns (queue + analytics)",
    "Vercel production deploy (env + migrations)",
  ];
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((t) => (
        <li
          key={t}
          className="flex items-start gap-2 rounded-xl border border-emerald-200/60 bg-gradient-to-br from-emerald-50/90 to-teal-50/50 px-3 py-2.5 text-sm text-emerald-950 shadow-sm dark:border-emerald-900/40 dark:from-emerald-950/40 dark:to-teal-950/20 dark:text-emerald-100"
        >
          <span className="mt-0.5 text-emerald-600 dark:text-emerald-400">✓</span>
          {t}
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnSecondary, uiLabel } from "@/lib/ui";

type Activity = {
  totalVisitors: number;
  visitorsToday: number;
  totalQueries: number;
  queriesToday: number;
  answeredQueries: number;
  unansweredQueries: number;
  autoTicketsCreated: number;
  answerRatePercent: number;
  recentActivity: {
    id: string;
    event_type: string;
    query_text: string | null;
    answer_preview: string | null;
    ticket_id: string | null;
    page_path: string | null;
    created_at: string;
  }[];
  topQueries: { query: string; count: number }[];
};

type Overview = {
  ticketsByStatus: Record<string, number>;
  totalMessages: number;
  knowledgeSources: number;
  knowledgeChunks: number;
  recentTickets: {
    id: string;
    subject: string;
    status: string;
    priority: string;
    updated_at: string;
  }[];
  openQueue: {
    id: string;
    subject: string;
    status: string;
    priority: string;
    updated_at: string;
    requester_email?: string | null;
  }[];
  activity: Activity;
  analyticsReady: boolean;
};

function adminHeaders(): HeadersInit {
  return {};
}

function eventLabel(type: string) {
  switch (type) {
    case "page_visit":
      return "Homepage visit";
    case "chat_query":
      return "User search";
    case "chat_answered":
      return "AI answered";
    case "chat_unanswered":
      return "No answer";
    case "ticket_auto_created":
      return "Auto ticket";
    case "ticket_created":
      return "Ticket created";
    default:
      return type;
  }
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="min-w-0 rounded-3xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-900/5 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
        <div className="text-xs text-zinc-400">{sub}</div>
      </div>
      <p className="mt-3 text-2xl font-extrabold tabular-nums text-zinc-900 sm:text-3xl">{value}</p>
    </div>
  );
}

export function OpsDashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Overview | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics/overview", {
        cache: "no-store",
        headers: adminHeaders(),
      });
      const payload = await readResponseJson<Overview & { error?: string }>(res);
      if (!res.ok) {
        setError(payload.error ?? `HTTP ${res.status}`);
        setData(null);
        return;
      }
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 250);
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  const a = data?.activity;
  const openCount =
    (data?.ticketsByStatus.open ?? 0) + (data?.ticketsByStatus.pending ?? 0);

  return (
    <UiPanel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={uiLabel}>Live analytics</p>
          <h2 className="mt-1 text-xl font-bold text-zinc-900">
            Homepage &amp; chat activity
          </h2>
          <p className="mt-1 max-w-xl text-sm text-zinc-600">
            Monitor visitor traffic, query volume, answer coverage, and automatic ticket escalation
            all in a single dashboard.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className={`${uiBtnSecondary} h-10 px-4`}
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

      {data && !data.analyticsReady ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Analytics table missing — Supabase SQL Editor me{" "}
          <code className="font-mono text-xs">00005_support_analytics.sql</code> run karo.
        </p>
      ) : null}

      {a && data ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total visitors" value={a.totalVisitors} sub={`${a.visitorsToday} today`} />
            <StatCard label="Queries searched" value={a.totalQueries} sub={`${a.queriesToday} today`} />
            <StatCard
              label="AI answered"
              value={a.answeredQueries}
              sub={`${a.answerRatePercent}% success rate`}
            />
            <StatCard
              label="Auto tickets"
              value={a.autoTicketsCreated}
              sub={`${a.unansweredQueries} unanswered`}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase text-zinc-500">Open tickets</p>
              <p className="mt-1 text-2xl font-bold text-rose-600">{openCount}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase text-zinc-500">Knowledge docs</p>
              <p className="mt-1 text-2xl font-bold text-zinc-900">{data.knowledgeSources}</p>
              <p className="text-xs text-zinc-500">{data.knowledgeChunks} chunks</p>
            </div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase text-zinc-500">Ticket statuses</p>
              <p className="mt-1 text-sm text-zinc-700">
                open {data.ticketsByStatus.open ?? 0} · resolved{" "}
                {data.ticketsByStatus.resolved ?? 0}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className={uiLabel}>Popular searches</h3>
              <ul className="mt-3 min-w-0 divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white">
                {a.topQueries.length === 0 ? (
                  <li className="px-4 py-6 text-center text-sm text-zinc-500">
                    No search history available yet — try the chat on the homepage.
                  </li>
                ) : (
                  a.topQueries.map((q) => (
                    <li
                      key={q.query}
                      className="flex items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <span className="line-clamp-2 text-zinc-800">{q.query}</span>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {q.count}×
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div>
              <h3 className={uiLabel}>Open ticket queue</h3>
              <ul className="mt-3 max-h-64 min-w-0 divide-y divide-zinc-100 overflow-y-auto rounded-xl border border-zinc-200 bg-white">
                {data.openQueue.length === 0 ? (
                  <li className="px-4 py-6 text-center text-sm text-zinc-500">
                    There are no open tickets at the moment.
                  </li>
                ) : (
                  data.openQueue.map((t) => (
                    <li key={t.id} className="px-4 py-3 text-sm">
                      <p className="break-words font-semibold text-zinc-900">{t.subject}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {t.status} · {new Date(t.updated_at).toLocaleString()}
                      </p>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>

          <div className="mt-8">
            <h3 className={uiLabel}>Recent homepage activity</h3>
            <ul className="mt-3 divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-white">
              {a.recentActivity.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-zinc-500">
                  Activity log empty.
                </li>
              ) : (
                a.recentActivity.map((ev) => (
                  <li key={ev.id} className="px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
                        {eventLabel(ev.event_type)}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {new Date(ev.created_at).toLocaleString()}
                      </span>
                    </div>
                    {ev.query_text ? (
                      <p className="mt-1 break-words font-medium text-zinc-900">{ev.query_text}</p>
                    ) : null}
                    {ev.answer_preview && ev.event_type !== "page_visit" ? (
                      <p className="mt-1 line-clamp-2 text-xs text-zinc-500">
                        {ev.answer_preview}
                      </p>
                    ) : null}
                    {ev.ticket_id ? (
                      <p className="mt-1 break-all font-mono text-[10px] text-indigo-600">
                        Ticket: {ev.ticket_id}
                      </p>
                    ) : null}
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      ) : null}
    </UiPanel>
  );
}

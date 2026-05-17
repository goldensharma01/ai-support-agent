"use client";

import { useCallback, useEffect, useState } from "react";
import { readResponseJson } from "@/lib/read-response-json";

type Overview = {
  ticketsByStatus: Record<string, number>;
  knowledgeSources: number;
  knowledgeChunks: number;
  activity: {
    totalQueries: number;
    answeredQueries: number;
    unansweredQueries: number;
    answerRatePercent: number;
  };
};

function LiveCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: string;
}) {
  return (
    <div className={`rounded-3xl px-4 py-3 text-white shadow-lg ${tone}`}>
      <p className="text-xs uppercase tracking-[0.24em] text-white/65">{label}</p>
      <p className="mt-2 text-3xl font-black tabular-nums">{value}</p>
    </div>
  );
}

export function AdminLiveSummary() {
  const [data, setData] = useState<Overview | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/analytics/overview", { cache: "no-store" });
      const payload = await readResponseJson<Overview & { error?: string }>(res);
      if (res.ok) setData(payload);
    } catch {
      setData(null);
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

  const openTickets =
    (data?.ticketsByStatus.open ?? 0) + (data?.ticketsByStatus.pending ?? 0);

  return (
    <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
      <LiveCard label="Open tickets" value={openTickets} tone="bg-rose-600 shadow-rose-700/10" />
      <LiveCard
        label="Answer rate"
        value={`${data?.activity.answerRatePercent ?? 0}%`}
        tone="bg-indigo-700 shadow-indigo-700/10"
      />
      <LiveCard
        label="Queries"
        value={data?.activity.totalQueries ?? 0}
        tone="bg-violet-700 shadow-violet-700/10"
      />
      <LiveCard
        label="Knowledge"
        value={`${data?.knowledgeSources ?? 0}/${data?.knowledgeChunks ?? 0}`}
        tone="bg-emerald-700 shadow-emerald-700/10"
      />
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnSecondary, uiLabel } from "@/lib/ui";

type SourceRow = {
  id: string;
  title: string;
  created_at: string;
  metadata: Record<string, unknown> | null;
  chunkCount: number;
};

export function KnowledgeSources() {
  const [loading, setLoading] = useState(false);
  const [sources, setSources] = useState<SourceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/knowledge/sources", {
        cache: "no-store",
      });
      const payload = await readResponseJson<{
        sources?: SourceRow[];
        error?: string;
        setupRequired?: boolean;
      }>(res);
      if (!res.ok) {
        setError(payload.error ?? `HTTP ${res.status}`);
        setSetupRequired(Boolean(payload.setupRequired));
        setSources(null);
        return;
      }
      setSetupRequired(false);
      setSources(payload.sources ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      setSources(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 250);
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 45000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  return (
    <UiPanel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={uiLabel}>Knowledge base</p>
          <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
            Ingested sources
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            View the latest sources, upload batches, approved answers, and chunk counts.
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

      {setupRequired ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
          <p className="font-bold">Knowledge database setup required</p>
          <p className="mt-1 leading-6">
            Supabase SQL Editor me migrations run karo:
            <span className="font-mono text-xs"> 00001_enable_extensions.sql</span>,
            <span className="font-mono text-xs"> 00002_knowledge_ingestion.sql</span>,
            <span className="font-mono text-xs"> 00003_rag_match.sql</span>.
          </p>
        </div>
      ) : error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      {sources && sources.length === 0 && !error ? (
        <p className="mt-4 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-400">
          No sources yet — ingest karo.
        </p>
      ) : null}

      {sources && sources.length > 0 ? (
        <ul className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
          {sources.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm transition hover:bg-zinc-50/80 dark:hover:bg-zinc-900/40"
            >
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-50">
                  {s.title}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                  {s.id}
                </p>
              </div>
              <div className="text-right text-xs text-zinc-600 dark:text-zinc-400">
                <p className="font-medium text-emerald-700 dark:text-emerald-400">
                  {s.chunkCount} chunks
                </p>
                <p className="mt-0.5">
                  {new Date(s.created_at).toLocaleString()}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </UiPanel>
  );
}

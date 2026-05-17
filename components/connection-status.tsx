"use client";

import { useCallback, useState } from "react";
import { readResponseJson } from "@/lib/read-response-json";
import { UiPanel } from "@/components/ui-panel";
import { uiBtnPrimary, uiLabel } from "@/lib/ui";

type HealthPayload = {
  ok: boolean;
  checks: Record<string, boolean>;
  supabaseAuthReachable: boolean | null;
  message?: string;
};

export function ConnectionStatus() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        setError(`HTTP ${res.status}`);
        setData(null);
        return;
      }
      setData(await readResponseJson<HealthPayload>(res));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <UiPanel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={uiLabel}>System check</p>
          <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
            Connectivity & env
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Env checks + Supabase Auth health (no secrets exposed).
          </p>
        </div>
        <button
          type="button"
          onClick={runCheck}
          disabled={loading}
          className={`${uiBtnPrimary} h-10 px-5`}
        >
          {loading ? "Checking…" : "Run health check"}
        </button>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      {data ? (
        <div className="mt-5 space-y-4 text-sm">
          <p
            className={
              data.ok
                ? "font-semibold text-indigo-700 dark:text-indigo-400"
                : "font-semibold text-amber-700 dark:text-amber-400"
            }
          >
            {data.message}
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {Object.entries(data.checks).map(([key, ok]) => (
              <li
                key={key}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50/80 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50"
              >
                <span className="truncate font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  {key}
                </span>
                <span
                  className={
                    ok
                      ? "text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                      : "text-xs font-medium text-zinc-400"
                  }
                >
                  {ok ? "set" : "missing"}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-zinc-500 dark:text-zinc-500">
            Supabase Auth reachable:{" "}
            {data.supabaseAuthReachable === null
              ? "not tested"
              : data.supabaseAuthReachable
                ? "yes"
                : "no"}
          </p>
        </div>
      ) : null}
    </UiPanel>
  );
}

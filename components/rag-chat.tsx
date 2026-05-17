"use client";

import { useCallback, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnDark, uiCode, uiInput, uiLabel } from "@/lib/ui";

type Citation = {
  chunkId: string;
  sourceId: string;
  chunkIndex: number;
  sourceTitle: string;
  distance: number;
  excerpt: string;
};

type ChatResponse = {
  answer: string;
  citations: Citation[];
  model: string;
  matchCount: number;
};

export function RagChat() {
  const [query, setQuery] = useState("");
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ask = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (secret.trim()) {
        headers["x-ingest-secret"] = secret.trim();
      }
      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({ query }),
      });
      const payload = await readResponseJson<ChatResponse & { error?: string }>(
        res,
      );
      if (!res.ok) {
        setError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      setData({
        answer: payload.answer,
        citations: payload.citations ?? [],
        model: payload.model,
        matchCount: payload.matchCount,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }, [query, secret]);

  return (
    <UiPanel>
      <p className={uiLabel}>Conversations</p>
      <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
        Conversation tester
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Embed query → <code className={uiCode}>match_knowledge_chunks</code> →
        grounded answer + citations. Migration{" "}
        <code className={uiCode}>00003_rag_match.sql</code>.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label className={uiLabel}>Question</label>
          <textarea
            className={`${uiInput} mt-2 min-h-[100px] resize-y`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. What is your refund window?"
          />
        </div>
        <div>
          <label className={uiLabel}>
            API secret (if <code className={uiCode}>INGEST_API_SECRET</code>)
          </label>
          <input
            className={`${uiInput} mt-2`}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            type="password"
            autoComplete="off"
          />
        </div>
        <button
          type="button"
          onClick={() => void ask()}
          disabled={loading || !query.trim()}
          className={`${uiBtnDark} min-w-[120px]`}
        >
          {loading ? "Thinking…" : "Ask (RAG)"}
        </button>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      {data ? (
        <div className="mt-6 space-y-4">
          <div>
            <p className={uiLabel}>
              Answer · {data.model} · {data.matchCount} chunks
            </p>
            <div className="mt-2 whitespace-pre-wrap rounded-xl border border-zinc-200/90 bg-gradient-to-b from-zinc-50 to-white p-4 text-sm leading-relaxed text-zinc-900 dark:border-zinc-800 dark:from-zinc-950 dark:to-zinc-900/80 dark:text-zinc-100">
              {data.answer}
            </div>
          </div>
          {data.citations.length > 0 ? (
            <div>
              <p className={uiLabel}>Citations (lower d = closer)</p>
              <ul className="mt-2 space-y-2">
                {data.citations.map((c, i) => (
                  <li
                    key={c.chunkId}
                    className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950/50"
                  >
                    <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                      [#{i + 1}] {c.sourceTitle}{" "}
                      <span className="font-mono font-normal text-zinc-500">
                        · ch {c.chunkIndex} · d={c.distance.toFixed(4)}
                      </span>
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-400">
                      {c.excerpt}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </UiPanel>
  );
}

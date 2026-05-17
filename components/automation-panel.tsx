"use client";

import { useCallback, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnViolet, uiCode, uiInput, uiLabel } from "@/lib/ui";

function headersWithSecret(secret: string): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (secret.trim()) {
    h["x-ingest-secret"] = secret.trim();
  }
  return h;
}

export function AutomationPanel() {
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ping = useCallback(async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/automation/n8n-test", {
        method: "POST",
        headers: headersWithSecret(secret),
      });
      const payload = await readResponseJson<{
        ok?: boolean;
        skipped?: boolean;
        status?: number;
        error?: string;
      }>(res);
      if (!res.ok) {
        setError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      if (payload.skipped) {
        setResult("N8N_WEBHOOK_URL not set — nothing sent.");
        return;
      }
      setResult(
        payload.ok
          ? `Webhook OK (HTTP ${payload.status ?? "?"})`
          : (payload.error ?? "Failed"),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }, [secret]);

  return (
    <UiPanel>
      <p className={uiLabel}>Integrations</p>
      <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
        n8n automation
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Ticket lifecycle events POST to{" "}
        <code className={uiCode}>N8N_WEBHOOK_URL</code> (async). Optional{" "}
        <code className={uiCode}>x-n8n-webhook-secret</code> when{" "}
        <code className={uiCode}>N8N_WEBHOOK_SECRET</code> is set — email / Slack
        workflows n8n mein banao.
      </p>

      <div className="mt-5 space-y-3">
        <div>
          <label className={uiLabel}>
            API secret (if <code className={uiCode}>INGEST_API_SECRET</code> set)
          </label>
          <input
            className={`${uiInput} mt-2 max-w-md`}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            type="password"
            autoComplete="off"
          />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void ping()}
          className={uiBtnViolet}
        >
          {busy ? "Sending…" : "Send test webhook"}
        </button>
      </div>

      {error ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}
      {result ? (
        <p className="mt-4 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          {result}
        </p>
      ) : null}
    </UiPanel>
  );
}

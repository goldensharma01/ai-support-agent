"use client";

import { useCallback, useEffect, useState } from "react";
import { UiPanel } from "@/components/ui-panel";
import { readResponseJson } from "@/lib/read-response-json";
import { uiBtnSecondary, uiLabel } from "@/lib/ui";

type TicketRow = {
  id: string;
  subject: string;
  status: string;
  priority: string;
  assignee: string | null;
  requester_email: string | null;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  role: string;
  content: string;
  created_at: string;
  metadata?: Record<string, unknown> | null;
};

type SuggestCitation = {
  chunkId: string;
  sourceId: string;
  chunkIndex: number;
  sourceTitle: string;
  distance: number;
  excerpt: string;
};

const STATUSES = ["open", "pending", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high"] as const;
const MESSAGE_ROLES = ["user", "agent", "assistant", "system"] as const;

function adminHeaders(): HeadersInit {
  return {};
}

function statusBadgeClass(s: string) {
  switch (s) {
    case "open":
      return "bg-rose-50 text-rose-700";
    case "pending":
      return "bg-amber-50 text-amber-700";
    case "resolved":
      return "bg-emerald-50 text-emerald-700";
    case "closed":
      return "bg-zinc-100 text-zinc-700";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

export function TicketsPanel() {
  const [listLoading, setListLoading] = useState(false);
  const [tickets, setTickets] = useState<TicketRow[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<TicketRow | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);

  const [createSubject, setCreateSubject] = useState("");
  const [createPriority, setCreatePriority] =
    useState<(typeof PRIORITIES)[number]>("normal");
  const [createEmail, setCreateEmail] = useState("");
  const [createBody, setCreateBody] = useState("");
  const [createBusy, setCreateBusy] = useState(false);

  const [replyRole, setReplyRole] =
    useState<(typeof MESSAGE_ROLES)[number]>("agent");
  const [replyText, setReplyText] = useState("");
  const [saveReplyToKb, setSaveReplyToKb] = useState(true);
  const [replyBusy, setReplyBusy] = useState(false);

  const [editStatus, setEditStatus] =
    useState<(typeof STATUSES)[number]>("open");
  const [editAssignee, setEditAssignee] = useState("");
  const [patchBusy, setPatchBusy] = useState(false);

  const [suggestBusy, setSuggestBusy] = useState(false);
  const [suggestDraft, setSuggestDraft] = useState<string | null>(null);
  const [suggestCitations, setSuggestCitations] = useState<SuggestCitation[]>(
    [],
  );
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [postSuggestBusy, setPostSuggestBusy] = useState(false);

  const saveAnswerToKnowledge = useCallback(
    async (answer: string, source: string) => {
      const customerQuestion =
        messages.find((m) => m.role === "user")?.content ?? ticket?.subject ?? "";
      const text = [
        `Customer question:\n${customerQuestion}`,
        `Approved support answer:\n${answer}`,
      ].join("\n\n");

      await fetch("/api/ingest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({
          title: `Approved answer: ${ticket?.subject ?? "Support ticket"}`,
          text,
          sourceType: "admin_answer",
          fileName: source,
        }),
      });
    },
    [messages, ticket],
  );

  const selectTicket = useCallback((id: string) => {
    setSelectedId(id);
    setSuggestDraft(null);
    setSuggestCitations([]);
    setSuggestError(null);
  }, []);

  const loadTickets = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const res = await fetch("/api/tickets?limit=50", {
        cache: "no-store",
        headers: adminHeaders(),
      });
      const payload = await readResponseJson<{
        tickets?: TicketRow[];
        error?: string;
      }>(res);
      if (!res.ok) {
        setListError(payload.error ?? `HTTP ${res.status}`);
        setTickets(null);
        return;
      }
      setTickets(payload.tickets ?? []);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Request failed");
      setTickets(null);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void loadTickets(), 250);
    const timer = window.setInterval(() => {
      if (!document.hidden) void loadTickets();
    }, 30000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [loadTickets]);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        cache: "no-store",
        headers: adminHeaders(),
      });
      const payload = await readResponseJson<{
        ticket?: TicketRow & { metadata?: unknown };
        messages?: MessageRow[];
        error?: string;
      }>(res);
      if (!res.ok) {
        setDetailError(payload.error ?? `HTTP ${res.status}`);
        setTicket(null);
        setMessages([]);
        return;
      }
      if (payload.ticket) {
        const { metadata, ...rest } = payload.ticket;
        void metadata;
        setTicket(rest);
        setEditStatus(
          (STATUSES as readonly string[]).includes(payload.ticket.status)
            ? (payload.ticket.status as (typeof STATUSES)[number])
            : "open",
        );
        setEditAssignee(payload.ticket.assignee ?? "");
      }
      setMessages(payload.messages ?? []);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Request failed");
      setTicket(null);
      setMessages([]);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      const initial = window.setTimeout(() => void loadDetail(selectedId), 250);
      const timer = window.setInterval(() => {
        if (!document.hidden) void loadDetail(selectedId);
      }, 30000);
      return () => {
        window.clearTimeout(initial);
        window.clearInterval(timer);
      };
    }
  }, [selectedId, loadDetail]);

  const createTicket = useCallback(async () => {
    setCreateBusy(true);
    setListError(null);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({
          subject: createSubject,
          priority: createPriority,
          requesterEmail: createEmail.trim() || null,
          initialMessage: createBody.trim()
            ? { role: "user", content: createBody.trim() }
            : undefined,
        }),
      });
      const payload = await readResponseJson<{
        error?: string;
        ticket?: TicketRow;
      }>(res);
      if (!res.ok) {
        setListError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      setCreateSubject("");
      setCreateBody("");
      setCreateEmail("");
      await loadTickets();
      if (payload.ticket?.id) setSelectedId(payload.ticket.id);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setCreateBusy(false);
    }
  }, [createBody, createEmail, createPriority, createSubject, loadTickets]);

  const saveTicketMeta = useCallback(async () => {
    if (!selectedId) return;
    setPatchBusy(true);
    setDetailError(null);
    try {
      const res = await fetch(`/api/tickets/${selectedId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({
          status: editStatus,
          assignee: editAssignee.trim() || null,
        }),
      });
      const payload = await readResponseJson<{ error?: string }>(res);
      if (!res.ok) {
        setDetailError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      await loadTickets();
      await loadDetail(selectedId);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setPatchBusy(false);
    }
  }, [editAssignee, editStatus, loadDetail, loadTickets, selectedId]);

  const sendReply = useCallback(async () => {
    if (!selectedId || !replyText.trim()) return;
    setReplyBusy(true);
    setDetailError(null);
    try {
      const res = await fetch(`/api/tickets/${selectedId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({ role: replyRole, content: replyText.trim() }),
      });
      const payload = await readResponseJson<{ error?: string }>(res);
      if (!res.ok) {
        setDetailError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      if (replyRole === "agent" && saveReplyToKb) {
        await saveAnswerToKnowledge(replyText.trim(), `ticket:${selectedId}`);
      }
      setReplyText("");
      await loadTickets();
      await loadDetail(selectedId);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setReplyBusy(false);
    }
  }, [
    loadDetail,
    loadTickets,
    replyRole,
    replyText,
    saveAnswerToKnowledge,
    saveReplyToKb,
    selectedId,
  ]);

  const suggestKbReply = useCallback(async () => {
    if (!selectedId) return;
    setSuggestBusy(true);
    setSuggestError(null);
    try {
      const res = await fetch(`/api/tickets/${selectedId}/suggest-reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({}),
      });
      const payload = await readResponseJson<{
        draft?: string;
        citations?: SuggestCitation[];
        error?: string;
      }>(res);
      if (!res.ok) {
        setSuggestError(payload.error ?? `HTTP ${res.status}`);
        setSuggestDraft(null);
        setSuggestCitations([]);
        return;
      }
      setSuggestDraft(payload.draft ?? null);
      setSuggestCitations(payload.citations ?? []);
    } catch (e) {
      setSuggestError(e instanceof Error ? e.message : "Request failed");
      setSuggestDraft(null);
      setSuggestCitations([]);
    } finally {
      setSuggestBusy(false);
    }
  }, [selectedId]);

  const postSuggestAsAgent = useCallback(async () => {
    if (!selectedId || !suggestDraft?.trim()) return;
    setPostSuggestBusy(true);
    setDetailError(null);
    try {
      const res = await fetch(`/api/tickets/${selectedId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...adminHeaders(),
        },
        body: JSON.stringify({
          role: "agent",
          content: suggestDraft.trim(),
          metadata: { source: "rag_suggest", needs_review: true },
        }),
      });
      const payload = await readResponseJson<{ error?: string }>(res);
      if (!res.ok) {
        setDetailError(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      await saveAnswerToKnowledge(suggestDraft.trim(), `ticket:${selectedId}:rag_suggest`);
      setSuggestDraft(null);
      setSuggestCitations([]);
      await loadTickets();
      await loadDetail(selectedId);
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setPostSuggestBusy(false);
    }
  }, [loadDetail, loadTickets, saveAnswerToKnowledge, selectedId, suggestDraft]);

  return (
    <UiPanel>
      <p className={uiLabel}>Tickets</p>
      <h2 className="mt-1 text-base font-bold text-zinc-900 dark:text-white">
        Tickets & HITL
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Unanswered customer questions yahan queue me aayenge. Admin approved answer add kare to
        answer knowledge base me save ho sakta hai, taaki next user ko fast reply mile.
      </p>

      <div className="mt-5 flex justify-stretch sm:justify-end">
        <button
          type="button"
          onClick={() => void loadTickets()}
          disabled={listLoading}
          className={`${uiBtnSecondary} h-10 w-full px-4 sm:w-auto`}
        >
          {listLoading ? "Loading…" : "Refresh live queue"}
        </button>
      </div>

      {listError ? (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{listError}</p>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            New ticket
          </h3>
          <div className="mt-2 space-y-2">
            <input
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              placeholder="Subject"
              value={createSubject}
              onChange={(e) => setCreateSubject(e.target.value)}
            />
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                className="w-full rounded-lg border border-zinc-200 px-2 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900 sm:w-auto"
                value={createPriority}
                onChange={(e) =>
                  setCreatePriority(e.target.value as (typeof PRIORITIES)[number])
                }
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                className="min-w-[180px] flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                placeholder="Requester email (optional)"
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
              />
            </div>
            <textarea
              className="min-h-[80px] w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              placeholder="Initial customer message (optional)"
              value={createBody}
              onChange={(e) => setCreateBody(e.target.value)}
            />
            <button
              type="button"
              disabled={createBusy || !createSubject.trim()}
              onClick={() => void createTicket()}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {createBusy ? "Creating…" : "Create ticket"}
            </button>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Queue
          </h3>
          <ul className="mt-2 max-h-[280px] divide-y divide-zinc-100 overflow-y-auto rounded-lg border border-zinc-100 dark:divide-zinc-800 dark:border-zinc-800">
            {tickets && tickets.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-zinc-500">
                No tickets yet.
              </li>
            ) : null}
            {(tickets ?? []).map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => selectTicket(t.id)}
                  className={`flex w-full flex-col items-start gap-1 px-3 py-3 text-left text-sm transition hover:bg-zinc-50 dark:hover:bg-zinc-900/60 ${
                    selectedId === t.id ? "bg-zinc-50 dark:bg-zinc-900/80" : ""
                  }`}
                >
                    <span className="break-words font-medium text-zinc-900 dark:text-zinc-50">
                    {t.subject}
                  </span>
                  <span className="flex items-center gap-2 text-xs">
                    <span className={`${statusBadgeClass(t.status)} rounded-full px-2 py-0.5 text-[11px] font-semibold`}>
                      {t.status}
                    </span>
                    <span className="text-zinc-500">
                      {t.priority}{t.assignee ? ` · ${t.assignee}` : ""}
                    </span>
                  </span>
                  <span className="break-all font-mono text-[10px] text-zinc-400">
                    {t.id}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {selectedId ? (
        <div className="mt-8 border-t border-zinc-100 pt-6 dark:border-zinc-800">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Ticket detail
          </h3>
          {detailLoading ? (
            <p className="mt-2 text-sm text-zinc-500">Loading thread…</p>
          ) : null}
          {detailError ? (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">
              {detailError}
            </p>
          ) : null}
          {ticket ? (
            <div className="mt-3 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div>
                  <label className="text-xs text-zinc-500">Status</label>
                  <select
                    className="mt-1 block w-full rounded-lg border border-zinc-200 px-2 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900 sm:w-auto"
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as (typeof STATUSES)[number])
                    }
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0 flex-1">
                  <label className="text-xs text-zinc-500">Assignee</label>
                  <input
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                    value={editAssignee}
                    onChange={(e) => setEditAssignee(e.target.value)}
                    placeholder="Name or email"
                  />
                </div>
                <button
                  type="button"
                  disabled={patchBusy}
                  onClick={() => void saveTicketMeta()}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-800 dark:hover:bg-zinc-900 sm:w-auto"
                >
                  {patchBusy ? "Saving…" : "Save"}
                </button>
              </div>

              <div className="space-y-2">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-zinc-100 p-3 text-sm dark:border-zinc-800"
                  >
                    <p className="text-xs font-medium uppercase text-zinc-500">
                      {m.role}{" "}
                      {(m.metadata as { source?: string } | undefined)?.source ===
                      "rag_suggest" ? (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold normal-case text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                          RAG draft
                        </span>
                      ) : null}
                      <span className="font-normal normal-case text-zinc-400">
                        {" "}
                        · {new Date(m.created_at).toLocaleString()}
                      </span>
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words text-zinc-800 dark:text-zinc-200">
                      {m.content}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-dashed border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900 dark:bg-violet-950/20">
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                  Human-in-the-loop — KB reply
                </p>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                  RAG se draft lo, review karke agent message post karo. Posted draft knowledge
                  base me bhi save hoga.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    disabled={suggestBusy}
                    onClick={() => void suggestKbReply()}
                    className="rounded-lg bg-violet-700 px-3 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-60"
                  >
                    {suggestBusy ? "Generating…" : "Suggest KB reply"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      postSuggestBusy || !suggestDraft?.trim()
                    }
                    onClick={() => void postSuggestAsAgent()}
                    className="rounded-lg border border-violet-300 bg-white px-3 py-2 text-sm font-medium text-violet-900 hover:bg-violet-50 disabled:opacity-60 dark:border-violet-800 dark:bg-zinc-950 dark:text-violet-100 dark:hover:bg-zinc-900"
                  >
                    {postSuggestBusy ? "Posting…" : "Post draft as agent"}
                  </button>
                </div>
                {suggestError ? (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {suggestError}
                  </p>
                ) : null}
                {suggestDraft ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-medium text-zinc-500">Draft</p>
                    <div className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words rounded-md border border-violet-100 bg-white p-3 text-sm text-zinc-900 dark:border-violet-900/40 dark:bg-zinc-900 dark:text-zinc-100">
                      {suggestDraft}
                    </div>
                    {suggestCitations.length > 0 ? (
                      <div>
                        <p className="text-xs font-medium text-zinc-500">
                          Citations
                        </p>
                        <ul className="mt-1 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                          {suggestCitations.map((c, i) => (
                            <li key={c.chunkId}>
                              [#{i + 1}] {c.sourceTitle} · d=
                              {c.distance.toFixed(4)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <select
                  className="w-full rounded-lg border border-zinc-200 px-2 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900 sm:w-auto"
                  value={replyRole}
                  onChange={(e) =>
                    setReplyRole(
                      e.target.value as (typeof MESSAGE_ROLES)[number],
                    )
                  }
                >
                  {MESSAGE_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                  placeholder="Reply…"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button
                  type="button"
                  disabled={replyBusy || !replyText.trim()}
                  onClick={() => void sendReply()}
                  className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:w-auto"
                >
                  {replyBusy ? "Sending…" : "Add message"}
                </button>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
                <input
                  type="checkbox"
                  checked={saveReplyToKb}
                  onChange={(e) => setSaveReplyToKb(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-indigo-600"
                />
                Save approved agent answer to knowledge base
              </label>
            </div>
          ) : null}
        </div>
      ) : null}
    </UiPanel>
  );
}

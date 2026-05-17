"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { getOrCreateVisitorId } from "@/components/home-activity-tracker";
import { readResponseJson } from "@/lib/read-response-json";

type ChatMsg = { role: "user" | "assistant"; content: string };

type Citation = {
  chunkId: string;
  sourceTitle: string;
  distance: number;
  excerpt: string;
};

const LS_SECRET = "support-ingest-secret";

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function SupportChatWidget() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isHome =
    mounted && (pathname === "/" || pathname === "");

  const [open, setOpen] = useState(false);
  const [portalEl, setPortalEl] = useState<HTMLElement | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [secret, setSecret] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketEmail, setTicketEmail] = useState("");
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem(LS_SECRET);
      if (s) setSecret(s);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!isHome) {
      setPortalEl(null);
      return;
    }
    const id = requestAnimationFrame(() => {
      setPortalEl(document.getElementById("support-chat-embed-root"));
    });
    return () => cancelAnimationFrame(id);
  }, [isHome]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, loading, isHome]);

  const persistSecret = useCallback((v: string) => {
    setSecret(v);
    try {
      if (v.trim()) localStorage.setItem(LS_SECRET, v.trim());
      else localStorage.removeItem(LS_SECRET);
    } catch {
      /* ignore */
    }
  }, []);

  const sendChat = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setCitations([]);
    setMessages((m) => [...m, { role: "user", content: q }]);
    setLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (secret.trim()) headers["x-ingest-secret"] = secret.trim();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          query: q,
          visitorId: getOrCreateVisitorId(),
          pagePath: typeof window !== "undefined" ? window.location.pathname : "/",
          autoTicket: true,
        }),
      });
      const payload = await readResponseJson<{
        answer?: string;
        citations?: Citation[];
        answered?: boolean;
        ticketCreated?: boolean;
        ticketId?: string;
        error?: string;
      }>(res);
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: payload.error ?? `Error (${res.status})`,
          },
        ]);
        return;
      }
      setCitations(payload.citations ?? []);
      let reply = payload.answer ?? "(empty)";
      if (payload.ticketCreated && payload.ticketId) {
        reply += `\n\n— A support ticket has been created for you (ID: ${payload.ticketId.slice(0, 8)}…). Our team will respond shortly.`;
      } else if (payload.answered === false) {
        reply +=
          "\n\n— I could not find a definitive answer in the documentation. If auto-ticketing is enabled, the support team will review this.";
      }
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: e instanceof Error ? e.message : "Network error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, secret]);

  const transcript = messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  const createTicket = useCallback(async () => {
    const sub = ticketSubject.trim() || "Support request from chat";
    const body = transcript.trim() || input.trim();
    if (!body) {
      setTicketMsg("Please enter your question or chat transcript first.");
      return;
    }
    setTicketBusy(true);
    setTicketMsg(null);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (secret.trim()) headers["x-ingest-secret"] = secret.trim();
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers,
        body: JSON.stringify({
          subject: sub,
          requesterEmail: ticketEmail.trim() || null,
          initialMessage: { role: "user", content: body },
        }),
      });
      const payload = await readResponseJson<{
        error?: string;
        ticket?: { id: string };
      }>(res);
      if (!res.ok) {
        setTicketMsg(payload.error ?? `HTTP ${res.status}`);
        return;
      }
      setTicketMsg(`Ticket created: ${payload.ticket?.id ?? "ok"}`);
      setTicketOpen(false);
      setTicketSubject("");
      setTicketEmail("");
    } catch (e) {
      setTicketMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setTicketBusy(false);
    }
  }, [input, secret, ticketEmail, ticketSubject, transcript]);

  const showFab = mounted && !isHome;
  const showFloat = showFab && open;

  const panelClass = isHome && portalEl
    ? "h-full min-h-[500px] flex flex-col overflow-hidden rounded-3xl border border-zinc-200 bg-white/98 shadow-2xl ring-1 ring-zinc-900/5"
    : "fixed inset-x-0 bottom-0 z-50 h-[100dvh] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-auto sm:max-h-[min(88vh,680px)] sm:w-[min(100vw-2.5rem,520px)] flex flex-col overflow-hidden rounded-t-4xl sm:rounded-3xl border-t sm:border border-zinc-200 bg-white/98 shadow-2xl ring-1 ring-zinc-900/5";

  const panel = (
    <div className={panelClass} role="dialog" aria-label="Support chat">
      {/* Header */}
      <div className="flex shrink-0 flex-col gap-2 bg-linear-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-4 text-white sm:px-6 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100/80">SupportAI</p>
            <h2 className="mt-1 text-lg font-semibold leading-tight text-white sm:text-xl">AI Support</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_6px_rgba(167,243,208,0.1)]" />
            Online
          </div>
        </div>
        <p className="text-xs leading-5 text-indigo-100/85">Get instant answers powered by your company knowledge base.</p>
      </div>

      {/* Chat Body */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white">
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col gap-4 px-5 py-6 sm:px-6">
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/50 px-5 py-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-500/20">
                    <ChatIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-violet-700">Welcome</p>
                    <p className="mt-2 text-sm leading-6 text-zinc-700">
                      Ask questions about products, billing, or accounts. I'll search your knowledge base and give you grounded answers.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {["Reset password", "Track order", "Billing", "Refunds"].map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setInput(item);
                      void setTimeout(() => {
                        void sendChat();
                      }, 50);
                    }}
                    className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 transition duration-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 px-5 py-6 sm:px-6">
              {messages.map((m, i) => (
                <div
                  key={`${i}-${m.role}`}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-xs rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-sm ${
                      m.role === "user"
                        ? "bg-indigo-600 text-white shadow-indigo-500/10"
                        : "border border-zinc-200 bg-white text-zinc-800 shadow-zinc-200/80"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                </div>
              ))}

              {loading ? (
                <div className="flex items-center gap-2 px-4 py-3 text-xs text-zinc-500">
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-indigo-500 delay-150" />
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-indigo-500 delay-300" />
                  <span>Searching…</span>
                </div>
              ) : null}

              {citations.length > 0 && !loading ? (
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-700 shadow-sm">
                  <p className="font-semibold text-zinc-900">Sources</p>
                  <ul className="mt-2 space-y-1">
                    {citations.slice(0, 4).map((c) => (
                      <li key={c.chunkId} className="font-medium text-zinc-800">
                        {c.sourceTitle}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 flex-col gap-3 border-t border-zinc-200 bg-white px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="support-chat-input">
            Chat input
          </label>
          <input
            id="support-chat-input"
            type="text"
            placeholder="Ask a question…"
            className="flex-1 rounded-3xl border border-zinc-200 bg-zinc-50 px-5 py-3 text-sm text-zinc-900 outline-none transition duration-200 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100 sm:py-2.5"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendChat();
              }
            }}
          />

          <button
            onClick={() => void sendChat()}
            disabled={loading || !input.trim()}
            className="inline-flex shrink-0 items-center justify-center rounded-3xl bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-indigo-500/20 transition duration-200 hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50 sm:py-2.5 h-11 sm:h-10"
          >
            Send
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setTicketOpen((v) => !v);
            setTicketMsg(null);
          }}
          className="rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs font-semibold text-zinc-900 transition duration-200 hover:border-indigo-300 hover:bg-indigo-50"
        >
          {ticketOpen ? "Close" : "Escalate to human →"}
        </button>

        {ticketOpen ? (
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
            <input
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs outline-none transition duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              placeholder="Subject"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
            />
            <input
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs outline-none transition duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              placeholder="Email (optional)"
              value={ticketEmail}
              onChange={(e) => setTicketEmail(e.target.value)}
            />
            <p className="text-xs text-zinc-500">Chat transcript will auto-attach.</p>
            <button
              type="button"
              disabled={ticketBusy}
              onClick={() => void createTicket()}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition duration-200 hover:bg-indigo-700 disabled:opacity-50"
            >
              {ticketBusy ? "Creating…" : "Create ticket"}
            </button>
            {ticketMsg ? (
              <p className="text-center text-xs font-medium text-indigo-700">{ticketMsg}</p>
            ) : null}
          </div>
        ) : null}

        <details className="group rounded-2xl border border-zinc-200 bg-zinc-50 text-xs">
          <summary className="cursor-pointer select-none px-4 py-2.5 font-semibold text-zinc-800 group-open:border-b group-open:border-zinc-200">
            API secret (optional)
          </summary>
          <div className="space-y-2 px-4 py-3 border-t border-zinc-200">
            <input
              className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-xs outline-none transition duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              placeholder="INGEST_API_SECRET"
              type="password"
              value={secret}
              onChange={(e) => persistSecret(e.target.value)}
            />
            <p className="text-zinc-500">Stored in browser session only.</p>
          </div>
        </details>
      </div>
    </div>
  );

  return (
    <>
      {showFab ? (
        <button
          type="button"
          aria-label="Open support chat"
          onClick={() => setOpen(true)}
          className={`group fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-white shadow-xl shadow-indigo-900/35 ring-2 ring-white/40 transition hover:scale-105 hover:shadow-2xl active:scale-95 ${
            open ? "pointer-events-none scale-0 opacity-0" : ""
          }`}
        >
          <ChatIcon className="transition group-hover:scale-110" />
        </button>
      ) : null}

      {showFloat ? panel : null}
      {isHome && portalEl ? createPortal(panel, portalEl) : null}
    </>
  );
}

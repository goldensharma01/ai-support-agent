
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { getOrCreateVisitorId } from "@/components/home-activity-tracker";
import { readResponseJson } from "@/lib/read-response-json";

type ChatMsg = { role: "user" | "assistant"; content: string };
type MessageRating = "positive" | "negative";

const quickReplies = [
  "Return Policy",
  "Track Order",
  "Refund Status",
  "Shipping Info",
  "Contact Support",
] as const;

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
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketEmail, setTicketEmail] = useState("");
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [messageRatings, setMessageRatings] = useState<Record<number, MessageRating>>({});
  const [ratingBusy, setRatingBusy] = useState<Record<number, boolean>>({});
  const [followUps, setFollowUps] = useState<Record<number, string[]>>({});
  const [followUpsLoading, setFollowUpsLoading] = useState<Record<number, boolean>>({});
  const chatScrollRef = useRef<HTMLDivElement>(null);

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
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, open, loading]);

  const sendChat = useCallback(async (prompt?: string) => {
    const q = (prompt ?? input).trim();
    if (!q || loading) return;
    const assistantMessageIndex = messages.length + 1;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: q }]);
    setLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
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
      let reply = payload.answer ?? "(empty)";
      if (payload.ticketCreated && payload.ticketId) {
        reply += `\n\n— A support ticket has been created for you (ID: ${payload.ticketId.slice(0, 8)}…). Our team will respond shortly.`;
      } else if (payload.answered === false) {
        reply +=
          "\n\n— I could not find a definitive answer in the documentation. If auto-ticketing is enabled, the support team will review this.";
      }
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      setFollowUpsLoading((current) => ({ ...current, [assistantMessageIndex]: true }));
      void fetch("/api/chat/follow-ups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, answer: reply }),
      })
        .then((followUpRes) => readResponseJson<{ suggestions?: string[] }>(followUpRes))
        .then((followUpPayload) => {
          const suggestions = followUpPayload.suggestions?.filter(Boolean).slice(0, 3) ?? [];
          if (suggestions.length) {
            setFollowUps((current) => ({
              ...current,
              [assistantMessageIndex]: suggestions,
            }));
          }
        })
        .catch(() => {
          /* Suggestions are optional. */
        })
        .finally(() => {
          setFollowUpsLoading((current) => ({
            ...current,
            [assistantMessageIndex]: false,
          }));
        });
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
  }, [input, loading, messages.length]);

  const transcript = messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  const resetChat = useCallback(() => {
    setMessages([]);
    setInput("");
    setTicketOpen(false);
    setTicketSubject("");
    setTicketEmail("");
    setTicketMsg(null);
    setMessageRatings({});
    setRatingBusy({});
    setFollowUps({});
    setFollowUpsLoading({});
  }, []);

  const submitMessageRating = useCallback(async (
    messageIndex: number,
    rating: MessageRating,
  ) => {
    if (messageRatings[messageIndex] || ratingBusy[messageIndex]) return;

    setRatingBusy((current) => ({ ...current, [messageIndex]: true }));
    try {
      const res = await fetch("/api/message-ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: getOrCreateVisitorId(),
          messageIndex,
          rating,
        }),
      });

      if (!res.ok) {
        await readResponseJson<{ error?: string }>(res);
        return;
      }

      setMessageRatings((current) => ({ ...current, [messageIndex]: rating }));
    } catch {
      /* Feedback should never interrupt the chat experience. */
    } finally {
      setRatingBusy((current) => ({ ...current, [messageIndex]: false }));
    }
  }, [messageRatings, ratingBusy]);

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
  }, [input, ticketEmail, ticketSubject, transcript]);

  const showFab = mounted && !isHome;
  const showFloat = showFab && open;

  const panelClass = isHome && portalEl
    ? "h-full min-h-[560px] flex flex-col overflow-hidden rounded-[1.4rem] border border-indigo-200 bg-white/98 shadow-[0_24px_70px_-42px_rgba(49,46,129,0.50)] ring-1 ring-white sm:min-h-[500px] sm:rounded-[1.7rem]"
    : "fixed inset-x-0 bottom-0 z-50 h-[100dvh] sm:inset-auto sm:bottom-5 sm:right-5 sm:top-24 sm:h-auto sm:w-[min(100vw-2.5rem,520px)] flex flex-col overflow-hidden rounded-t-4xl sm:rounded-3xl border-t sm:border border-zinc-200 bg-white/98 shadow-2xl ring-1 ring-zinc-900/5";
  const bodyClass = isHome && portalEl
    ? "space-y-4 bg-gradient-to-br from-white via-slate-50 to-indigo-50/60 px-5 py-5 sm:px-6"
    : "min-h-0 flex-1 space-y-4 overflow-y-auto bg-gradient-to-br from-white via-slate-50 to-indigo-50/60 px-5 py-5 sm:px-6";
  const showQuickReplies = messages.length === 0;

  const panel = (
    <div className={panelClass} role="dialog" aria-label="Support chat">
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-4 text-white shadow-[0_22px_60px_-32px_rgba(79,70,229,0.65)] sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-indigo-100/70">SupportAI</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-white sm:text-2xl">Ask your question</h2>
          </div>

          <div className="hidden shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-bold text-white shadow-sm backdrop-blur sm:inline-flex">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_0_8px_rgba(167,243,208,0.12)]" />
            Online
          </div>
          {!isHome ? (
            <button
              type="button"
              aria-label="Close support chat"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-xl font-bold text-white transition hover:bg-white/20"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>

      <div className={bodyClass}>
        <div className="rounded-3xl border border-indigo-100 bg-white/90 px-4 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/20">
              <ChatIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-indigo-950">SupportAI assistant</p>
              <p className="mt-0.5 text-xs font-medium text-indigo-900/70">
                Get instant answers or create a ticket.
              </p>
            </div>
          </div>
        </div>

        <div
          ref={chatScrollRef}
          className="max-h-[320px] min-h-[220px] overflow-y-auto rounded-3xl border border-zinc-100 bg-white p-3 shadow-lg shadow-indigo-950/[0.05] sm:min-h-[190px] sm:p-4"
        >
          {messages.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-indigo-200 bg-white p-5 text-sm font-medium leading-7 text-zinc-600 shadow-sm">
              Type a customer question below or choose a quick action.
            </div>
          ) : null}

          <div className="space-y-3">
            {messages.map((m, i) => (
              <div
                key={`${i}-${m.role}`}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[92%] overflow-hidden rounded-[24px] px-4 py-3 text-sm leading-7 shadow-sm sm:max-w-[88%] sm:rounded-[28px] sm:px-5 sm:py-4 ${
                    m.role === "user"
                      ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white shadow-indigo-500/10"
                      : "bg-zinc-100 text-zinc-800 shadow-zinc-200/80"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.role === "assistant" ? (
                    <div className="mt-3 border-t border-zinc-200/80 pt-3">
                      {messageRatings[i] ? (
                        <p className="text-xs font-bold text-indigo-700">
                          Thanks for feedback!
                        </p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-zinc-500">
                            Rate answer
                          </span>
                          <button
                            type="button"
                            aria-label="Rate this answer positive"
                            disabled={ratingBusy[i]}
                            onClick={() => void submitMessageRating(i, "positive")}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo-100 bg-white text-sm shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            👍
                          </button>
                          <button
                            type="button"
                            aria-label="Rate this answer negative"
                            disabled={ratingBusy[i]}
                            onClick={() => void submitMessageRating(i, "negative")}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo-100 bg-white text-sm shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            👎
                          </button>
                        </div>
                      )}
                    </div>
                  ) : null}
                  {m.role === "assistant" && followUpsLoading[i] ? (
                    <p className="mt-3 text-xs font-semibold text-zinc-500">
                      Loading follow-up questions...
                    </p>
                  ) : null}
                  {m.role === "assistant" && followUps[i]?.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {followUps[i].map((question) => (
                        <button
                          key={question}
                          type="button"
                          onClick={() => void sendChat(question)}
                          className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-left text-xs font-bold text-indigo-700 transition hover:border-indigo-400 hover:bg-indigo-50"
                        >
                          {question}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {loading ? (
              <div className="flex items-center gap-3 rounded-[28px] bg-zinc-100 px-4 py-4 text-sm text-zinc-500 shadow-sm">
                <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500" />
                <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500 delay-150" />
                <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-indigo-500 delay-300" />
                Processing your question…
              </div>
            ) : null}
          </div>

        </div>
      </div>

      <div className="border-t border-zinc-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
        <div className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-white to-indigo-50/50 p-3 shadow-lg shadow-indigo-900/[0.06]">
          {showQuickReplies ? (
            <div className="mb-3 overflow-x-auto pb-1">
              <div className="flex w-max min-w-full gap-2 px-1">
                {quickReplies.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setInput(item);
                      void setTimeout(() => {
                        void sendChat(item);
                      }, 50);
                    }}
                    className="shrink-0 rounded-full border border-indigo-300 bg-white px-4 py-2 text-xs font-bold text-indigo-700 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-600 hover:bg-indigo-600 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mb-2 flex items-center justify-between gap-3 px-2">
            <label className="block text-xs font-black uppercase tracking-[0.18em] text-indigo-700" htmlFor="support-chat-input">
              Ask a question
            </label>
            <button
              type="button"
              onClick={resetChat}
              disabled={loading || (!messages.length && !input && !ticketOpen)}
              className="rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:border-indigo-200 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              New chat
            </button>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              id="support-chat-input"
              type="text"
              placeholder="Type your question here..."
              className="min-w-0 flex-1 rounded-2xl border border-indigo-100 bg-white px-4 py-3.5 text-base font-medium text-zinc-950 outline-none transition duration-200 placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:px-5 sm:py-4"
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
              className="inline-flex h-12 items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-7 font-black text-white shadow-lg shadow-indigo-500/20 transition duration-200 hover:scale-[1.01] hover:shadow-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60 sm:h-14"
            >
              Send
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setTicketOpen((v) => !v);
            setTicketMsg(null);
          }}
          className="mt-3 w-full rounded-2xl border border-zinc-200 bg-white px-5 py-3 text-sm font-bold text-zinc-900 transition duration-200 hover:border-indigo-300 hover:bg-indigo-50/70"
        >
          Escalate to human support →
        </button>
        <a
          href="/ticket-status"
          className="mt-3 block text-center text-sm font-bold text-indigo-700 transition hover:text-indigo-900"
        >
          Track your ticket →
        </a>

        {ticketOpen ? (
          <div className="mt-4 rounded-[28px] border border-zinc-200 bg-zinc-100/80 p-5 shadow-sm">
            <div className="space-y-3">
              <input
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Subject"
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
              />
              <input
                className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition duration-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                placeholder="Email (optional)"
                value={ticketEmail}
                onChange={(e) => setTicketEmail(e.target.value)}
              />
              <p className="text-xs text-zinc-500">Your current chat transcript will be attached automatically.</p>
              <button
                type="button"
                disabled={ticketBusy}
                onClick={() => void createTicket()}
                className="w-full rounded-3xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition duration-200 hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {ticketBusy ? "Creating…" : "Create ticket"}
              </button>
            </div>
          </div>
        ) : null}

        {ticketMsg ? (
          <p className="mt-4 text-center text-sm font-medium text-indigo-700">{ticketMsg}</p>
        ) : null}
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
          className={`group fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-indigo-700 text-white shadow-xl shadow-indigo-900/35 ring-2 ring-white/40 transition hover:scale-105 hover:shadow-2xl active:scale-95 ${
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

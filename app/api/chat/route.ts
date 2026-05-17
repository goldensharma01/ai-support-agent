import { NextResponse } from "next/server";
import { detectUserLanguage } from "@/lib/chat/language";
import { logSupportEvent } from "@/lib/analytics/log-event";
import { generateGroundedAnswer } from "@/lib/rag/grounded-answer";
import { evaluateAnswer } from "@/lib/rag/evaluate-answer";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSupportTicket } from "@/lib/tickets/create-support-ticket";

type ChatBody = {
  query: string;
  matchCount?: number;
  visitorId?: string;
  pagePath?: string;
  autoTicket?: boolean;
};

export async function POST(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  let body: ChatBody;
  try {
    body = (await request.json()) as ChatBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (!query) {
    return NextResponse.json({ error: "`query` is required" }, { status: 400 });
  }

  const visitorId =
    typeof body.visitorId === "string" ? body.visitorId.trim() : null;
  const pagePath =
    typeof body.pagePath === "string" ? body.pagePath.trim() : "/";
  const autoTicket = body.autoTicket !== false;

  const matchCount = Math.min(
    Math.max(Number(body.matchCount) || 8, 1),
    24,
  );

  await logSupportEvent({
    eventType: "chat_query",
    visitorId,
    queryText: query,
    pagePath,
  });

  try {
    const language = await detectUserLanguage(query).catch(() => "en" as const);
    const result = await generateGroundedAnswer(query, { matchCount, language });
    const evaluation = evaluateAnswer(
      result.answer,
      result.citations,
      result.matchCount,
    );

    let ticketId: string | null = null;
    let ticketCreated = false;

    if (evaluation.answered) {
      await logSupportEvent({
        eventType: "chat_answered",
        visitorId,
        queryText: query,
        answerPreview: result.answer,
        pagePath,
        metadata: {
          matchCount: result.matchCount,
          model: result.model,
          reason: evaluation.reason,
          language,
        },
      });
    } else {
      await logSupportEvent({
        eventType: "chat_unanswered",
        visitorId,
        queryText: query,
        answerPreview: result.answer,
        pagePath,
        metadata: {
          matchCount: result.matchCount,
          reason: evaluation.reason,
          language,
        },
      });

      if (autoTicket) {
        try {
          const ticket = await createSupportTicket({
            subject: `Chat: ${query.slice(0, 72)}${query.length > 72 ? "…" : ""}`,
            initialMessage: `User question:\n${query}\n\nAI reply (no confident answer):\n${result.answer}`,
            priority: "high",
            userQuestion: query,
            metadata: {
              source: "auto_escalation",
              visitor_id: visitorId,
              escalation_reason: evaluation.reason,
              language,
            },
          });
          ticketId = ticket.ticketId;
          ticketCreated = true;
          await logSupportEvent({
            eventType: "ticket_auto_created",
            visitorId,
            queryText: query,
            ticketId,
            pagePath,
            metadata: { reason: evaluation.reason },
          });
        } catch (ticketErr) {
          console.warn(
            "[chat] auto ticket failed",
            ticketErr instanceof Error ? ticketErr.message : ticketErr,
          );
        }
      }
    }

    try {
      const supabase = createAdminClient();
      await supabase.from("chat_sessions").insert({
        visitor_id: visitorId,
        query_text: query,
        answered: evaluation.answered,
        ticket_id: ticketId,
      });
    } catch (sessionErr) {
      console.warn(
        "[chat] session analytics failed",
        sessionErr instanceof Error ? sessionErr.message : sessionErr,
      );
    }

    return NextResponse.json({
      ...result,
      answered: evaluation.answered,
      escalationReason: evaluation.reason,
      language,
      ticketId,
      ticketCreated,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "RAG failed";
    const status =
      message.includes("OPENAI_API_KEY") || message.includes("match_knowledge")
        ? 500
        : 502;
    return NextResponse.json({ error: message }, { status });
  }
}

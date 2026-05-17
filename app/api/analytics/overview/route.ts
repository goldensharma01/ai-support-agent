import { NextResponse } from "next/server";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;

function startOfTodayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function GET(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const supabase = createAdminClient();
  const todayIso = startOfTodayIso();

  const statusCounts: Record<string, number> = {};
  await Promise.all(
    STATUSES.map(async (s) => {
      const { count, error } = await supabase
        .from("tickets")
        .select("id", { count: "exact", head: true })
        .eq("status", s);
      statusCounts[s] = error ? 0 : count ?? 0;
    }),
  );

  const { count: messageCount } = await supabase
    .from("ticket_messages")
    .select("id", { count: "exact", head: true });

  const { count: sourceCount } = await supabase
    .from("knowledge_sources")
    .select("id", { count: "exact", head: true });

  const { count: chunkCount } = await supabase
    .from("knowledge_chunks")
    .select("id", { count: "exact", head: true });

  const { data: openQueue, error: queueErr } = await supabase
    .from("tickets")
    .select("id, subject, status, priority, updated_at, requester_email")
    .in("status", ["open", "pending"])
    .order("updated_at", { ascending: false })
    .limit(10);

  if (queueErr) {
    return NextResponse.json({ error: queueErr.message }, { status: 500 });
  }

  const { data: recent, error: recentErr } = await supabase
    .from("tickets")
    .select("id, subject, status, priority, updated_at")
    .order("updated_at", { ascending: false })
    .limit(10);

  if (recentErr) {
    return NextResponse.json({ error: recentErr.message }, { status: 500 });
  }

  let activity = {
    totalVisitors: 0,
    visitorsToday: 0,
    totalQueries: 0,
    queriesToday: 0,
    answeredQueries: 0,
    unansweredQueries: 0,
    autoTicketsCreated: 0,
    answerRatePercent: 0,
    recentActivity: [] as {
      id: string;
      event_type: string;
      query_text: string | null;
      answer_preview: string | null;
      ticket_id: string | null;
      page_path: string | null;
      created_at: string;
    }[],
    topQueries: [] as { query: string; count: number }[],
  };

  const { data: events, error: eventsErr } = await supabase
    .from("support_events")
    .select(
      "id, visitor_id, event_type, query_text, answer_preview, ticket_id, page_path, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (!eventsErr && events) {
    const visitorSet = new Set<string>();
    const visitorToday = new Set<string>();
    let totalQueries = 0;
    let queriesToday = 0;
    let answered = 0;
    let unanswered = 0;
    let autoTickets = 0;
    const queryCounts = new Map<string, number>();

    for (const ev of events) {
      if (ev.visitor_id) {
        visitorSet.add(ev.visitor_id);
        if (ev.created_at >= todayIso) visitorToday.add(ev.visitor_id);
      }
      if (ev.event_type === "page_visit" && ev.visitor_id) {
        visitorSet.add(ev.visitor_id);
      }
      if (ev.event_type === "chat_query") {
        totalQueries += 1;
        if (ev.created_at >= todayIso) queriesToday += 1;
        if (ev.query_text) {
          const q = ev.query_text.trim().toLowerCase();
          queryCounts.set(q, (queryCounts.get(q) ?? 0) + 1);
        }
      }
      if (ev.event_type === "chat_answered") answered += 1;
      if (ev.event_type === "chat_unanswered") unanswered += 1;
      if (ev.event_type === "ticket_auto_created") autoTickets += 1;
    }

    const topQueries = [...queryCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([query, count]) => ({ query, count }));

    const answeredOrUnanswered = answered + unanswered;
    activity = {
      totalVisitors: visitorSet.size,
      visitorsToday: visitorToday.size,
      totalQueries,
      queriesToday,
      answeredQueries: answered,
      unansweredQueries: unanswered,
      autoTicketsCreated: autoTickets,
      answerRatePercent:
        answeredOrUnanswered > 0
          ? Math.round((answered / answeredOrUnanswered) * 100)
          : 0,
      recentActivity: events.slice(0, 25).map((e) => ({
        id: e.id,
        event_type: e.event_type,
        query_text: e.query_text,
        answer_preview: e.answer_preview,
        ticket_id: e.ticket_id,
        page_path: e.page_path,
        created_at: e.created_at,
      })),
      topQueries,
    };
  }

  return NextResponse.json({
    ticketsByStatus: statusCounts,
    totalMessages: messageCount ?? 0,
    knowledgeSources: sourceCount ?? 0,
    knowledgeChunks: chunkCount ?? 0,
    recentTickets: recent ?? [],
    openQueue: openQueue ?? [],
    activity,
    analyticsReady: !eventsErr,
  });
}

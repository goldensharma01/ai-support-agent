import { NextResponse } from "next/server";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;

type TicketQuestionRow = {
  user_question: string | null;
  subject: string;
};

type DailyTicketRow = {
  date: string;
  count: number;
};

function daysAgoIso(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function normalizeDateKey(value: string) {
  return value.slice(0, 10);
}

export async function GET(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const supabase = createAdminClient();
  const weekAgo = daysAgoIso(7);

  const { count: totalChatsWeek } = await supabase
    .from("chat_sessions")
    .select("id", { count: "exact", head: true })
    .gte("created_at", weekAgo);

  const { count: chatsWithoutTickets } = await supabase
    .from("chat_sessions")
    .select("id", { count: "exact", head: true })
    .gte("created_at", weekAgo)
    .is("ticket_id", null);

  const resolvedChats = chatsWithoutTickets ?? 0;
  const totalChats = totalChatsWeek ?? 0;
  const aiResolutionRate = totalChats > 0
    ? Math.round((resolvedChats / totalChats) * 100)
    : 0;

  const ticketsByStatus = await Promise.all(
    STATUSES.map(async (status) => {
      const { count } = await supabase
        .from("tickets")
        .select("id", { count: "exact", head: true })
        .eq("status", status);
      return {
        status,
        label: status === "pending" ? "In Progress" : status,
        count: count ?? 0,
      };
    }),
  );

  const { data: questionRows } = await supabase
    .from("tickets")
    .select("user_question, subject")
    .not("user_question", "is", null)
    .limit(500);

  const questionCounts = new Map<string, number>();
  for (const row of (questionRows ?? []) as TicketQuestionRow[]) {
    const question = (row.user_question ?? row.subject).trim();
    if (!question) continue;
    questionCounts.set(question, (questionCounts.get(question) ?? 0) + 1);
  }

  const topQuestions = [...questionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([question, count]) => ({ question, count }));

  const { data: dailyFromRpc } = await supabase.rpc("get_daily_tickets", {
    days: 7,
  });

  let dailyTickets = ((dailyFromRpc ?? []) as DailyTicketRow[]).map((row) => ({
    date: normalizeDateKey(row.date),
    count: Number(row.count) || 0,
  }));

  if (!dailyTickets.length) {
    const { data: recentTickets } = await supabase
      .from("tickets")
      .select("created_at")
      .gte("created_at", weekAgo);

    const counts = new Map<string, number>();
    for (const ticket of recentTickets ?? []) {
      const createdAt = ticket.created_at as string;
      const key = normalizeDateKey(createdAt);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    dailyTickets = [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, count]) => ({ date, count }));
  }

  return NextResponse.json({
    totalChatsWeek: totalChats,
    aiResolutionRate,
    topQuestions,
    ticketsByStatus,
    dailyTickets,
  });
}

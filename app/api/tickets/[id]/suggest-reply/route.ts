import { NextResponse } from "next/server";
import { generateGroundedAnswer } from "@/lib/rag/grounded-answer";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };

type Body = {
  matchCount?: number;
};

function buildTicketQuery(
  subject: string,
  messages: { role: string; content: string }[],
): string {
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const parts = [`Support ticket: ${subject}`];
  if (lastUser?.content?.trim()) {
    parts.push(`Latest customer message:\n${lastUser.content.trim()}`);
  } else if (messages.length) {
    const tail = messages.slice(-6);
    parts.push(
      "Recent thread:\n" +
        tail.map((m) => `${m.role}: ${m.content}`).join("\n"),
    );
  }
  return parts.join("\n\n");
}

export async function POST(request: Request, ctx: RouteContext) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "Missing ticket id" }, { status: 400 });
  }

  let body: Body = {};
  try {
    const raw = await request.json();
    body = (raw ?? {}) as Body;
  } catch {
    body = {};
  }

  const matchCount = Math.min(Math.max(Number(body.matchCount) || 8, 1), 24);

  const supabase = createAdminClient();
  const { data: ticket, error: tErr } = await supabase
    .from("tickets")
    .select("id, subject, status")
    .eq("id", id)
    .maybeSingle();

  if (tErr) {
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }
  if (!ticket) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: msgs, error: mErr } = await supabase
    .from("ticket_messages")
    .select("role, content")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  const query = buildTicketQuery(
    ticket.subject as string,
    (msgs ?? []) as { role: string; content: string }[],
  );

  try {
    const result = await generateGroundedAnswer(query, { matchCount });
    return NextResponse.json({
      ticketId: ticket.id,
      draft: result.answer,
      citations: result.citations,
      model: result.model,
      matchCount: result.matchCount,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Suggest failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

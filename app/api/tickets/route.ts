import { NextResponse } from "next/server";
import { logSupportEvent } from "@/lib/analytics/log-event";
import { dispatchN8nEvent } from "@/lib/n8n";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high"] as const;
const ROLES = ["user", "assistant", "agent", "system"] as const;

type Status = (typeof STATUSES)[number];
type Priority = (typeof PRIORITIES)[number];
type Role = (typeof ROLES)[number];

function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

function isPriority(v: unknown): v is Priority {
  return typeof v === "string" && (PRIORITIES as readonly string[]).includes(v);
}

function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

export async function GET(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 40, 1), 100);

  const supabase = createAdminClient();
  let q = supabase
    .from("tickets")
    .select(
      "id, subject, status, priority, assignee, requester_email, created_at, updated_at",
    )
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (status && isStatus(status)) {
    q = q.eq("status", status);
  }

  const { data, error } = await q;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tickets: data ?? [] });
}

type CreateBody = {
  subject: string;
  status?: string;
  priority?: string;
  assignee?: string | null;
  requesterEmail?: string | null;
  initialMessage?: { role: string; content: string };
};

export async function POST(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  if (!subject) {
    return NextResponse.json({ error: "`subject` is required" }, { status: 400 });
  }

  const status = isStatus(body.status) ? body.status : "open";
  const priority = isPriority(body.priority) ? body.priority : "normal";
  const assignee =
    typeof body.assignee === "string" && body.assignee.trim()
      ? body.assignee.trim()
      : null;
  const requester_email =
    typeof body.requesterEmail === "string" && body.requesterEmail.trim()
      ? body.requesterEmail.trim()
      : null;

  const supabase = createAdminClient();

  const { data: ticket, error: tErr } = await supabase
    .from("tickets")
    .insert({
      subject,
      status,
      priority,
      assignee,
      requester_email,
      user_question:
        typeof body.initialMessage?.content === "string" && body.initialMessage.content.trim()
          ? body.initialMessage.content.trim().slice(0, 500)
          : subject,
    })
    .select(
      "id, subject, status, priority, assignee, requester_email, user_question, metadata, created_at, updated_at",
    )
    .single();

  if (tErr || !ticket) {
    return NextResponse.json(
      { error: tErr?.message ?? "Failed to create ticket" },
      { status: 500 },
    );
  }

  let firstMessage = null;
  if (body.initialMessage) {
    const role = isRole(body.initialMessage.role)
      ? body.initialMessage.role
      : "user";
    const content =
      typeof body.initialMessage.content === "string"
        ? body.initialMessage.content.trim()
        : "";
    if (content) {
      const { data: msg, error: mErr } = await supabase
        .from("ticket_messages")
        .insert({ ticket_id: ticket.id, role, content })
        .select("id, role, content, created_at")
        .single();
      if (!mErr) firstMessage = msg;
    }
  }

  dispatchN8nEvent({
    type: "ticket.created",
    ticket: ticket as unknown as Record<string, unknown>,
    firstMessage,
  });

  await logSupportEvent({
    eventType: "ticket_created",
    queryText: subject,
    ticketId: ticket.id,
    metadata: { source: "admin_or_manual" },
  });

  return NextResponse.json({ ticket, firstMessage });
}

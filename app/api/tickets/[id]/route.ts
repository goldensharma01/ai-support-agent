import { NextResponse } from "next/server";
import { dispatchN8nEvent } from "@/lib/n8n";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

const STATUSES = ["open", "pending", "resolved", "closed"] as const;
const PRIORITIES = ["low", "normal", "high"] as const;

type Status = (typeof STATUSES)[number];
type Priority = (typeof PRIORITIES)[number];

function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

function isPriority(v: unknown): v is Priority {
  return typeof v === "string" && (PRIORITIES as readonly string[]).includes(v);
}

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: RouteContext) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "Missing ticket id" }, { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: ticket, error: tErr } = await supabase
    .from("tickets")
    .select(
      "id, subject, status, priority, assignee, requester_email, metadata, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (tErr) {
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }
  if (!ticket) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: messages, error: mErr } = await supabase
    .from("ticket_messages")
    .select("id, role, content, metadata, created_at")
    .eq("ticket_id", id)
    .order("created_at", { ascending: true });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ ticket, messages: messages ?? [] });
}

type PatchBody = {
  status?: string;
  priority?: string;
  assignee?: string | null;
};

export async function PATCH(request: Request, ctx: RouteContext) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "Missing ticket id" }, { status: 400 });
  }

  let body: PatchBody;
  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (!isStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    patch.status = body.status;
  }
  if (body.priority !== undefined) {
    if (!isPriority(body.priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }
    patch.priority = body.priority;
  }
  if (body.assignee !== undefined) {
    patch.assignee =
      typeof body.assignee === "string" && body.assignee.trim()
        ? body.assignee.trim()
        : null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  patch.updated_at = new Date().toISOString();

  const supabase = createAdminClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    .update(patch)
    .eq("id", id)
    .select(
      "id, subject, status, priority, assignee, requester_email, created_at, updated_at",
    )
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!ticket) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  dispatchN8nEvent({
    type: "ticket.updated",
    ticketId: id,
    changes: patch,
  });

  return NextResponse.json({ ticket });
}

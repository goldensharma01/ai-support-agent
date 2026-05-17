import { NextResponse } from "next/server";
import { dispatchN8nEvent } from "@/lib/n8n";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

const ROLES = ["user", "assistant", "agent", "system"] as const;
type Role = (typeof ROLES)[number];

function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

type RouteContext = { params: Promise<{ id: string }> };

type MessageBody = {
  role: string;
  content: string;
  metadata?: Record<string, unknown>;
};

export async function POST(request: Request, ctx: RouteContext) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const { id: ticketId } = await ctx.params;
  if (!ticketId) {
    return NextResponse.json({ error: "Missing ticket id" }, { status: 400 });
  }

  let body: MessageBody;
  try {
    body = (await request.json()) as MessageBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const role = isRole(body.role) ? body.role : null;
  if (!role) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content) {
    return NextResponse.json({ error: "`content` is required" }, { status: 400 });
  }

  const metadata =
    body.metadata &&
    typeof body.metadata === "object" &&
    !Array.isArray(body.metadata)
      ? body.metadata
      : {};

  const supabase = createAdminClient();

  const { data: exists } = await supabase
    .from("tickets")
    .select("id")
    .eq("id", ticketId)
    .maybeSingle();

  if (!exists) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  const { data: message, error } = await supabase
    .from("ticket_messages")
    .insert({ ticket_id: ticketId, role, content, metadata })
    .select("id, role, content, metadata, created_at")
    .single();

  if (error || !message) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to add message" },
      { status: 500 },
    );
  }

  dispatchN8nEvent({
    type: "ticket.message.created",
    ticketId,
    message: message as unknown as Record<string, unknown>,
  });

  return NextResponse.json({ message });
}

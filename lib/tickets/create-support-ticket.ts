import { dispatchN8nEvent } from "@/lib/n8n";
import { createAdminClient } from "@/lib/supabase/admin";

export type CreateSupportTicketInput = {
  subject: string;
  requesterEmail?: string | null;
  initialMessage: string;
  metadata?: Record<string, unknown>;
  priority?: "low" | "normal" | "high";
  userQuestion?: string | null;
};

export async function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<{ ticketId: string; subject: string }> {
  const supabase = createAdminClient();
  const subject = input.subject.trim();
  if (!subject) {
    throw new Error("subject is required");
  }

  const { data: ticket, error: tErr } = await supabase
    .from("tickets")
    .insert({
      subject,
      status: "open",
      priority: input.priority ?? "normal",
      requester_email: input.requesterEmail?.trim() || null,
      user_question: input.userQuestion?.trim() || subject,
      metadata: input.metadata ?? {},
    })
    .select("id, subject, status, priority, requester_email, user_question, metadata, created_at, updated_at")
    .single();

  if (tErr || !ticket) {
    throw new Error(tErr?.message ?? "Failed to create ticket");
  }

  const content = input.initialMessage.trim();
  let firstMessage = null;
  if (content) {
    const { data: msg, error: mErr } = await supabase
      .from("ticket_messages")
      .insert({
        ticket_id: ticket.id,
        role: "user",
        content,
        metadata: { source: input.metadata?.source ?? "chat" },
      })
      .select("id, role, content, created_at")
      .single();
    if (!mErr) firstMessage = msg;
  }

  dispatchN8nEvent({
    type: "ticket.created",
    ticket: ticket as unknown as Record<string, unknown>,
    firstMessage,
  });

  return { ticketId: ticket.id, subject: ticket.subject };
}

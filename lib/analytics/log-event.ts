import { createAdminClient } from "@/lib/supabase/admin";

export type SupportEventType =
  | "page_visit"
  | "chat_query"
  | "chat_answered"
  | "chat_unanswered"
  | "ticket_created"
  | "ticket_auto_created";

export type LogSupportEventInput = {
  eventType: SupportEventType;
  visitorId?: string | null;
  queryText?: string | null;
  answerPreview?: string | null;
  ticketId?: string | null;
  pagePath?: string | null;
  metadata?: Record<string, unknown>;
};

/** Best-effort analytics write; never throws to callers. */
export async function logSupportEvent(input: LogSupportEventInput): Promise<void> {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("support_events").insert({
      visitor_id: input.visitorId?.trim() || null,
      event_type: input.eventType,
      query_text: input.queryText?.trim() || null,
      answer_preview: input.answerPreview?.trim().slice(0, 500) || null,
      ticket_id: input.ticketId ?? null,
      page_path: input.pagePath?.trim() || null,
      metadata: input.metadata ?? {},
    });
    if (error) {
      console.warn("[analytics]", error.message);
    }
  } catch (e) {
    console.warn("[analytics]", e instanceof Error ? e.message : "log failed");
  }
}

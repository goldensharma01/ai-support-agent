export type N8nPayload =
  | {
      type: "ticket.created";
      ticket: Record<string, unknown>;
      firstMessage?: unknown | null;
    }
  | {
      type: "ticket.updated";
      ticketId: string;
      changes: Record<string, unknown>;
    }
  | {
      type: "ticket.message.created";
      ticketId: string;
      message: Record<string, unknown>;
    }
  | { type: "automation.ping"; message: string };

function webhookHeaders(): HeadersInit {
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  return {
    "Content-Type": "application/json",
    ...(secret ? { "x-n8n-webhook-secret": secret } : {}),
  };
}

function stringFromRecord(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function recordFromUnknown(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function dispatchWhatsAppTicketNotification(payload: N8nPayload): void {
  if (payload.type !== "ticket.created") return;
  if (process.env.NEXT_PUBLIC_WHATSAPP_ENABLED !== "true") return;

  const url = process.env.N8N_WHATSAPP_WEBHOOK_URL?.trim();
  if (!url) return;

  const ticketId = stringFromRecord(payload.ticket, "id");
  if (!ticketId) return;

  const metadata = recordFromUnknown(payload.ticket.metadata);
  const firstMessage = recordFromUnknown(payload.firstMessage);
  const question =
    stringFromRecord(payload.ticket, "user_question") ??
    stringFromRecord(payload.ticket, "subject") ??
    (firstMessage ? stringFromRecord(firstMessage, "content") : null) ??
    "";
  const userPhone =
    stringFromRecord(payload.ticket, "user_phone") ??
    (metadata ? stringFromRecord(metadata, "userPhone") : null) ??
    (metadata ? stringFromRecord(metadata, "user_phone") : null) ??
    "";

  void fetch(url, {
    method: "POST",
    headers: webhookHeaders(),
    body: JSON.stringify({
      ticketId,
      question,
      userPhone,
      message: `Aapka ticket #${ticketId} register ho gaya hai. Hamari team 24 ghante mein contact karegi.`,
    }),
  }).catch(() => {});
}

/** Fire-and-forget: failures are swallowed so ticket APIs stay fast. */
export function dispatchN8nEvent(payload: N8nPayload): void {
  const url = process.env.N8N_WEBHOOK_URL?.trim();
  dispatchWhatsAppTicketNotification(payload);
  if (!url) return;

  const body = JSON.stringify({
    ...payload,
    sentAt: new Date().toISOString(),
  });

  void fetch(url, {
    method: "POST",
    headers: webhookHeaders(),
    body,
  }).catch(() => {});
}

export async function probeN8nWebhook(): Promise<{
  ok: boolean;
  skipped?: boolean;
  status?: number;
  error?: string;
}> {
  const url = process.env.N8N_WEBHOOK_URL?.trim();
  if (!url) {
    return { ok: true, skipped: true };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: webhookHeaders(),
      body: JSON.stringify({
        type: "automation.ping",
        message: "ai-support-agent ping",
        sentAt: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    }
    return { ok: true, status: res.status };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Webhook request failed",
    };
  }
}

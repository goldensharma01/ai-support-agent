import { NextResponse } from "next/server";
import { probeN8nWebhook } from "@/lib/n8n";
import { requireIngestSecret } from "@/lib/require-ingest-secret";

export async function POST(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const result = await probeN8nWebhook();
  return NextResponse.json(result);
}

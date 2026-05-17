import { NextResponse } from "next/server";
import {
  isMissingKnowledgeSchemaError,
  knowledgeSetupMessage,
} from "@/lib/knowledge-schema-error";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  const supabase = createAdminClient();

  const { data: sources, error: sourcesError } = await supabase
    .from("knowledge_sources")
    .select("id, title, created_at, metadata")
    .order("created_at", { ascending: false })
    .limit(50);

  if (sourcesError) {
    if (isMissingKnowledgeSchemaError(sourcesError.message)) {
      return NextResponse.json(
        { error: knowledgeSetupMessage(), setupRequired: true },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: sourcesError.message }, { status: 500 });
  }

  const ids = (sources ?? []).map((s) => s.id);

  const counts = new Map<string, number>();
  if (ids.length) {
    const { data: agg, error: aggError } = await supabase
      .from("knowledge_chunks")
      .select("source_id")
      .in("source_id", ids);

    if (aggError) {
      if (isMissingKnowledgeSchemaError(aggError.message)) {
        return NextResponse.json(
          { error: knowledgeSetupMessage(), setupRequired: true },
          { status: 503 },
        );
      }
      return NextResponse.json({ error: aggError.message }, { status: 500 });
    }

    for (const row of agg ?? []) {
      const sid = row.source_id as string;
      counts.set(sid, (counts.get(sid) ?? 0) + 1);
    }
  }

  return NextResponse.json({
    sources: (sources ?? []).map((s) => ({
      ...s,
      chunkCount: counts.get(s.id) ?? 0,
    })),
  });
}

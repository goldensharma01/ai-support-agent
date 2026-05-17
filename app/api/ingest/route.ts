import { NextResponse } from "next/server";
import { chunkText } from "@/lib/chunking";
import { embedTexts } from "@/lib/embeddings/openai";
import {
  isMissingKnowledgeSchemaError,
  knowledgeSetupMessage,
} from "@/lib/knowledge-schema-error";
import { toPgVector } from "@/lib/pgvector";
import { requireIngestSecret } from "@/lib/require-ingest-secret";
import { createAdminClient } from "@/lib/supabase/admin";

type IngestBody = {
  title?: string;
  text: string;
  sourceType?: string;
  fileName?: string;
  chunkSize?: number;
  chunkOverlap?: number;
};

export async function POST(request: Request) {
  const authError = requireIngestSecret(request);
  if (authError) return authError;

  let body: IngestBody;
  try {
    body = (await request.json()) as IngestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json({ error: "`text` is required" }, { status: 400 });
  }

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : "Untitled source";

  const chunks = chunkText(text, {
    chunkSize: body.chunkSize,
    chunkOverlap: body.chunkOverlap,
  });

  if (!chunks.length) {
    return NextResponse.json({ error: "No chunks produced" }, { status: 400 });
  }

  let embeddings: number[][];
  try {
    embeddings = await embedTexts(chunks);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Embedding failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (embeddings.length !== chunks.length) {
    return NextResponse.json(
      { error: "Embedding count mismatch" },
      { status: 502 },
    );
  }

  const supabase = createAdminClient();

  const { data: source, error: sourceError } = await supabase
    .from("knowledge_sources")
    .insert({
      title,
      metadata: {
        char_count: text.length,
        source_type:
          typeof body.sourceType === "string" && body.sourceType.trim()
            ? body.sourceType.trim()
            : "manual_text",
        file_name:
          typeof body.fileName === "string" && body.fileName.trim()
            ? body.fileName.trim()
            : null,
      },
    })
    .select("id")
    .single();

  if (sourceError || !source) {
    if (sourceError?.message && isMissingKnowledgeSchemaError(sourceError.message)) {
      return NextResponse.json(
        { error: knowledgeSetupMessage(), setupRequired: true },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: sourceError?.message ?? "Failed to create source" },
      { status: 500 },
    );
  }

  const rows = chunks.map((content, i) => ({
    source_id: source.id,
    chunk_index: i,
    content,
    embedding: toPgVector(embeddings[i] ?? []),
  }));

  const { error: chunkError } = await supabase.from("knowledge_chunks").insert(rows);

  if (chunkError) {
    await supabase.from("knowledge_sources").delete().eq("id", source.id);
    if (isMissingKnowledgeSchemaError(chunkError.message)) {
      return NextResponse.json(
        { error: knowledgeSetupMessage(), setupRequired: true },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: chunkError.message },
      { status: 500 },
    );
  }

  return NextResponse.json({
    sourceId: source.id,
    title,
    chunkCount: chunks.length,
  });
}

import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { languageName, type SupportedLanguageCode } from "@/lib/chat/language";
import { embedQuery } from "@/lib/embeddings/openai";
import { toPgVector } from "@/lib/pgvector";
import { createAdminClient } from "@/lib/supabase/admin";

type MatchRow = {
  chunk_id: string;
  source_id: string;
  chunk_index: number;
  content: string;
  source_title: string;
  distance: number;
};

export type RagCitation = {
  chunkId: string;
  sourceId: string;
  chunkIndex: number;
  sourceTitle: string;
  distance: number;
  excerpt: string;
};

export type GroundedAnswer = {
  answer: string;
  citations: RagCitation[];
  model: string;
  matchCount: number;
};

const DEFAULT_OPENAI_CHAT_MODEL = "gpt-4o-mini";
const DEFAULT_GROQ_CHAT_MODEL = "groq/compound-mini";

type AiProvider = "openai" | "groq";

function getAiProvider(): AiProvider {
  return (process.env.AI_PROVIDER ?? "openai").toString().toLowerCase() as AiProvider;
}

function getChatApiKey(): string {
  const provider = getAiProvider();
  if (provider === "groq") {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error("GROQ_API_KEY is not set");
    }
    return apiKey;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not set");
  }
  return apiKey;
}

function getChatModel(): string {
  const provider = getAiProvider();
  if (provider === "groq") {
    return (process.env.GROQ_CHAT_MODEL || DEFAULT_GROQ_CHAT_MODEL).toString();
  }
  return (process.env.OPENAI_CHAT_MODEL || DEFAULT_OPENAI_CHAT_MODEL).toString();
}

function buildContext(matches: MatchRow[]): string {
  return matches
    .map((m, i) => {
      return `[#${i + 1}] Source: ${m.source_title}\n${m.content}`;
    })
    .join("\n\n---\n\n");
}

async function createChatCompletion(
  model: string,
  messages: ChatCompletionMessageParam[],
) {
  const provider = getAiProvider();
  const apiKey = getChatApiKey();

  if (provider === "groq") {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages }),
    });

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(
        `Groq chat failed: ${payload.error?.message ?? response.statusText}`,
      );
    }

    return payload;
  }

  const client = new OpenAI({ apiKey });
  return await client.chat.completions.create({
    model,
    temperature: 0.2,
    messages,
  });
}

function isPlaceholderKnowledge(content: string) {
  return /Paste the readable text, policy details, product data, or final support answer/i.test(
    content,
  );
}

function cleanMatches(rows: MatchRow[]) {
  return rows.filter((row) => !isPlaceholderKnowledge(row.content));
}

function placeholderOnlyAnswer(query: string, rows: MatchRow[]): GroundedAnswer | null {
  if (!rows.length || rows.some((row) => !isPlaceholderKnowledge(row.content))) {
    return null;
  }

  const sourceNames = [...new Set(rows.map((row) => row.source_title))].join(", ");
  return {
    answer: `I found a knowledge source for "${query}" (${sourceNames}), but the saved content is only an upload placeholder. Please paste or upload the actual PDF text in the Knowledge section, then ask again.`,
    citations: rows.slice(0, 3).map((m) => ({
      chunkId: m.chunk_id,
      sourceId: m.source_id,
      chunkIndex: m.chunk_index,
      sourceTitle: m.source_title,
      distance: m.distance,
      excerpt: m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content,
    })),
    model: getChatModel(),
    matchCount: rows.length,
  };
}

function queryTerms(query: string) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter((term) => term.length >= 3)
    .slice(0, 6);
}

async function lexicalKnowledgeMatches(query: string, limit: number): Promise<MatchRow[]> {
  const terms = queryTerms(query);
  if (!terms.length) return [];

  const supabase = createAdminClient();
  const sourceTitleFilter = terms.map((term) => `title.ilike.%${term}%`).join(",");
  const contentFilter = terms.map((term) => `content.ilike.%${term}%`).join(",");

  const { data: titleSources } = await supabase
    .from("knowledge_sources")
    .select("id, title")
    .or(sourceTitleFilter)
    .limit(limit);

  const sourceIds = (titleSources ?? []).map((s) => s.id as string);
  const sourceTitleById = new Map(
    (titleSources ?? []).map((s) => [s.id as string, s.title as string]),
  );

  const rows: MatchRow[] = [];
  if (sourceIds.length) {
    const { data: chunks } = await supabase
      .from("knowledge_chunks")
      .select("id, source_id, chunk_index, content")
      .in("source_id", sourceIds)
      .limit(limit);

    for (const chunk of chunks ?? []) {
      rows.push({
        chunk_id: chunk.id as string,
        source_id: chunk.source_id as string,
        chunk_index: chunk.chunk_index as number,
        content: chunk.content as string,
        source_title: sourceTitleById.get(chunk.source_id as string) ?? "Knowledge source",
        distance: 0.25,
      });
    }
  }

  const { data: contentChunks } = await supabase
    .from("knowledge_chunks")
    .select("id, source_id, chunk_index, content, knowledge_sources(title)")
    .or(contentFilter)
    .limit(limit);

  for (const chunk of contentChunks ?? []) {
    if (rows.some((row) => row.chunk_id === chunk.id)) continue;
    const source = chunk.knowledge_sources as { title?: string } | null;
    rows.push({
      chunk_id: chunk.id as string,
      source_id: chunk.source_id as string,
      chunk_index: chunk.chunk_index as number,
      content: chunk.content as string,
      source_title: source?.title ?? "Knowledge source",
      distance: 0.25,
    });
  }

  return rows.slice(0, limit);
}

function mergeMatches(primary: MatchRow[], fallback: MatchRow[]) {
  const seen = new Set<string>();
  const merged: MatchRow[] = [];
  for (const row of [...fallback, ...primary]) {
    if (seen.has(row.chunk_id)) continue;
    seen.add(row.chunk_id);
    merged.push(row);
  }
  return merged;
}

export async function generateGroundedAnswer(
  query: string,
  options?: { matchCount?: number; language?: SupportedLanguageCode },
): Promise<GroundedAnswer> {
  const matchCount = Math.min(
    Math.max(options?.matchCount ?? 8, 1),
    24,
  );

  const provider = getAiProvider();
  const responseLanguage = languageName(options?.language ?? "en");

  if (provider === "groq") {
    let rows: MatchRow[] = [];
    try {
      const queryEmbedding = await embedQuery(query);
      const supabase = createAdminClient();
      const { data: matches } = await supabase.rpc("match_knowledge_chunks", {
        query_embedding: toPgVector(queryEmbedding),
        match_count: matchCount,
      });
      rows = (matches ?? []) as MatchRow[];
      if (!rows.length || Math.min(...rows.map((r) => r.distance)) > 0.7) {
        rows = mergeMatches(rows, await lexicalKnowledgeMatches(query, matchCount));
      }
    } catch {
      rows = await lexicalKnowledgeMatches(query, matchCount);
    }

    const placeholderAnswer = placeholderOnlyAnswer(query, rows);
    if (placeholderAnswer) return placeholderAnswer;
    rows = cleanMatches(rows);

    const citations: RagCitation[] = rows.map((m) => ({
      chunkId: m.chunk_id,
      sourceId: m.source_id,
      chunkIndex: m.chunk_index,
      sourceTitle: m.source_title,
      distance: m.distance,
      excerpt:
        m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content,
    }));
    const contextBlock =
      rows.length > 0
        ? buildContext(rows)
        : "(No matching knowledge chunks were retrieved from the database.)";
    const model = getChatModel();
    const system = `You are a careful customer-support assistant.

Rules:
- Always respond in ${responseLanguage} language.
- Answer ONLY using information in the CONTEXT when it is sufficient.
- If CONTEXT is empty or insufficient, say you do not have enough documented information.
- Do not invent citations or facts.`;

    const user = `USER QUESTION:\n${query}\n\nCONTEXT:\n${contextBlock}`;
    const completion = await createChatCompletion(model, [
      { role: "system", content: system },
      { role: "user", content: user },
    ]);

    let answer =
      completion.choices?.[0]?.message?.content?.trim() ??
      completion.choices?.[0]?.content?.trim() ??
      "";
    if (!answer) {
      answer = "The model returned an empty response.";
    }

    return {
      answer,
      citations,
      model,
      matchCount: rows.length,
    };
  }

  const queryEmbedding = await embedQuery(query);
  const supabase = createAdminClient();
  const { data: matches, error: rpcError } = await supabase.rpc(
    "match_knowledge_chunks",
    {
      query_embedding: toPgVector(queryEmbedding),
      match_count: matchCount,
    },
  );

  if (rpcError) {
    throw new Error(rpcError.message);
  }

  const rows = (matches ?? []) as MatchRow[];
  const finalRows =
    !rows.length || Math.min(...rows.map((r) => r.distance)) > 0.7
      ? mergeMatches(rows, await lexicalKnowledgeMatches(query, matchCount))
      : rows;
  const placeholderAnswer = placeholderOnlyAnswer(query, finalRows);
  if (placeholderAnswer) return placeholderAnswer;
  const usableRows = cleanMatches(finalRows);
  const citations: RagCitation[] = usableRows.map((m) => ({
    chunkId: m.chunk_id,
    sourceId: m.source_id,
    chunkIndex: m.chunk_index,
    sourceTitle: m.source_title,
    distance: m.distance,
    excerpt:
      m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content,
  }));

  const model = getChatModel();
  const contextBlock =
    usableRows.length > 0
      ? buildContext(usableRows)
      : "(No matching knowledge chunks were retrieved from the database.)";

  const system = `You are a careful customer-support assistant.

Rules:
- Always respond in ${responseLanguage} language.
- Answer ONLY using information in the CONTEXT below when it is sufficient.
- If CONTEXT is empty or insufficient, say you do not have enough documented information and suggest what the user could clarify or where to look internally.
- When you use facts from CONTEXT, cite them inline using the bracket labels like [#1], [#2] that appear in CONTEXT.
- Be concise and professional.`;

  const user = `USER QUESTION:\n${query}\n\nCONTEXT:\n${contextBlock}`;

  const completion = await createChatCompletion(model, [
    { role: "system", content: system },
    { role: "user", content: user },
  ]);

  let answer =
    completion.choices?.[0]?.message?.content?.trim() ??
    completion.choices?.[0]?.content?.trim() ??
    "";
  if (!answer) {
    answer = "The model returned an empty response.";
  }

  return {
    answer,
    citations,
    model,
    matchCount: usableRows.length,
  };
}

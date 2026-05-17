import OpenAI from "openai";

const DEFAULT_OPENAI_MODEL = "text-embedding-3-small";
const DEFAULT_GROQ_MODEL = "groq-embedding-mini";
const VECTOR_SIZE = 1536;
const BATCH = 64;

type AiProvider = "openai" | "groq";

function getAiProvider(): AiProvider {
  return (process.env.AI_PROVIDER ?? "openai").toString().toLowerCase() as AiProvider;
}

function getApiKey(): string {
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

function getModel(): string {
  const provider = getAiProvider();
  if (provider === "groq") {
    return (process.env.GROQ_EMBEDDING_MODEL || DEFAULT_GROQ_MODEL).toString();
  }
  return (process.env.OPENAI_EMBEDDING_MODEL || DEFAULT_OPENAI_MODEL).toString();
}

async function embedWithGroq(texts: string[]): Promise<number[][]> {
  const apiKey = getApiKey();
  const model = getModel();
  const response = await fetch("https://api.groq.com/openai/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, input: texts }),
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(
      `Groq embeddings failed: ${payload.error?.message ?? response.statusText}`,
    );
  }

  const vectors: number[][] = [];
  for (const item of payload.data ?? []) {
    if (!Array.isArray(item.embedding)) {
      throw new Error("Groq embeddings response missing embedding data");
    }
    vectors.push(item.embedding);
  }
  return vectors;
}

function hashToken(token: string): number {
  let hash = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function localEmbedding(text: string): number[] {
  const vector = Array.from({ length: VECTOR_SIZE }, () => 0);
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter(Boolean);

  for (const token of tokens.length ? tokens : [text.toLowerCase()]) {
    const hash = hashToken(token);
    const index = hash % VECTOR_SIZE;
    const sign = hash & 1 ? 1 : -1;
    vector[index] += sign;
  }

  const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => Number((v / magnitude).toFixed(8)));
}

function embedLocally(texts: string[]): number[][] {
  return texts.map(localEmbedding);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const provider = getAiProvider();
  if (provider === "groq") {
    try {
      return await embedWithGroq(texts);
    } catch (e) {
      console.warn(
        "[embeddings] Groq embedding failed; using local fallback vectors",
        e instanceof Error ? e.message : e,
      );
      return embedLocally(texts);
    }
  }

  const apiKey = getApiKey();
  const model = getModel();
  const client = new OpenAI({ apiKey });
  const vectors: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH);
    const res = await client.embeddings.create({
      model,
      input: batch,
    });
    const byIndex = [...res.data].sort((a, b) => a.index - b.index);
    for (const row of byIndex) {
      vectors.push(row.embedding);
    }
  }

  return vectors;
}

export async function embedQuery(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Query text is empty");
  }
  const [vector] = await embedTexts([trimmed]);
  if (!vector) {
    throw new Error("No embedding returned for query");
  }
  return vector;
}

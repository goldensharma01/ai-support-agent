export function isMissingKnowledgeSchemaError(message: string) {
  return (
    message.includes("knowledge_sources") ||
    message.includes("knowledge_chunks") ||
    message.includes("match_knowledge_chunks") ||
    message.includes("schema cache")
  );
}

export function knowledgeSetupMessage() {
  return [
    "Knowledge base tables are missing in Supabase.",
    "Run migrations 00001_enable_extensions.sql, 00002_knowledge_ingestion.sql, and 00003_rag_match.sql in Supabase SQL Editor.",
  ].join(" ");
}

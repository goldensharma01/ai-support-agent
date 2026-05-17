-- Knowledge sources + chunked embeddings for RAG ingestion (Phase 2).

create table if not exists public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.knowledge_sources (id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  embedding vector(1536) not null,
  created_at timestamptz not null default now(),
  unique (source_id, chunk_index)
);

create index if not exists knowledge_chunks_source_id_idx
  on public.knowledge_chunks (source_id);

create index if not exists knowledge_chunks_embedding_idx
  on public.knowledge_chunks
  using hnsw (embedding vector_cosine_ops);

alter table public.knowledge_sources enable row level security;
alter table public.knowledge_chunks enable row level security;

-- No policies: only service role / postgres (bypass) until auth-backed policies land.

comment on table public.knowledge_sources is 'Logical documents or pasted knowledge for support RAG.';
comment on table public.knowledge_chunks is 'Chunked text with OpenAI text-embedding-3-small (1536 dims).';

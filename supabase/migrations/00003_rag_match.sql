-- Phase 3: vector similarity search for RAG (cosine distance via <=>).

create or replace function public.match_knowledge_chunks(
  query_embedding vector(1536),
  match_count integer default 8
)
returns table (
  chunk_id uuid,
  source_id uuid,
  chunk_index integer,
  content text,
  source_title text,
  distance double precision
)
language sql
stable
as $$
  select
    c.id as chunk_id,
    c.source_id,
    c.chunk_index,
    c.content,
    s.title as source_title,
    (c.embedding <=> query_embedding) as distance
  from public.knowledge_chunks c
  join public.knowledge_sources s on s.id = c.source_id
  order by c.embedding <=> query_embedding
  limit least(coalesce(match_count, 8), 32);
$$;

comment on function public.match_knowledge_chunks is 'Nearest knowledge chunks by cosine distance (pgvector <=>).';

grant execute on function public.match_knowledge_chunks(vector, integer) to service_role;
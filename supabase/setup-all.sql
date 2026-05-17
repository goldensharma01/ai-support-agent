-- Run this entire file once in Supabase → SQL Editor (New query → Paste → Run)
-- Order: extensions → knowledge → RAG function → tickets

-- 00001
create extension if not exists vector;

-- 00002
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

-- 00003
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

grant execute on function public.match_knowledge_chunks(vector, integer) to service_role;

-- 00004
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  status text not null default 'open' check (status in ('open', 'pending', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  assignee text,
  requester_email text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'agent', 'system')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists tickets_updated_at_idx
  on public.tickets (updated_at desc);

create index if not exists ticket_messages_ticket_created_idx
  on public.ticket_messages (ticket_id, created_at);

create or replace function public.touch_ticket_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.tickets set updated_at = now() where id = new.ticket_id;
  return new;
end;
$$;

drop trigger if exists ticket_messages_touch_ticket on public.ticket_messages;
create trigger ticket_messages_touch_ticket
  after insert on public.ticket_messages
  for each row
  execute function public.touch_ticket_updated_at();

alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;

-- 00005 analytics
create table if not exists public.support_events (
  id uuid primary key default gen_random_uuid(),
  visitor_id text,
  event_type text not null check (
    event_type in (
      'page_visit',
      'chat_query',
      'chat_answered',
      'chat_unanswered',
      'ticket_created',
      'ticket_auto_created'
    )
  ),
  query_text text,
  answer_preview text,
  ticket_id uuid references public.tickets (id) on delete set null,
  page_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists support_events_created_at_idx
  on public.support_events (created_at desc);

create index if not exists support_events_type_idx
  on public.support_events (event_type, created_at desc);

create index if not exists support_events_visitor_idx
  on public.support_events (visitor_id);

alter table public.support_events enable row level security;

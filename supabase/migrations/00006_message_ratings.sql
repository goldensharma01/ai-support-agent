create table if not exists public.message_ratings (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  message_index integer not null,
  rating text not null check (rating in ('positive', 'negative')),
  created_at timestamptz not null default now()
);

create index if not exists message_ratings_session_idx
  on public.message_ratings (session_id, created_at desc);

create index if not exists message_ratings_created_at_idx
  on public.message_ratings (created_at desc);

alter table public.message_ratings enable row level security;

comment on table public.message_ratings is 'User feedback ratings for AI assistant chat messages.';

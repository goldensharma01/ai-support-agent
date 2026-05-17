create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  visitor_id text,
  query_text text not null,
  answered boolean not null default false,
  ticket_id uuid references public.tickets (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists chat_sessions_created_at_idx
  on public.chat_sessions (created_at desc);

create index if not exists chat_sessions_ticket_idx
  on public.chat_sessions (ticket_id);

alter table public.chat_sessions enable row level security;

alter table public.tickets
  add column if not exists user_question text;

create index if not exists tickets_user_question_idx
  on public.tickets (user_question);

create or replace function public.get_daily_tickets(days int)
returns table(date date, count bigint) as $$
  select date(created_at), count(*)
  from public.tickets
  where created_at > now() - (days || ' days')::interval
  group by date(created_at)
  order by date
$$ language sql;

comment on table public.chat_sessions is 'Chat sessions used for admin analytics.';

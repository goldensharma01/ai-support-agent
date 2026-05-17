-- Homepage / chat analytics for admin dashboard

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

comment on table public.support_events is 'Visitor and chat activity for SupportAI admin analytics.';

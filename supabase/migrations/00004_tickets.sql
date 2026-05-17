-- Phase 4: support tickets + threaded messages.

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

comment on table public.tickets is 'Support tickets (Phase 4).';
comment on table public.ticket_messages is 'Threaded messages on a ticket.';

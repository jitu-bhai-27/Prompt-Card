-- Safe keep-alive heartbeat to prevent Supabase Free Tier 7-day inactivity pause.
-- Exposes ZERO user data; updates only a single timestamp row (id = 1).

create table if not exists public.keep_alive_heartbeat (
  id integer primary key check (id = 1),
  last_ping_at timestamptz not null default now()
);

alter table public.keep_alive_heartbeat enable row level security;
-- Intentionally no direct table RLS policies: accessed only via keep_alive() RPC below.

insert into public.keep_alive_heartbeat (id, last_ping_at)
values (1, now())
on conflict (id) do nothing;

create or replace function public.keep_alive()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  ping_time timestamptz;
begin
  update public.keep_alive_heartbeat
  set last_ping_at = now()
  where id = 1
  returning last_ping_at into ping_time;

  if ping_time is null then
    insert into public.keep_alive_heartbeat (id, last_ping_at)
    values (1, now())
    returning last_ping_at into ping_time;
  end if;

  return ping_time;
end;
$$;

revoke all on function public.keep_alive() from public;
grant execute on function public.keep_alive() to anon, authenticated;

-- Sha reminder notifications: the database part.
-- It lives in its own "sha" schema (a separate drawer) inside the Supabase project "Ken EU".
-- Nothing here reads or changes anything outside that schema, and the schema is not
-- reachable from the public internet: only the sha-push function and the timer below use it.
-- Run once, in the SQL editor (it is safe to run again).

create schema if not exists sha;
revoke all on schema sha from public, anon, authenticated;

-- One row per phone that turned on notifications.
create table if not exists sha.subscriptions (
    endpoint   text primary key,                -- the phone's private push address
    p256dh     text not null,                   -- its encryption keys
    auth       text not null,
    times      text[] not null default '{}',    -- e.g. {09:00,21:30}
    days       text not null default 'daily' check (days in ('daily', 'sunthu', 'weekdays')),
    tz         text not null default 'UTC',     -- the phone's time zone, e.g. Asia/Jerusalem
    title      text not null,                   -- notification text, in the phone's language
    body       text not null,
    url        text not null,                   -- where tapping the notification leads
    lines      text[] not null default '{}',    -- rotating second lines, in the phone's language
    anchors    text[] not null default '{}',    -- optional moment for each time ("After coffee"), same order as times
    action     text not null default '',        -- label of the notification's "Start" button
    last_slot  text,                            -- last reminder sent, e.g. 2026-12-14T09:00 (local)
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
alter table sha.subscriptions enable row level security;
alter table sha.subscriptions add column if not exists lines text[] not null default '{}';
alter table sha.subscriptions add column if not exists anchors text[] not null default '{}';
alter table sha.subscriptions add column if not exists action text not null default '';

-- Sha's own keys (push keys, timer password). Separate from Ken's.
create table if not exists sha.secrets (key text primary key, value text not null);
alter table sha.secrets enable row level security;
insert into sha.secrets values ('cron_token', encode(extensions.gen_random_bytes(24), 'hex'))
    on conflict (key) do nothing;

-- The latest reminder time (local, e.g. '2026-12-14T09:00') this phone should get now and
-- hasn't yet, or null. A reminder counts as due for 10 minutes, so a late timer still delivers it.
create or replace function sha.due_slot(s sha.subscriptions) returns text
language plpgsql stable set search_path = '' as $$
declare
    loc  timestamp;
    t    text;
    at   timestamp;
    dow  int;
    slot text;
    best text;
begin
    loc := now() at time zone s.tz;
    foreach t in array s.times loop
        at := date_trunc('day', loc) + t::time;
        if at > loc then at := at - interval '1 day'; end if;
        continue when loc - at >= interval '10 minutes';
        dow := extract(dow from at);                       -- 0 = Sunday
        continue when s.days = 'sunthu' and dow in (5, 6);
        continue when s.days = 'weekdays' and dow in (0, 6);
        slot := to_char(at, 'YYYY-MM-DD"T"HH24:MI');
        if (s.last_slot is null or slot > s.last_slot) and (best is null or slot > best) then best := slot; end if;
    end loop;
    return best;
exception when others then
    return null;                                           -- a bad time zone never stops the others
end $$;

-- Marks every due phone as sent and hands them to the function, so nobody gets a reminder twice.
-- slot (e.g. '2026-12-14T09:00') tells the function which time it is, for its anchor and line.
drop function if exists sha.claim_due();
create function sha.claim_due()
returns table (endpoint text, p256dh text, auth text, title text, body text, url text,
               slot text, times text[], lines text[], anchors text[], action text)
language sql set search_path = '' as $$
    update sha.subscriptions s set last_slot = sha.due_slot(s)
    where sha.due_slot(s) is not null
    returning s.endpoint, s.p256dh, s.auth, s.title, s.body, s.url, s.last_slot, s.times, s.lines, s.anchors, s.action
$$;

-- The phone's current local minute, used when it subscribes so earlier times today aren't sent late.
create or replace function sha.now_slot(tz text) returns text
language sql stable set search_path = '' as $$
    select to_char(now() at time zone tz, 'YYYY-MM-DD"T"HH24:MI')
$$;

revoke all on all tables in schema sha from public, anon, authenticated;
revoke all on all functions in schema sha from public, anon, authenticated;

-- The timer: every minute it checks whether any phone is due, and only then wakes the function.
select cron.unschedule('sha-reminders') where exists (select 1 from cron.job where jobname = 'sha-reminders');
select cron.schedule('sha-reminders', '* * * * *', $cron$
    select net.http_post(
        url     := 'https://ijzorehlibuhyqwgpvpt.supabase.co/functions/v1/sha-push',
        body    := '{"action":"send"}'::jsonb,
        headers := jsonb_build_object('Content-Type', 'application/json',
                                      'x-sha-token', (select value from sha.secrets where key = 'cron_token'))
    )
    where exists (select 1 from sha.subscriptions s where sha.due_slot(s) is not null)
$cron$);

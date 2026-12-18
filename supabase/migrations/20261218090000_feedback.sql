-- Suggestions for MaskinGo itself (Li, 2026-12-18): anyone, signed in or not,
-- can tell us what to improve from /forslag. This is feedback to MaskinGo, not
-- data of a company, so it has no organization_id and no company can read it.
-- Only the MaskinGo team reads it (Supabase dashboard, and the e-mail to hei@).

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('idea', 'problem', 'other')),
  message text not null check (char_length(message) between 1 and 2000),
  name text check (name is null or char_length(name) between 1 and 100),
  email text check (email is null or char_length(email) <= 254),
  -- The person who was signed in when they wrote, if any (to answer in context).
  user_id uuid references auth.users (id) on delete set null,
  locale text not null default 'nb' check (locale in ('nb', 'en', 'lt'))
);

create index feedback_created_at_idx on public.feedback (created_at desc);

-- No policies and no grants: nobody reads or writes the table through the API.
-- Suggestions come in only through submit_feedback below.
alter table public.feedback enable row level security;

create or replace function public.submit_feedback(
  feedback_kind text,
  feedback_message text,
  feedback_name text default null,
  feedback_email text default null,
  feedback_locale text default 'nb'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_message text := nullif(btrim(regexp_replace(coalesce(feedback_message, ''), '\r\n?', E'\n', 'g')), '');
  clean_name text := nullif(regexp_replace(btrim(coalesce(feedback_name, '')), '\s+', ' ', 'g'), '');
  clean_email text := nullif(lower(btrim(coalesce(feedback_email, ''))), '');
  sender uuid := auth.uid();
  new_id uuid;
begin
  if feedback_kind is null or feedback_kind not in ('idea', 'problem', 'other') then
    raise exception 'Invalid kind' using errcode = '22023', hint = 'invalid_kind';
  end if;
  if clean_message is null or char_length(clean_message) > 2000 then
    raise exception 'Invalid message' using errcode = '22023', hint = 'invalid_message';
  end if;
  if clean_name is not null and char_length(clean_name) > 100 then
    raise exception 'Invalid name' using errcode = '22023', hint = 'invalid_name';
  end if;
  if clean_email is not null and (char_length(clean_email) > 254 or clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Invalid e-mail' using errcode = '22023', hint = 'invalid_email';
  end if;

  -- Against floods: at most 60 suggestions an hour in all, and 5 an hour from
  -- the same e-mail or signed-in person. One at a time, so the count holds.
  perform pg_advisory_xact_lock(hashtext('public.submit_feedback'));
  if (select count(*) from public.feedback f where f.created_at > now() - interval '1 hour') >= 60
    or (select count(*) from public.feedback f
      where f.created_at > now() - interval '1 hour'
        and (f.email = clean_email or f.user_id = sender)) >= 5 then
    raise exception 'Too many suggestions, try again later' using errcode = '54000', hint = 'too_many';
  end if;

  insert into public.feedback (kind, message, name, email, user_id, locale)
  values (
    feedback_kind, clean_message, clean_name, clean_email, sender,
    case when feedback_locale in ('nb', 'en', 'lt') then feedback_locale else 'nb' end
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.submit_feedback(text, text, text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text, text, text) to anon, authenticated;

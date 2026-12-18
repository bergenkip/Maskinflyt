-- Suggestions to MaskinGo (Li, 2026-12-18): anyone may send one, nobody can read them through the API.
-- Synthetic data (.test).
begin;
select plan(12);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000000001', 'eier@fjellkran.test', now());

create function pg_temp.as_user(id text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', id, true),
         set_config('request.jwt.claims', json_build_object('sub', id, 'role', 'authenticated', 'aal', 'aal1')::text, true);
$$;

-- A visitor without an account.
set local role anon;
select isnt(public.submit_feedback('idea', '  Vis ukenummer i kalenderen  ', '  Kari   Nordmann ', 'Kari@Example.TEST', 'en'), null,
  'a visitor can send a suggestion');
select throws_ok($$ select public.submit_feedback('wish', 'Tekst') $$, '22023', 'Invalid kind', 'an unknown kind is refused');
select throws_ok($$ select public.submit_feedback('idea', '   ') $$, '22023', 'Invalid message', 'an empty message is refused');
select throws_ok($$ select public.submit_feedback('idea', repeat('a', 2001)) $$, '22023', 'Invalid message', 'a too long message is refused');
select throws_ok($$ select public.submit_feedback('idea', 'Tekst', null, 'ikke-epost') $$, '22023', 'Invalid e-mail', 'a broken e-mail is refused');
select throws_ok($$ select * from public.feedback $$, '42501', null, 'a visitor cannot read suggestions');
select throws_ok($$ insert into public.feedback (kind, message) values ('idea', 'x') $$, '42501', null, 'a visitor cannot write the table directly');
reset role;

select results_eq(
  $$ select kind, message, name, email, user_id, locale from public.feedback $$,
  $$ values ('idea', 'Vis ukenummer i kalenderen', 'Kari Nordmann', 'kari@example.test', null::uuid, 'en') $$,
   'the suggestion is saved cleaned up');

-- A signed-in person: saved with who they are, but cannot read it back.
set local role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
select public.submit_feedback('problem', 'Knappen virker ikke', null, null, 'xx');
select throws_ok($$ select * from public.feedback $$, '42501', null, 'a signed-in person cannot read suggestions');
reset role;
select results_eq(
  $$ select kind, user_id, locale from public.feedback where kind = 'problem' $$,
  $$ values ('problem', '00000000-0000-0000-0000-000000000001'::uuid, 'nb') $$,
  'the signed-in sender is kept, an unknown language becomes nb');

-- Five an hour from the same person.
set local role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-000000000001');
select public.submit_feedback('idea', 'Forslag ' || n) from generate_series(1, 4) n;
select throws_ok($$ select public.submit_feedback('idea', 'En til') $$, '54000', 'Too many suggestions, try again later',
  'the sixth suggestion in an hour from one person is refused');
reset role;

-- Sixty an hour in all, from visitors without an account.
select set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true);
set local role anon;
select public.submit_feedback('other', 'Forslag ' || n, null, 'person' || n || '@example.test') from generate_series(1, 54) n;
select throws_ok($$ select public.submit_feedback('other', 'Nummer 61') $$, '54000', 'Too many suggestions, try again later',
  'more than sixty suggestions an hour are refused');
reset role;

select * from finish();
rollback;

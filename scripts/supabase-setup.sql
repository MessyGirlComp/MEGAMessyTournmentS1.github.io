-- MEGA Messy Tournament: 1v1 matchup voting. Safe to run again.

create table if not exists public.matchup_votes (
    round_key  text not null,
    match_key  text not null,
    voter_id   text not null,
    girl_id    text not null,
    created_at timestamptz not null default now(),
    primary key (match_key, voter_id)
);

-- Rounds that accept votes right now (admin.html writes the SQL for this)
create table if not exists public.open_rounds (round_key text primary key);

-- No policies: the public can't read or write the tables directly
alter table public.matchup_votes enable row level security;
alter table public.open_rounds enable row level security;

create or replace function public.cast_match_vote(p_round text, p_match text, p_voter text, p_girl text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
    if p_match !~ ('^' || p_round || '-m[0-9]{1,3}$')
       or p_girl !~ '^[0-9]{3,5}$'
       or length(p_voter) not between 8 and 64 then
        return 'invalid';
    end if;

    if not exists (select 1 from open_rounds where round_key = p_round) then
        return 'closed';
    end if;

    insert into matchup_votes (round_key, match_key, voter_id, girl_id)
    values (p_round, p_match, p_voter, p_girl)
    on conflict do nothing;

    if not found then
        return 'already_voted';
    end if;

    return 'ok';
end;
$$;

revoke all on function public.cast_match_vote(text, text, text, text) from public;
grant execute on function public.cast_match_vote(text, text, text, text) to anon, authenticated;

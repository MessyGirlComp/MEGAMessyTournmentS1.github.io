# Supabase voting: 1v1 matchups

## One-time setup
1. Supabase > SQL Editor > New query. Paste all of `supabase-setup.sql` and Run.
2. `scripts/supabase-config.js` is unchanged.

The old `votes` table is left alone.

## Each round
1. `admin.html` > Voting rounds: tick the rounds to open.
2. Download `season-data.js`, replace `scripts/season-data.js`, upload it.
3. Copy the "open" SQL from the admin page and run it in Supabase.
4. When you want to close: run the vote-count SQL from the admin page, paste the result back, check ties, click Publish.
5. Download and upload `season-data.js` again. The next round appears.

## Rules
- One vote per browser per matchup. Vote counts are never shown on the site.
- The database only accepts votes for rounds listed in `open_rounds`.
- `VOTING_ENABLED` in `scripts/votes.js` turns all voting off.

## Clearing test votes
    delete from public.matchup_votes;
    delete from public.open_rounds;

## Limits
- A private window or another device lets someone vote again. A sign-in would be needed to stop that.
- The free plan pauses a project after about a week without activity.

/* =========================================================
   MEGA MESSY TOURNAMENT - MATCHUP VOTING (Supabase)

   One vote per browser per matchup. Counts are hidden from
   the public; you read them in the Supabase SQL Editor.

   VOTING_ENABLED is the master switch. Individual rounds are
   opened with VOTING_OPEN in season-data.js.
========================================================= */

const VOTING_ENABLED = false;

/* true = show the real reason a vote failed (testing only) */
const VOTING_DEBUG = false;

const VOTER_ID_KEY = "mmt_voter_id";
const MY_PICKS_KEY = "mmt_matchup_picks";

let supabaseClient = null;
let memoryVoterId = null;
let memoryPicks = {};

function isVotingEnabled() { return VOTING_ENABLED === true; }

function isVotingConfigured() {
    return Boolean(window.supabase &&
        typeof SUPABASE_URL === "string" && /^https:\/\//.test(SUPABASE_URL) &&
        typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY.length > 20);
}

function newUUID() {
    if (window.crypto && crypto.randomUUID) { return crypto.randomUUID(); }
    return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => (Math.random() * 16 | 0).toString(16));
}

function getVoterId() {
    try {
        let id = localStorage.getItem(VOTER_ID_KEY);
        if (!id) { id = newUUID(); localStorage.setItem(VOTER_ID_KEY, id); }
        return id;
    } catch (e) {
        memoryVoterId = memoryVoterId || newUUID();
        return memoryVoterId;
    }
}

/* { matchKey: girlID } */

function getMyPicks() {
    try { return Object.assign({}, JSON.parse(localStorage.getItem(MY_PICKS_KEY) || "{}"), memoryPicks); }
    catch (e) { return memoryPicks; }
}

function rememberPick(matchKey, girlID) {
    const picks = getMyPicks();
    picks[matchKey] = girlID;
    memoryPicks[matchKey] = girlID;
    try { localStorage.setItem(MY_PICKS_KEY, JSON.stringify(picks)); } catch (e) {}
}

/* -> { ok } | { alreadyVoted } | { votingClosed } | { error } */

async function castMatchVote(roundKey, matchKey, girlID) {

    if (!isVotingEnabled()) { return { votingClosed: true }; }
    if (!isVotingConfigured()) { return { error: "Voting has not been set up yet." }; }

    supabaseClient = supabaseClient || window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    let response;
    try {
        response = await supabaseClient.rpc("cast_match_vote", {
            p_round: roundKey, p_match: matchKey, p_voter: getVoterId(), p_girl: girlID
        });
    } catch (e) {
        response = { error: e };
    }

    if (response.error) {
        console.error("Vote failed:", response.error);
        return { error: VOTING_DEBUG ? describeVoteError(response.error) : "Your vote could not be saved. Please try again." };
    }

    if (response.data === "ok") { rememberPick(matchKey, girlID); return { ok: true }; }
    if (response.data === "already_voted") { rememberPick(matchKey, getMyPicks()[matchKey] || "?"); return { alreadyVoted: true }; }
    if (response.data === "closed") { return { votingClosed: true }; }

    return { error: "Your vote could not be saved." };
}


/* =========================================================
   DEBUG: TURN A SUPABASE ERROR INTO READABLE TEXT
========================================================= */

function describeVoteError(error) {

    const message = String((error && error.message) || "");
    const code = String((error && error.code) || "");
    const status = (error && (error.status || error.statusCode)) || "";

    const parts = [];

    if (/failed to fetch|networkerror|load failed/i.test(message)) {
        parts.push("Could not reach Supabase. Check SUPABASE_URL in supabase-config.js and that the project is not paused.");
    } else if (/invalid api key|jwt|apikey/i.test(message) || status === 401 || status === 403) {
        parts.push("Supabase rejected the API key. Re-copy the publishable key from Project Settings > API Keys.");
    } else if (code === "PGRST202" || status === 404 || /could not find the function/i.test(message)) {
        parts.push("Supabase can't find the cast_match_vote function. Run supabase-setup.sql in THIS project, then run: notify pgrst, 'reload schema';");
    } else if (code === "42501" || /permission denied/i.test(message)) {
        parts.push("Permission denied. Re-run the grant lines at the bottom of supabase-setup.sql.");
    }

    parts.push(`[${[code, status, message].filter(Boolean).join(" | ") || "no details"}]`);

    return parts.join(" ");

}

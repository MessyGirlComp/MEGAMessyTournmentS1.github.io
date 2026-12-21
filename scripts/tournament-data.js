/* =========================================================
   MEGA MESSY TOURNAMENT
   SEASON 1 FORMAT + BRACKET ENGINE

   Load order: girls-data.js, season-data.js, tournament-data.js,
   site.js, (page scripts)

   FORMAT
   1. 4 qualifying groups, each a 1v1 bracket. Most votes advances.
      Each bracket stops at its top 24.
   2. Wildcard: 12 picked from each group (48), one 1v1 round, 24 win.
   3. Tournament: 96 + 24 = 120. 8 byes, then knockout to the
      Grand Final, with a Third Place Playoff.
========================================================= */

const TOURNAMENT = {
    groups: 4,
    qualifyPerGroup: 24,
    wildcardPerGroup: 12,
    automaticQualifiers: 96,
    wildcardEntrants: 48,
    wildcardQualifiers: 24,
    mainBracket: 120,
    get contestants() { return getAllGirls().length; }
};

/* Change a seed to redraw that bracket. NEVER change it once voting starts. */

const BRACKET_SEEDS = { "1": 101, "2": 202, "3": 303, "4": 404, wildcard: 505, tournament: 606 };

const season = {
    assignments: typeof GROUP_ASSIGNMENTS !== "undefined" ? GROUP_ASSIGNMENTS : {},
    picks: typeof WILDCARD_PICKS !== "undefined" ? WILDCARD_PICKS : {},
    results: typeof RESULTS !== "undefined" ? RESULTS : {},
    open: typeof VOTING_OPEN !== "undefined" ? VOTING_OPEN : []
};

/* Put each girl in her group.
   Her group + number come from girls-data.js. GROUP_ASSIGNMENTS in
   season-data.js (written by admin.html) only OVERRIDES them:
   "girlID": [group, number]   ([0, 0] = take her out of her group) */

function applyGroupAssignments() {
    getAllGirls().forEach(girl => {
        if (girl.baseGroup === undefined) {
            girl.baseGroup = Number(girl.group) || 0;
            girl.baseGroupNo = Number(girl.groupNo) || 0;
        }
        const entry = season.assignments[girl.id];
        girl.group = entry ? entry[0] : girl.baseGroup;
        girl.groupNo = entry ? entry[1] : girl.baseGroupNo;
    });
}

applyGroupAssignments();


/* ---------- engine (same logic as Faceoff Bracket) ---------- */

function pow2Below(n) { let p = 1; while (p * 2 < n) { p *= 2; } return p; }

function seededShuffle(list, seed) {
    let state = seed >>> 0;
    const random = () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function roundName(n) {
    if (n === 2) { return "Grand Final"; }
    if (n === 4) { return "Semi-finals"; }
    if (n === 8) { return "Quarter-finals"; }
    let size = 1;
    while (size < n) { size *= 2; }   /* 120 girls = "Round of 128" */
    return `Round of ${size}`;
}

/* One round. First round: byes go to the top of the draw.
   Later rounds: to the bottom, so the same girls don't skip twice. */

function buildRound(entrants, target, key, isFirst, oneRound) {
    const n = entrants.length;
    const next = oneRound ? target : Math.max(target, pow2Below(n));
    const byeCount = n - 2 * (n - next);
    const byes = isFirst ? entrants.slice(0, byeCount) : entrants.slice(n - byeCount);
    const rest = isFirst ? entrants.slice(byeCount) : entrants.slice(0, n - byeCount);
    const winners = season.results[key] || [];
    const matches = [];

    for (let i = 0; i < rest.length; i += 2) {
        const m = { a: rest[i], b: rest[i + 1], key: `${key}-m${i / 2 + 1}` };
        const w = winners[i / 2];
        m.winner = w === m.a || w === m.b ? w : null;
        matches.push(m);
    }

    return {
        key: key, n: n, next: next, byes: byes, matches: matches,
        complete: matches.every(m => m.winner),
        open: season.open.includes(key)
    };
}

/* Rounds are built one at a time: the next appears when this one is decided */

function buildBracket(entrants, target, keyFor, oneRound) {
    const rounds = [];
    let alive = entrants.slice();

    while (alive.length > target) {
        const next = oneRound ? target : Math.max(target, pow2Below(alive.length));
        const round = buildRound(alive, target, keyFor(rounds.length, alive.length, next), rounds.length === 0, oneRound);
        round.name = oneRound ? "Wildcard Stage" : target > 1 ? `Round ${rounds.length + 1}` : roundName(round.n, target);
        rounds.push(round);

        if (!round.complete) {
            return { rounds: rounds, complete: false, survivors: [], entrants: entrants, target: target };
        }

        alive = [...round.byes, ...round.matches.map(m => m.winner)];
    }

    return { rounds: rounds, complete: entrants.length > 0, survivors: alive, entrants: entrants, target: target };
}

function emptyBracket(target) {
    return { rounds: [], complete: false, survivors: [], entrants: [], target: target };
}


/* ---------- the season ---------- */

let seasonCache = null;

function getSeason() {

    if (seasonCache) { return seasonCache; }

    const groups = {};

    for (let g = 1; g <= TOURNAMENT.groups; g++) {
        const ids = getAllGirls()
            .filter(girl => girl.group === g)
            .sort((a, b) => a.groupNo - b.groupNo)
            .map(girl => girl.id);

        groups[g] = ids.length > TOURNAMENT.qualifyPerGroup
            ? buildBracket(seededShuffle(ids, BRACKET_SEEDS[g]), TOURNAMENT.qualifyPerGroup, i => `g${g}-r${i + 1}`)
            : emptyBracket(TOURNAMENT.qualifyPerGroup);
    }

    const all = Object.values(groups);
    const groupsDone = all.every(b => b.complete);

    /* wildcard: only eliminated girls of that group count */

    const picks = [];
    Object.keys(groups).forEach(g => {
        const bracket = groups[g];
        if (!bracket.complete) { return; }
        (season.picks[g] || [])
            .filter(id => bracket.entrants.includes(id) && !bracket.survivors.includes(id))
            .slice(0, TOURNAMENT.wildcardPerGroup)
            .forEach(id => picks.push(id));
    });

    const wildcard = groupsDone && picks.length === TOURNAMENT.wildcardEntrants
        ? buildBracket(seededShuffle(picks, BRACKET_SEEDS.wildcard), TOURNAMENT.wildcardQualifiers, () => "wildcard", true)
        : emptyBracket(TOURNAMENT.wildcardQualifiers);

    /* main tournament */

    let knockout = emptyBracket(1);

    if (wildcard.complete) {
        const entrants = seededShuffle(
            [...all.flatMap(b => b.survivors), ...wildcard.survivors],
            BRACKET_SEEDS.tournament
        );
        const keys = { 120: "round-of-128", 64: "round-of-64", 32: "round-of-32", 16: "round-of-16", 8: "quarter-finals", 4: "semi-finals", 2: "grand-final" };
        knockout = buildBracket(entrants, 1, (i, n) => keys[n] || `round-of-${n}`);
    }

    /* third place: the two beaten semi-finalists */

    let third = emptyBracket(1);
    const semis = knockout.rounds.find(r => r.key === "semi-finals");

    if (semis && semis.complete) {
        const losers = semis.matches.map(m => m.winner === m.a ? m.b : m.a);
        third = buildBracket(losers, 1, () => "third-place");
        if (third.rounds[0]) { third.rounds[0].name = "Third Place Playoff"; }
    }

    seasonCache = { groups: groups, groupsDone: groupsDone, picks: picks, wildcard: wildcard, knockout: knockout, third: third };

    return seasonCache;
}

/* Every round that exists right now, with where it lives */

function getAllRounds() {
    const s = getSeason();
    const list = [];
    Object.keys(s.groups).forEach(g => s.groups[g].rounds.forEach(r => list.push({ round: r, group: Number(g), title: `Group ${g} · ${r.name}` })));
    s.wildcard.rounds.forEach(r => list.push({ round: r, stage: "wildcard", title: "Wildcard Stage" }));
    s.knockout.rounds.forEach(r => list.push({ round: r, stage: r.key, title: r.name }));
    s.third.rounds.forEach(r => list.push({ round: r, stage: "third-place", title: r.name }));
    return list;
}


/* ---------- stages ---------- */

function makeStage(key, title, phase, icon, entrants, matches) {
    return { key: key, title: title, phase: phase, icon: icon, entrants: entrants, matches: matches, type: "matches" };
}

const TOURNAMENT_STAGES = [
    { key: "groups", title: "Group Brackets", phase: "Qualifying Stage", icon: "🎯", type: "groups" },
    makeStage("wildcard", "Wildcard Stage", "Qualifying Stage", "🃏", 48, 24),
    makeStage("round-of-128", "Round of 128", "Tournament Stage", "⚔️", 120, 56),
    makeStage("round-of-64", "Round of 64", "Tournament Stage", "⚔️", 64, 32),
    makeStage("round-of-32", "Round of 32", "Tournament Stage", "⚔️", 32, 16),
    makeStage("round-of-16", "Round of 16", "Tournament Stage", "⚔️", 16, 8),
    makeStage("quarter-finals", "Quarter-finals", "Tournament Stage", "🔥", 8, 4),
    makeStage("semi-finals", "Semi-finals", "Tournament Stage", "🔥", 4, 2),
    makeStage("third-place", "Third Place Playoff", "Tournament Stage", "🥉", 2, 1),
    makeStage("grand-final", "Grand Final", "Tournament Stage", "🏆", 2, 1)
];

function getStage(key) { return TOURNAMENT_STAGES.find(s => s.key === key) || null; }
function stageURL(key) { return key === "groups" ? siteURL("qualifying/groups/index.html") : siteURL(`tournament/stage.html?stage=${encodeURIComponent(key)}`); }
function tournamentURL() { return siteURL("tournament/index.html"); }

function getAdjacentStages(key) {
    const i = TOURNAMENT_STAGES.findIndex(s => s.key === key);
    return {
        previous: i > 0 ? TOURNAMENT_STAGES[i - 1] : null,
        next: i >= 0 ? TOURNAMENT_STAGES[i + 1] || null : null
    };
}

/* The bracket round belonging to a stage (or null) */

function getStageRound(key) {
    const found = getAllRounds().find(entry => entry.stage === key);
    return found ? found.round : null;
}

function getStageProgress(key) {
    const stage = getStage(key);
    if (!stage) { return null; }
    if (stage.type === "groups") {
        return { planned: TOURNAMENT.groups, completed: Object.values(getSeason().groups).filter(b => b.complete).length, unit: "groups" };
    }
    const round = getStageRound(key);
    return { planned: stage.matches, completed: round ? round.matches.filter(m => m.winner).length : 0, unit: "matches" };
}

function getStageState(key) {
    const p = getStageProgress(key);
    if (p && p.completed >= p.planned) { return "complete"; }
    const rounds = key === "groups"
        ? getAllRounds().filter(e => e.group).map(e => e.round)
        : [getStageRound(key)].filter(Boolean);
    return rounds.some(r => r.open) || (p && p.completed > 0) ? "live" : "upcoming";
}


/* ---------- each girl's status ---------- */

let tournamentProgressCache = null;

function resetTournamentProgress() { tournamentProgressCache = null; seasonCache = null; }

function buildTournamentProgress() {
    const map = new Map();
    const set = (id, key, label, stage, extra) =>
        map.set(id, Object.assign({ key: key, label: label, stage: stage, wildcard: false, champion: false }, extra));
    const s = getSeason();

    Object.keys(s.groups).forEach(g => {
        const bracket = s.groups[g];
        bracket.rounds.forEach(r => r.matches.forEach(m => {
            if (m.winner) { set(m.winner === m.a ? m.b : m.a, "eliminated", `Eliminated – Group ${g}`, "groups"); }
        }));
        bracket.survivors.forEach(id => set(id, "qualified", "Qualified", "groups"));
    });

    s.picks.forEach(id => set(id, "remaining", "Wildcard", "wildcard", { wildcard: true }));

    s.wildcard.rounds.forEach(r => r.matches.forEach(m => {
        if (!m.winner) { return; }
        set(m.winner, "qualified", "Qualified", "wildcard");
        set(m.winner === m.a ? m.b : m.a, "eliminated", "Eliminated – Wildcard", "wildcard");
    }));

    s.knockout.rounds.forEach(r => r.matches.forEach(m => {
        if (!m.winner) { return; }
        const loser = m.winner === m.a ? m.b : m.a;
        if (r.key === "grand-final") {
            set(m.winner, "qualified", "Champion", r.key, { champion: true });
            set(loser, "eliminated", "Runner-up", r.key);
            return;
        }
        set(m.winner, "qualified", `Through to ${roundName(r.next)}`, r.key);
        if (r.key === "semi-finals") { set(loser, "qualified", "Third Place Playoff", r.key); }
        else { set(loser, "eliminated", `Eliminated – ${r.name}`, r.key); }
    }));

    s.third.rounds.forEach(r => r.matches.forEach(m => {
        if (!m.winner) { return; }
        set(m.winner, "eliminated", "Third Place", "third-place");
        set(m.winner === m.a ? m.b : m.a, "eliminated", "Fourth Place", "third-place");
    }));

    return map;
}

function getTournamentProgress(girl) {
    if (!girl) { return null; }
    if (!tournamentProgressCache) { tournamentProgressCache = buildTournamentProgress(); }
    return tournamentProgressCache.get(girl.id) || null;
}

function getTournamentPodium() {
    const podium = { champion: null, runnerUp: null, third: null, fourth: null };
    const s = getSeason();
    const decide = (round, first, second) => {
        const m = round && round.matches[0];
        if (m && m.winner) {
            podium[first] = getGirl(m.winner);
            podium[second] = getGirl(m.winner === m.a ? m.b : m.a);
        }
    };
    decide(s.knockout.rounds.find(r => r.key === "grand-final"), "champion", "runnerUp");
    decide(s.third.rounds[0], "third", "fourth");
    return podium;
}

/* Kept so older page scripts don't break */

function getGroupPlacings() { return []; }

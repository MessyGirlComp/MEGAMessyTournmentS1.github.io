/* =========================================================
   TOURNAMENT PAGES
   tournament/index.html           <body data-tournament-page="overview">
   tournament/stage.html?stage=x   <body data-tournament-page="stage">
========================================================= */

const STATE_LABELS = { upcoming: "Not started", live: "In progress", complete: "Complete" };

function statBox(value, label) {
    return `<div class="tm-stat"><span class="tm-stat-number">${esc(value)}</span><span class="tm-stat-label">${esc(label)}</span></div>`;
}

function buildOverview() {
    const root = document.getElementById("tournamentContent");
    const podium = getTournamentPodium();

    const places = [["🏆 Champion", podium.champion], ["Runner-up", podium.runnerUp], ["🥉 Third", podium.third]]
        .filter(p => p[1])
        .map(p => `<a class="fb-card" href="${esc(getGirlProfileURL(p[1].id))}">
            <img data-girl="${esc(p[1].id)}" data-slot="a" alt="${esc(p[1].name)}"><b>${p[0]}: ${esc(p[1].name)}</b></a>`)
        .join("");

    const tiles = phase => TOURNAMENT_STAGES.filter(s => s.phase === phase).map(stage => {
        const meta = stage.type === "groups"
            ? "4 brackets · top 24 of each qualify"
            : `${stage.entrants} girls · ${stage.matches} ${stage.matches === 1 ? "match" : "matches"}`;
        return `<a class="group-tile" href="${esc(stageURL(stage.key))}">
            <strong>${stage.icon} ${esc(stage.title)}</strong>
            <span>${meta}<br>${STATE_LABELS[getStageState(stage.key)]}</span></a>`;
    }).join("");

    root.classList.add("fb");
    root.innerHTML = `
        <div class="tm-stats">
            ${statBox(getAllGirls().length.toLocaleString(), "Contestants")}
            ${statBox(4, "Groups")}
            ${statBox(96, "Direct Qualifiers")}
            ${statBox(48, "Wildcard Entrants")}
            ${statBox(24, "Wildcard Winners")}
            ${statBox(120, "In the Tournament")}
        </div>
        ${places ? `<div class="fb-cards" style="margin-top:30px">${places}</div>` : ""}
        <h2 class="tm-heading">Qualifying Stage</h2>
        <div class="group-list">${tiles("Qualifying Stage")}</div>
        <h2 class="tm-heading">Tournament Stage</h2>
        <div class="group-list">${tiles("Tournament Stage")}</div>
    `;
    loadGirlImages(root);
}

const STAGE_TEXT = {
    "wildcard": "12 girls picked from each group, 48 in total, in one 1v1 round. The 24 winners join the tournament.",
    "round-of-128": "96 group qualifiers and 24 wildcard winners. 8 girls get a bye; the other 112 play 56 matches.",
    "third-place": "The two beaten semi-finalists play for third place.",
    "grand-final": "The last two girls. Most votes wins Season 1."
};

function buildStagePage() {
    const root = document.getElementById("tournamentContent");
    const stage = getStage(new URLSearchParams(location.search).get("stage"));

    if (!stage || stage.type === "groups") {
        document.getElementById("tmTitle").textContent = stage ? stage.title : "Stage Not Found";
        root.innerHTML = `<p style="text-align:center">
            <a class="button" href="${esc(stage ? stageURL("groups") : tournamentURL())}">${stage ? "View the Groups" : "View the Tournament"}</a></p>`;
        return;
    }

    document.title = `${stage.title} | MEGA Messy Tournament`;
    document.getElementById("tmPhase").textContent = stage.phase;
    document.getElementById("tmTitle").textContent = stage.title;
    document.getElementById("tmSubtitle").textContent =
        STAGE_TEXT[stage.key] || `${stage.entrants} girls, ${stage.matches} 1v1 matches. Most votes moves on.`;

    const season = getSeason();
    const round = getStageRound(stage.key);
    let bracket = emptyBracket(1);

    if (round) {
        const complete = round.complete;
        bracket = {
            rounds: [round],
            complete: complete,
            survivors: complete ? [...round.byes, ...round.matches.map(m => m.winner)] : [],
            entrants: [...round.byes, ...round.matches.flatMap(m => [m.a, m.b])],
            target: round.next
        };
    }

    mountBracket(root, bracket, {
        waiting: stage.key === "wildcard"
            ? `The wildcard round is drawn when all 4 groups are finished and 12 girls are picked from each. Picked so far: ${season.picks.length} of 48.`
            : `The ${stage.title} is drawn when the earlier stages are finished.`
    });

    const around = getAdjacentStages(stage.key);
    const link = (s, text) => s ? `<a class="button" href="${esc(stageURL(s.key))}">${text}</a>` : "<span></span>";
    document.getElementById("tmNav").innerHTML =
        link(around.previous, `← ${around.previous && esc(around.previous.title)}`) +
        link(around.next, `${around.next && esc(around.next.title)} →`);
}

if (document.body.dataset.tournamentPage === "stage") { buildStagePage(); }
else { buildOverview(); }

/* =========================================================
   QUALIFIED / ELIMINATED / WILDCARD PAGES
   <body data-status-page="qualified | eliminated | wildcard">
========================================================= */

(function buildStatusPage() {

    const type = document.body.dataset.statusPage;
    const season = getSeason();
    const list = document.getElementById("statusList");

    const text = {
        qualified: "The top 24 of each group, plus the wildcard winners.",
        eliminated: "Girls knocked out in the group brackets or the wildcard round.",
        wildcard: "The 12 girls picked from each group for the wildcard round."
    };

    const sections = [];
    const wildRound = season.wildcard.rounds[0];
    const wildWinners = season.wildcard.survivors;

    for (let g = 1; g <= TOURNAMENT.groups; g++) {
        const bracket = season.groups[g];
        let ids = [];

        if (type === "qualified") {
            ids = bracket.survivors;
        } else if (type === "eliminated") {
            /* every group loser, except those still alive in the wildcard */
            const losers = bracket.rounds.flatMap(r => r.matches
                .filter(m => m.winner)
                .map(m => m.winner === m.a ? m.b : m.a));
            ids = losers.filter(id => getStatusKey(getGirl(id)) === "eliminated"
                && !wildWinners.includes(id));
        } else {
            ids = season.picks.filter(id => getGirl(id).group === g);
        }

        sections.push({ title: `Group ${g}`, url: getGroupURL(g), ids: ids });
    }

    if (type === "qualified" && wildRound) {
        sections.push({ title: "Wildcard Winners", url: stageURL("wildcard"), ids: wildRound.matches.map(m => m.winner).filter(Boolean) });
    }

    const total = sections.reduce((n, s) => n + s.ids.length, 0);

    document.getElementById("statusSubtitle").textContent = text[type];
    document.getElementById("girlCount").textContent = total;

    if (!total) {
        list.innerHTML = '<div class="status-empty">No girls here yet. Check back as the rounds are decided.</div>';
        return;
    }

    list.innerHTML = sections.filter(s => s.ids.length).map(s => `
        <section class="status-group">
            <h2 class="status-group-heading"><a href="${escapeHTML(s.url)}">${s.title} (${s.ids.length})</a></h2>
            <div class="group-girls-grid">
                ${s.ids.map(id => {
                    const girl = getGirl(id);
                    return `<div class="group-girl-card">
                        <div class="group-girl-image-wrapper"><img class="group-girl-image" data-girl="${girl.id}" alt="${escapeHTML(girl.name)}" loading="lazy"></div>
                        <div class="group-girl-info">
                            <div class="group-girl-number">Girl ${girl.id}</div>
                            <div class="group-girl-name">${escapeHTML(girl.name)}</div>
                            <div class="group-status-badge ${getStatusKey(girl)}">${escapeHTML(getGirlStatus(girl))}</div><br>
                            <a class="group-profile-button" href="${escapeHTML(getGirlProfileURL(girl.id))}">View Profile</a>
                        </div>
                    </div>`;
                }).join("")}
            </div>
        </section>`).join("");

    list.querySelectorAll("img[data-girl]").forEach(img => {
        setGirlImage(img, img.dataset.girl, "t");
    });

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, c =>
            ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    }

})();

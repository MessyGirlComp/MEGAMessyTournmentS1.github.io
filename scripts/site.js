/* =========================================================
   SHARED HEADER, FOOTER + SEARCH
   Load after girls-data.js, season-data.js, tournament-data.js
========================================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

(function buildSite() {

    const link = (url, text) => `<a href="${escapeHTML(url)}">${escapeHTML(text)}</a>`;

    const menu = (title, items) => `
        <div class="nav-dropdown">
            <button type="button" class="dropdown-button">${title} <span>▾</span></button>
            <div class="dropdown-menu">${items}</div>
        </div>`;

    const groups = Array.from({ length: TOURNAMENT.groups }, (_, i) => i + 1);

    document.getElementById("siteHeader").innerHTML = `
        <header class="site-header">
            <div class="header-inner">
                <a class="site-logo" href="${escapeHTML(siteURL("index.html"))}">MEGA Messy Tournament<span>Season 1</span></a>
                <nav class="main-nav">
                    ${link(siteURL("index.html"), "Home")}
                    ${menu("Girls",
                        link(getAllGirlsURL(), "All Girls") +
                        link(siteURL("girls/qualified.html"), "Qualified Girls") +
                        link(siteURL("girls/wildcard.html"), "Wildcard Girls") +
                        link(siteURL("girls/eliminated.html"), "Eliminated Girls"))}
                    ${menu("Qualifying",
                        link(stageURL("groups"), "All Groups") +
                        groups.map(n => link(getGroupURL(n), `Group ${n}`)).join("") +
                        link(stageURL("wildcard"), "Wildcard Stage"))}
                    ${menu("Tournament",
                        link(tournamentURL(), "Overview") +
                        TOURNAMENT_STAGES.filter(s => s.phase === "Tournament Stage")
                            .map(s => link(stageURL(s.key), s.title)).join(""))}
                </nav>
                <div class="header-search">
                    <input type="search" id="siteSearch" placeholder="Search girls..." autocomplete="off" aria-label="Search girls">
                    <div class="search-results" id="siteSearchResults" hidden></div>
                </div>
            </div>
        </header>`;

    document.getElementById("siteFooter").innerHTML =
        `<footer class="site-footer">MEGA Messy Tournament · Season 1</footer>`;

    const input = document.getElementById("siteSearch");
    const box = document.getElementById("siteSearchResults");
    let active = -1;

    function search() {
        const q = input.value.toLowerCase().trim();
        active = -1;
        box.hidden = !q;
        if (!q) { return; }

        const found = getAllGirls()
            .filter(g => `${g.name} ${g.id} ${g.from}`.toLowerCase().includes(q))
            .slice(0, 10);

        box.innerHTML = found.length
            ? found.map(g => `<a class="search-result" href="${escapeHTML(getGirlProfileURL(g.id))}">
                  <span class="search-result-title">${escapeHTML(g.name)}</span>
                  <span class="search-result-sub">Girl ${escapeHTML(g.id)} · ${escapeHTML(g.from)}</span></a>`).join("")
            : '<div class="search-empty">No girls found.</div>';
    }

    input.addEventListener("input", search);
    input.addEventListener("focus", search);

    input.addEventListener("keydown", event => {
        const results = [...box.querySelectorAll(".search-result")];
        if (event.key === "Escape") { box.hidden = true; }
        if (!results.length) { return; }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            active = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
            results.forEach((r, i) => r.classList.toggle("active", i === active));
        }
        if (event.key === "Enter") { location.href = results[Math.max(0, active)].href; }
    });

    document.addEventListener("click", event => {
        if (!event.target.closest(".header-search")) { box.hidden = true; }
    });

})();

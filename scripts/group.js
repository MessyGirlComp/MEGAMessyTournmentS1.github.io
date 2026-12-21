/* =========================================================
   QUALIFYING GROUP PAGE   qualifying/groups/group.html?group=1
========================================================= */

(function buildGroupPage() {

    const number = Number(new URLSearchParams(location.search).get("group"));
    const root = document.getElementById("groupBracket");

    if (!Number.isInteger(number) || number < 1 || number > TOURNAMENT.groups) {
        document.getElementById("groupTitle").textContent = "Group Not Found";
        document.getElementById("groupStatus").hidden = true;
        root.innerHTML = `<p style="text-align:center"><a class="button" href="${esc(siteURL("qualifying/groups/index.html"))}">View Group Stages</a></p>`;
        return;
    }

    const bracket = getSeason().groups[number];

    document.title = `Group ${number} | MEGA Messy Tournament`;
    document.getElementById("groupTitle").textContent = `Qualifying Group ${number}`;
    document.getElementById("groupSubtitle").textContent =
        `1v1 bracket: the girl with the most votes moves on. The last ${TOURNAMENT.qualifyPerGroup} qualify.`;
    document.getElementById("contestantCount").textContent = getGirlsByGroup(number).length;
    document.getElementById("qualifyCount").textContent = TOURNAMENT.qualifyPerGroup;
    document.getElementById("wildcardCount").textContent = TOURNAMENT.wildcardPerGroup;

    mountBracket(root, bracket, {
        waiting: `Group ${number} needs more than ${TOURNAMENT.qualifyPerGroup} girls before its bracket can be drawn.`
    });

    const nav = document.getElementById("groupNav");
    nav.innerHTML =
        (number > 1 ? `<a class="group-nav-button prev" href="${esc(getGroupURL(number - 1))}">← Group ${number - 1}</a>` : "<span></span>") +
        (number < TOURNAMENT.groups ? `<a class="group-nav-button next" href="${esc(getGroupURL(number + 1))}">Group ${number + 1} →</a>` : "<span></span>");

})();

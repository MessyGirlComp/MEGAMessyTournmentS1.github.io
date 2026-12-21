/* Season admin (used only by admin.html) */

const DRAFT_KEY = "mmt_admin_draft";
const $ = s => document.querySelector(s);
const view = $("#view");
let tab = "groups";
let filter = { search: "", show: "", group: "" };
let votes = {};          /* matchKey -> { girlID: count } */
let chosen = {};         /* matchKey -> girlID */

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nameOf = id => getGirl(id) ? getGirl(id).name : GIRL_TBA_NAME;

season.picks = Object.assign({ 1: [], 2: [], 3: [], 4: [] }, season.picks);

let draft = null;
try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch (e) {}

function snapshot() {
    return { assignments: season.assignments, picks: season.picks, results: season.results, open: season.open };
}

/* call after every change */
function changed() {
    applyGroupAssignments();
    resetTournamentProgress();
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(snapshot())); } catch (e) {}
    $("#restore").hidden = true;
    render();
}

function seasonFile() {
    const lines = Object.keys(season.assignments).sort()
        .map(id => `    ${JSON.stringify(id)}: ${JSON.stringify(season.assignments[id])}`);
    return `/* MEGA Messy Tournament - season data (written by admin.html) */

const GROUP_ASSIGNMENTS = {
${lines.join(",\n")}
};

const WILDCARD_PICKS = ${JSON.stringify(season.picks)};

const RESULTS = ${JSON.stringify(season.results, null, 4)};

const VOTING_OPEN = ${JSON.stringify(season.open)};
`;
}

function save(name, text) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    link.download = name;
    link.click();
}

function bracketStarted() {
    return Object.keys(season.results).length > 0 || season.open.length > 0;
}

/* ---------- 1. groups ---------- */

function filtered() {
    const q = filter.search.toLowerCase();
    return getAllGirls().filter(g =>
        (!q || `${g.name} ${g.id}`.toLowerCase().includes(q)) &&
        (!filter.show || g.from === filter.show) &&
        (filter.group === "" || String(g.group) === filter.group));
}

/* next free number in a group, so existing image folders never move */
function addToGroup(ids, group) {
    let top = group ? getGirlsByGroup(group).reduce((n, g) => Math.max(n, Number(g.groupNo) || 0), 0) : 0;
    ids.forEach(id => {
        const girl = getGirl(id);
        if (!girl || girl.group === group) { return; }
        /* [0, 0] = removed from her group (overrides the number in girls-data.js) */
        season.assignments[id] = group ? [group, ++top] : [0, 0];
    });
}

function renderGroups() {
    const shows = [...new Set(getAllGirls().map(g => g.from))].sort((a, b) => a.localeCompare(b));
    const list = filtered();
    view.innerHTML = `<div class="box">
        ${bracketStarted() ? '<p class="warn">Voting has started. Changing who is in a group redraws its bracket and breaks published results.</p>' : ""}
        <div class="row">
            <input id="search" placeholder="Search name or ID" value="${esc(filter.search)}">
            <select id="show"><option value="">All shows</option>${shows.map(s => `<option ${s === filter.show ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>
            <select id="group">${[["", "Any group"], ["0", "Not assigned"], ["1", "Group 1"], ["2", "Group 2"], ["3", "Group 3"], ["4", "Group 4"]]
                .map(o => `<option value="${o[0]}" ${o[0] === filter.group ? "selected" : ""}>${o[1]}</option>`).join("")}</select>
            <button id="all">Tick all ${list.length} shown</button>
        </div>
        <div class="list">${list.map(g => `<label><input type="checkbox" value="${g.id}">
            <b>${g.id}</b> ${esc(g.name)}<span>${esc(g.from)} · ${g.group ? `Group ${g.group}, #${g.groupNo}` : "not assigned"}</span></label>`).join("")}</div>
        <div class="row">Put ticked girls in:
            ${[1, 2, 3, 4].map(n => `<button data-assign="${n}">Group ${n}</button>`).join("")}
            <button data-assign="0">Remove from group</button>
        </div>
        <div class="row"><button id="split">Share out all unassigned girls evenly</button></div>
    </div>`;

    $("#search").onchange = e => { filter.search = e.target.value; render(); };
    $("#show").onchange = e => { filter.show = e.target.value; render(); };
    $("#group").onchange = e => { filter.group = e.target.value; render(); };
    $("#all").onclick = () => view.querySelectorAll(".list input").forEach(i => { i.checked = true; });

    view.querySelectorAll("[data-assign]").forEach(b => b.onclick = () => {
        const ids = [...view.querySelectorAll(".list input:checked")].map(i => i.value);
        if (!ids.length) { alert("Tick some girls first."); return; }
        if (bracketStarted() && !confirm("Voting has started. Change groups anyway?")) { return; }
        addToGroup(ids, Number(b.dataset.assign));
        changed();
    });

    $("#split").onclick = () => {
        const free = getAllGirls().filter(g => !g.group);
        if (!free.length || !confirm(`Share ${free.length} girls across the 4 groups?`)) { return; }
        const sizes = [1, 2, 3, 4].map(n => getGirlsByGroup(n).length);
        const buckets = [[], [], [], []];
        free.forEach(g => {
            const i = sizes.indexOf(Math.min(...sizes));
            buckets[i].push(g.id);
            sizes[i]++;
        });
        buckets.forEach((ids, i) => addToGroup(ids, i + 1));
        changed();
    };
}

/* ---------- 2. images ---------- */

/* Where each girl's images are NOW (the previous folder layout) */
function oldFolders() {
    const counts = {};
    const map = {};
    getAllGirls().forEach(g => {
        const type = folderSafe(g.mediaSourceType) || "Other";
        const from = folderSafe(g.from) || "Other";
        counts[type + "/" + from] = (counts[type + "/" + from] || 0) + 1;
        const n = g.showNumber ? String(g.showNumber).padStart(3, "0") : String(counts[type + "/" + from]).padStart(3, "0");
        const name = g.folderName || g.name;
        map[g.id] = {
            folders: [folderSafe(`${n} - ${name}`), folderSafe(`${name} (${n})`)].map(f => `assets\\images\\girls\\${type}\\${from}\\${f}`),
            file: folderSafe(name)
        };
    });
    return map;
}

function copyScript() {
    /* PowerShell treats curly quotes as quotes too */
    const q = v => "'" + String(v).replace(/['\u2018\u2019\u201A\u201B]/g, "$&$&") + "'";
    const old = oldFolders();
    const rows = getAllGirls().filter(g => g.group).map(g => {
        const target = `assets\\images\\girls\\${g.group}\\` + folderSafe(`${String(g.groupNo).padStart(3, "0")} - ${g.folderName || g.name}`);
        return `    @(${q(old[g.id].folders[0])}, ${q(old[g.id].folders[1])}, ${q(old[g.id].file)}, ${q(target)})`;
    });
    return `\uFEFF# Copies girl images into the new group folders. Nothing is moved or deleted.
# Put this file in the website's root folder (next to home.html), then run it.
$girls = @(
${rows.join(",\n")}
)
$copied = 0
$missing = @()
foreach ($g in $girls) {
    $target = Join-Path $PSScriptRoot $g[3]
    $found = $false
    [void][IO.Directory]::CreateDirectory($target)
    foreach ($slot in 'A','B','C','T') {
        :search foreach ($folder in $g[0], $g[1]) {
            foreach ($ext in 'png','jpg','jpeg') {
                $source = Join-Path $PSScriptRoot "$folder\\$($g[2]) $slot.$ext"
                if ([IO.File]::Exists($source)) {
                    [IO.File]::Copy($source, (Join-Path $target "$slot.$ext"), $true)
                    $copied++
                    $found = $true
                    break search
                }
            }
        }
    }
    if (-not $found) { $missing += $g[3] }
}
Write-Host "Copied $copied images."
if ($missing.Count) {
    $missing | Set-Content -Encoding UTF8 (Join-Path $PSScriptRoot 'missing-images.txt')
    Write-Host "$($missing.Count) girls had no images found. See missing-images.txt"
}
Read-Host 'Press Enter to close'
`;
}

function renderImages() {
    const assigned = getAllGirls().filter(g => g.group).length;
    view.innerHTML = `<div class="box">
        <p>New layout: <code>assets/images/girls/&lt;group&gt;/&lt;number&gt; - &lt;name&gt;/A.png</code> (B, C, T)</p>
        <p>The script below copies your current images into that layout for the ${assigned} girls who have a group. Your originals stay where they are.</p>
        <div class="row"><button class="primary" id="ps" ${assigned ? "" : "disabled"}>Download copy-images.ps1</button></div>
        <p class="muted">Save it next to home.html, then in that folder run: <code>powershell -ExecutionPolicy Bypass -File copy-images.ps1</code></p>
    </div>`;
    $("#ps").onclick = () => save("copy-images.ps1", copyScript());
}

/* ---------- 3. rounds ---------- */

/* the newest, undecided round of every bracket */
function liveRounds() {
    return getAllRounds().filter(e => !e.round.complete);
}

function sqlList(keys) {
    return keys.map(k => `'${k}'`).join(", ");
}

function openSQL() {
    return "delete from public.open_rounds;\n" +
        (season.open.length ? `insert into public.open_rounds values ${season.open.map(k => `('${k}')`).join(", ")};` : "");
}

function readVotes(text) {
    votes = {};
    let rows = 0;
    for (const found of text.matchAll(/([a-z0-9-]+-m\d+)\s*[,\t]\s*(\d+)\s*[,\t]\s*(\d+)/gi)) {
        const [, match, girl, count] = found;
        (votes[match] = votes[match] || {})[girl.padStart(3, "0")] = Number(count);
        rows++;
    }
    /* choose winners; only the two girls in a match count, ties stay open */
    liveRounds().forEach(entry => entry.round.matches.forEach(m => {
        const v = votes[m.key];
        if (!v) { return; }
        const a = v[m.a] || 0, b = v[m.b] || 0;
        if (a !== b) { chosen[m.key] = a > b ? m.a : m.b; }
        else { delete chosen[m.key]; }
    }));
    return rows;
}

function renderRounds() {
    const live = liveRounds();
    const published = Object.keys(season.results);
    view.innerHTML = `
    <div class="box">
        <h3>Open voting</h3>
        ${live.length ? live.map(e => `<div class="row"><label><input type="checkbox" data-open="${e.round.key}" ${season.open.includes(e.round.key) ? "checked" : ""}>
            ${esc(e.title)} (${e.round.matches.length} matches)</label></div>`).join("") : "<p>No round is waiting. Assign groups (step 1) or pick the wildcard girls (step 4).</p>"}
        <p class="muted">After changing the ticks: download season-data.js, upload it, and run this in the Supabase SQL Editor:</p>
        <textarea readonly>${openSQL()}</textarea>
    </div>
    <div class="box">
        <h3>Close a round and publish winners</h3>
        <p class="muted">Run this in the SQL Editor, copy the single result cell and paste it below.</p>
        <textarea readonly>select string_agg(match_key || ',' || girl_id || ',' || votes, E'\\n')
from (select match_key, girl_id, count(*) as votes from public.matchup_votes
      where round_key in (${sqlList(season.open.length ? season.open : live.map(e => e.round.key)) || "''"})
      group by 1, 2) t;</textarea>
        <textarea id="paste" placeholder="Paste the vote counts here"></textarea>
        <div class="row"><button id="read">Count votes</button></div>
        <p class="muted">Ties and matches with no votes are left blank: click a girl to decide them yourself.</p>
        ${live.map(e => {
            const done = e.round.matches.filter(m => chosen[m.key]).length;
            return `<details data-round="${e.round.key}"><summary><b>${esc(e.title)}</b>: ${done} of ${e.round.matches.length} decided</summary>
            ${e.round.matches.map((m, i) => `<div class="match">${i + 1}.
                ${[m.a, m.b].map(id => `<button data-win="${m.key}" data-id="${id}" class="${chosen[m.key] === id ? "on" : ""}">${esc(nameOf(id))} (${id}) · ${(votes[m.key] || {})[id] || 0} votes</button>`).join("vs")}
            </div>`).join("")}</details>
            <div class="row"><button class="primary" data-publish="${e.round.key}" ${done === e.round.matches.length ? "" : "disabled"}>Publish ${esc(e.title)}</button></div>`;
        }).join("")}
    </div>
    ${published.length ? `<div class="box"><h3>Undo</h3><p class="muted">Removes a published round and any later rounds in the same bracket.</p>
        <div class="row">${published.map(k => `<button data-undo="${k}">Undo ${k}</button>`).join("")}</div></div>` : ""}`;

    view.querySelectorAll("[data-open]").forEach(c => c.onchange = () => {
        season.open = season.open.filter(k => k !== c.dataset.open);
        if (c.checked) { season.open.push(c.dataset.open); }
        changed();
    });
    $("#read").onclick = () => {
        const rows = readVotes($("#paste").value);
        alert(rows ? `Read ${rows} vote totals.` : "No vote totals found in that text.");
        render();
    };
    view.querySelectorAll("[data-win]").forEach(b => b.onclick = () => {
        chosen[b.dataset.win] = b.dataset.id;
        const openIds = [...view.querySelectorAll("details[open]")].map(d => d.dataset.round);
        const y = scrollY;
        render();
        openIds.forEach(id => { const d = view.querySelector(`details[data-round="${id}"]`); if (d) { d.open = true; } });
        scrollTo(0, y);
    });
    view.querySelectorAll("[data-publish]").forEach(b => b.onclick = () => {
        const key = b.dataset.publish;
        const round = live.find(e => e.round.key === key).round;
        season.results[key] = round.matches.map(m => chosen[m.key]);
        season.open = season.open.filter(k => k !== key);
        changed();
    });
    view.querySelectorAll("[data-undo]").forEach(b => b.onclick = () => {
        const key = b.dataset.undo;
        if (!confirm(`Undo ${key} and everything after it in that bracket?`)) { return; }
        const group = key.match(/^g(\d)-r(\d+)$/);
        const order = ["wildcard", "round-of-128", "round-of-64", "round-of-32", "round-of-16", "quarter-finals", "semi-finals", "third-place", "grand-final"];
        Object.keys(season.results).forEach(k => {
            const other = k.match(/^g(\d)-r(\d+)$/);
            const later = group
                ? (other && other[1] === group[1] && Number(other[2]) >= Number(group[2])) || !other
                : order.indexOf(k) >= order.indexOf(key);
            if (later) { delete season.results[k]; }
        });
        season.open = [];
        chosen = {};
        changed();
    });
}

/* ---------- 4. wildcard ---------- */

function renderWildcard() {
    const s = getSeason();
    view.innerHTML = [1, 2, 3, 4].map(g => {
        const bracket = s.groups[g];
        if (!bracket.complete) { return `<div class="box"><h3>Group ${g}</h3><p>Finish this group's bracket first.</p></div>`; }
        /* later rounds first: these girls went furthest */
        const out = [...bracket.rounds].reverse().flatMap(r => r.matches.map(m => ({ id: m.winner === m.a ? m.b : m.a, round: r.name })));
        return `<div class="box"><h3>Group ${g}: ${season.picks[g].length} of 12 picked</h3>
            <div class="picks">${out.map(o => `<button data-pick="${g}" data-id="${o.id}" class="${season.picks[g].includes(o.id) ? "on" : ""}">${esc(nameOf(o.id))} · out in ${o.round}</button>`).join("")}</div></div>`;
    }).join("");

    view.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
        if (season.results.wildcard) { alert("The wildcard round is already published. Undo it first."); return; }
        const list = season.picks[b.dataset.pick];
        const at = list.indexOf(b.dataset.id);
        if (at >= 0) { list.splice(at, 1); }
        else if (list.length < 12) { list.push(b.dataset.id); }
        else { alert("12 girls are already picked for this group."); return; }
        const positions = [...view.querySelectorAll(".picks")].map(p => p.scrollTop);
        const y = scrollY;
        changed();
        view.querySelectorAll(".picks").forEach((p, i) => { p.scrollTop = positions[i]; });
        scrollTo(0, y);
    });
}

function render() {
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    $("#counts").textContent = [1, 2, 3, 4].map(n => `Group ${n}: ${getGirlsByGroup(n).length}`).join(" · ") +
        ` · Not assigned: ${getAllGirls().filter(g => !g.group).length}`;
    ({ groups: renderGroups, images: renderImages, rounds: renderRounds, wildcard: renderWildcard })[tab]();
}

document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
$("#download").onclick = () => save("season-data.js", seasonFile());

if (draft && JSON.stringify(draft) !== JSON.stringify(snapshot())) {
    $("#restore").hidden = false;
    $("#restore").onclick = () => { Object.assign(season, draft); changed(); };
}

render();

/* =========================================================
   MEGA MESSY TOURNAMENT - BRACKET + MATCHUP SCREEN
   Two-sided bracket: both halves meet in the middle. Used by the group
   pages and every tournament stage page.

   mountBracket(element, bracket, { waiting: "text" })
========================================================= */

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* A missing girl shows as "TBA" with the ?.png fallback image */

function hasGirl(id) {
    return Boolean(getGirl(id));
}

function girlName(id) {
    const girl = getGirl(id);
    return girl ? girl.name : GIRL_TBA_NAME;
}

function loadGirlImages(root) {
    root.querySelectorAll("img[data-girl]").forEach(img => {
        const slot = img.dataset.slot || "t";
        setGirlImage(img, img.dataset.girl, slot, () => {
            img.src = getGirlFallbackImage(slot);
        }, false);
    });
}

function entryHTML(id, state, tag) {
    return `<span class="fb-ent ${state}${hasGirl(id) ? "" : " tba"}">
        <img data-girl="${esc(id)}" alt="" loading="lazy">
        <span class="fb-name">${esc(girlName(id))}</span>
        <span class="fb-tag">${tag}</span>
    </span>`;
}

function mountBracket(root, bracket, options = {}) {

    root.classList.add("fb");

    if (!bracket.rounds.length) {
        root.innerHTML = `<div class="fb-empty">${esc(options.waiting || "This bracket has not been drawn yet.")}</div>`;
        return;
    }

    const current = bracket.rounds[bracket.rounds.length - 1];
    const canVote = !bracket.complete && current.open && isVotingEnabled() && isVotingConfigured();
    const decided = bracket.rounds.reduce((n, r) => n + r.matches.filter(m => m.winner).length, 0);
    const total = Math.max(decided, bracket.entrants.length - bracket.target);
    const picks = getMyPicks();

    const state = bracket.complete
        ? "Complete"
        : current.name;

    const status = bracket.complete
        ? `${bracket.survivors.length} ${bracket.survivors.length === 1 ? "winner" : "girls move on"}`
        : canVote
            ? `Voting open · ${current.matches.length} matches`
            : "Voting is closed for this round";

    /* ---------- two-sided bracket columns ---------- */

    /* rounds not drawn yet show as empty boxes, so both sides reach the middle */
    const rounds = bracket.rounds.slice();
    if (!bracket.complete) {
        let left = current.n - current.matches.length;
        let step = 0;
        while (left > bracket.target) {
            const count = left - Math.max(bracket.target, Math.ceil(left / 2));
            if (count < 1) { break; }
            rounds.push({ name: step++ ? "Later round" : "Next round", n: left, byes: [], matches: Array(count).fill(null), future: true });
            left -= count;
        }
    }

    const emptyEntry = `<span class="fb-ent tba"><span class="fb-box"></span><span class="fb-name">TBA</span></span>`;

    function matchHTML(round, m, i) {
        if (round.future) { return `<div class="fb-match tbd">${emptyEntry}${emptyEntry}</div>`; }
        const isCurrent = round === current && !bracket.complete;
        const side = id => entryHTML(
            id,
            m.winner ? (m.winner === id ? "w" : "l") : (picks[m.key] === id ? "mine" : ""),
            m.winner ? (m.winner === id ? "Won" : "Out") : (picks[m.key] === id ? "Your vote" : "")
        );
        const tagName = isCurrent ? "button" : "div";
        return `<${tagName} class="fb-match" ${isCurrent ? `type="button" data-match="${i}"` : ""}>${side(m.a)}${side(m.b)}</${tagName}>`;
    }

    /* part: "left", "right" or "final" */
    function columnHTML(round, part) {
        const half = list => Math.ceil(list.length / 2);
        const slice = list => part === "final" ? [0, list.length]
            : part === "left" ? [0, half(list)] : [half(list), list.length];

        const [from, to] = slice(round.matches);
        const matches = round.matches.slice(from, to).map((m, k) => matchHTML(round, m, from + k)).join("");

        const sideByes = round.byes.slice(...slice(round.byes));
        const byes = sideByes.length
            ? `<div class="fb-sub">${sideByes.length} byes</div>` +
              sideByes.slice(0, 3).map(id => `<div class="fb-match">${entryHTML(id, "", "Bye")}</div>`).join("") +
              (sideByes.length > 3 ? `<div class="fb-sub">+ ${sideByes.length - 3} more byes</div>` : "")
            : "";

        const count = to - from;
        const isCurrent = round === current && !bracket.complete;

        return `<div class="fb-col fb-${part}" ${isCurrent && part !== "right" ? "data-current" : ""}>
            <div><h3>${esc(round.name)}</h3><div class="fb-sub">${round.n} girls · ${count} ${count === 1 ? "match" : "matches"}</div></div>
            <div class="fb-list">${byes}${matches}</div>
        </div>`;
    }

    /* a single last match sits in the middle on its own */
    const last = rounds[rounds.length - 1];
    const hasFinal = last.matches.length === 1 && !last.byes.length;
    const sideRounds = hasFinal ? rounds.slice(0, -1) : rounds;

    const columns =
        sideRounds.map(round => columnHTML(round, "left")).join("") +
        (hasFinal ? columnHTML(last, "final") : "") +
        sideRounds.slice().reverse().map(round => columnHTML(round, "right")).join("");

    const results = bracket.complete
        ? `<div class="fb-cards">${bracket.survivors.map(id => `
              <${hasGirl(id) ? "a" : "div"} class="fb-card" ${hasGirl(id) ? `href="${esc(getGirlProfileURL(id))}"` : ""}>
                  <img data-girl="${esc(id)}" data-slot="a" alt="${esc(girlName(id))}" loading="lazy">
                  <b>${esc(girlName(id))}</b>
              </${hasGirl(id) ? "a" : "div"}>`).join("")}</div>`
        : `<div class="fb-empty">Results appear here when this bracket is finished.</div>`;

    root.innerHTML = `
        <div class="fb-progress">
            <strong>${esc(state)}</strong>
            <span>${esc(status)}</span>
            <div class="fb-bar" role="progressbar" aria-label="Matches decided" aria-valuenow="${decided}" aria-valuemax="${total}"><b style="width:${total ? decided / total * 100 : 0}%"></b></div>
        </div>
        <div class="fb-vote-start" ${canVote ? "" : "hidden"}><button type="button" class="button" data-start>Start voting</button></div>
        <div class="fb-tabs">
            <button type="button" class="fb-tab ${bracket.complete ? "" : "active"}" data-tab="bracket">Bracket</button>
            <button type="button" class="fb-tab ${bracket.complete ? "active" : ""}" data-tab="results">Results</button>
        </div>
        <div data-view="bracket" ${bracket.complete ? "hidden" : ""}><div class="fb-scroll"><div class="fb-bracket">${columns}</div></div></div>
        <div data-view="results" ${bracket.complete ? "" : "hidden"}>${results}</div>
    `;

    loadGirlImages(root);

    /* show the current round (left side first) */
    const scroller = root.querySelector(".fb-scroll");
    const target = root.querySelector("[data-current]");
    if (target) {
        scroller.scrollLeft = target.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    }

    root.querySelectorAll("[data-tab]").forEach(tab => tab.addEventListener("click", () => {
        root.querySelectorAll("[data-tab]").forEach(t => t.classList.toggle("active", t === tab));
        root.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== tab.dataset.tab; });
    }));

    const open = index => openMatchups(current, index, canVote, () => mountBracket(root, bracket, options));

    root.querySelectorAll("[data-match]").forEach(button =>
        button.addEventListener("click", () => open(Number(button.dataset.match))));

    root.querySelector("[data-start]").addEventListener("click", () => {
        const mine = getMyPicks();
        const first = current.matches.findIndex(m => !mine[m.key]);
        open(Math.max(0, first));
    });
}

/* ---------- the matchup screen ---------- */

function openMatchups(round, startIndex, canVote, onClose) {

    let index = startIndex;
    let selected = null;
    let busy = false;
    let message = "";

    const modal = document.createElement("div");
    modal.className = "fb-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    const light = document.createElement("div");
    light.className = "fb-light";
    light.hidden = true;
    light.innerHTML = "<img alt=''>";
    light.addEventListener("click", () => { light.hidden = true; });

    function close() {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
        modal.remove();
        light.remove();
        onClose();
    }

    function move(step) {
        index = Math.min(round.matches.length - 1, Math.max(0, index + step));
        selected = null;
        message = "";
        draw();
    }

    function choose(id) {
        const match = round.matches[index];
        if (busy || !canVote || getMyPicks()[match.key]) { return; }
        if (!hasGirl(id) || !hasGirl(match.a) || !hasGirl(match.b)) { return; }
        selected = id;
        draw();
    }

    async function submit() {
        const match = round.matches[index];
        if (busy || !selected) { return; }
        busy = true;
        message = "Saving your vote…";
        draw();

        const result = await castMatchVote(round.key, match.key, selected);
        busy = false;

        if (result.ok) {
            selected = null;
            const mine = getMyPicks();
            const count = round.matches.length;
            let next = -1;
            for (let k = 1; k < count; k++) {
                const i = (index + k) % count;
                if (!mine[round.matches[i].key]) { next = i; break; }
            }
            if (next >= 0) { index = next; message = "Vote counted. Next matchup."; }
            else { message = "Thanks! You have voted in every matchup of this round."; }
        } else if (result.alreadyVoted) {
            selected = null;
            message = "You have already voted on this matchup.";
        } else if (result.votingClosed) {
            canVote = false;
            selected = null;
            message = "Voting for this round is closed.";
        } else {
            message = result.error;
        }

        if (modal.isConnected) { draw(); }
    }

    function draw() {
        const match = round.matches[index];
        const mine = getMyPicks()[match.key];
        const voted = round.matches.filter(m => getMyPicks()[m.key]).length;
        const waiting = !hasGirl(match.a) || !hasGirl(match.b);
        const note = message || (waiting ? "This matchup is waiting for a girl (TBA)." : "");

        const choice = (id, letter) => `
            <div class="fb-choice">
                <button type="button" class="fb-pick ${selected === id || mine === id ? "sel" : ""}" data-pick="${esc(id)}"
                    aria-label="Choose ${esc(girlName(id))}" ${canVote && !mine && !busy && !waiting ? "" : "disabled"}>
                    <img data-girl="${esc(id)}" data-slot="a" alt="${esc(girlName(id))}">
                </button>
                <b>${letter}: ${esc(girlName(id))}</b>
                <span class="fb-tag">${match.winner ? (match.winner === id ? "Winner" : "Out") : mine === id ? "Your vote" : ""}</span>
                <span class="fb-links">
                    <button type="button" data-zoom="${esc(id)}">Enlarge</button>
                    ${hasGirl(id) ? `<a href="${esc(getGirlProfileURL(id))}" target="_blank" rel="noopener">Profile</a>` : ""}
                </span>
            </div>`;

        modal.innerHTML = `
            <div class="fb-sheet">
                <div class="fb-head">
                    <h2>${esc(round.name)}</h2>
                    <span>Match ${index + 1} of ${round.matches.length} · ${voted} voted</span>
                    <button type="button" class="fb-btn fb-close" data-close>Close (Esc)</button>
                </div>
                <div class="fb-body">${choice(match.a, "A")}<div class="fb-vs">VS</div>${choice(match.b, "B")}</div>
                <div class="fb-foot">
                    <div class="fb-message" role="status">${esc(note)}</div>
                    <div class="fb-nav">
                        <button type="button" class="fb-btn" data-prev ${index === 0 ? "disabled" : ""}>← Previous</button>
                        <button type="button" class="fb-btn primary" data-submit ${selected && !busy ? "" : "disabled"}>Confirm vote (Space)</button>
                        <button type="button" class="fb-btn" data-next ${index === round.matches.length - 1 ? "disabled" : ""}>Skip →</button>
                    </div>
                </div>
            </div>`;

        loadGirlImages(modal);
    }

    modal.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) { return; }
        if (button.dataset.pick) { choose(button.dataset.pick); }
        else if (button.dataset.zoom) {
            setGirlImage(light.firstChild, button.dataset.zoom, "a");
            light.hidden = false;
        }
        else if ("close" in button.dataset) { close(); }
        else if ("prev" in button.dataset) { move(-1); }
        else if ("next" in button.dataset) { move(1); }
        else if ("submit" in button.dataset) { submit(); }
    });

    function onKey(event) {
        if (event.ctrlKey || event.metaKey || event.altKey) { return; }
        const match = round.matches[index];
        if (event.key === "Escape") { light.hidden ? close() : (light.hidden = true); }
        else if (event.key === "ArrowLeft") { event.preventDefault(); choose(match.a); }
        else if (event.key === "ArrowRight") { event.preventDefault(); choose(match.b); }
        else if (event.key === " " && selected) { event.preventDefault(); submit(); }
    }

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    document.body.append(modal, light);
    draw();
}

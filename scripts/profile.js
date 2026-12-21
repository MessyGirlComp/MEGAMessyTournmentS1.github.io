/* =========================================================
   GIRL PROFILE   girls/profiles/profile.html?girl=001
========================================================= */

(function buildProfile() {

    const content = document.getElementById("profileContent");
    const id = new URLSearchParams(location.search).get("girl");
    const girl = id ? getGirl(id) : null;

    if (!girl) {
        const error = document.getElementById("errorTemplate").content.cloneNode(true);
        error.querySelector('[data-field="errorMessage"]').textContent = "We couldn't find that girl.";
        error.querySelector("[data-home-link]").href = getAllGirlsURL();
        content.appendChild(error);
        return;
    }

    content.appendChild(document.getElementById("profileTemplate").content.cloneNode(true));

    const all = selector => content.querySelectorAll(selector);
    const one = selector => content.querySelector(selector);
    const fill = (field, value) => all(`[data-field="${field}"]`).forEach(el => { el.textContent = value; });

    document.title = `${girl.name} | MEGA Messy Tournament`;

    const groupText = girl.group ? `Qualifying Group ${girl.group}` : "Group to be announced";

    fill("name", girl.name);
    fill("id", girl.id);
    fill("qualifyingGroup", groupText);
    fill("group", groupText);
    fill("age", girl.age || "Unknown");
    fill("bio", girl.bio || (girl.appearance ? "" : "Coming soon."));
    fill("appearance", girl.appearance || "");
    fill("reactionLabel", `Reaction to Being ${getMessVerb(girl)}`);
    fill("reaction", girl.reaction || "Coming soon.");
    fill("messType", girl.messType || "Other");
    fill("mediaSource", [girl.from, girl.mediaSourceType].filter(Boolean).join(" · "));
    fill("status", getGirlStatus(girl) || "Currently Competing");
    fill("videoHeading", `Watch ${girl.name} Getting ${getMessVerb(girl)}`);

    const groupLink = one("[data-group-link]");
    if (girl.group) { groupLink.href = getGroupURL(girl.group); }

    const vote = one("#voteButton");
    vote.disabled = !girl.group || getStatusKey(girl) === "eliminated";
    vote.addEventListener("click", () => {
        const progress = getTournamentStatus(girl);
        const stage = progress && progress.stage;
        location.href = stage && stage !== "groups" ? stageURL(stage) : getGroupURL(girl.group);
    });

    /* ---------- image carousel: A, B, C ---------- */

    const images = [...all("[data-slide-image]")];
    const dots = [...all(".carousel-dot")];
    let current = 0;

    images.forEach((img, i) => {
        img.alt = `${girl.name} image ${i + 1}`;
        setGirlImage(img, girl, "abc"[i]);
    });

    function show(index) {
        current = (index + images.length) % images.length;
        images.forEach((img, i) => img.classList.toggle("active", i === current));
        dots.forEach((dot, i) => dot.classList.toggle("active", i === current));
    }

    one(".carousel-arrow.prev").addEventListener("click", () => show(current - 1));
    one(".carousel-arrow.next").addEventListener("click", () => show(current + 1));
    dots.forEach((dot, i) => dot.addEventListener("click", () => show(i)));

    /* ---------- ratings ---------- */

    const rated = RATING_CATEGORIES.filter(c => girl.ratings && Number(girl.ratings[c.key]) > 0);

    if (!rated.length) {
        one("[data-ratings-section]").hidden = true;
    } else {
        one("[data-ratings-grid]").innerHTML = rated.map(c => {
            const score = Math.min(RATING_MAX, Number(girl.ratings[c.key]));
            return `<div class="rating-card">
                <div class="rating-icon"><img src="${escapeHTML(siteURL(RATING_ICON_FOLDER + c.image))}" alt="" data-icon="${c.icon}"></div>
                <div class="rating-label">${c.label}</div>
                <div class="rating-score">${score}<small> / ${RATING_MAX}</small></div>
                <div class="rating-bar"><div class="rating-bar-fill" style="width:${score / RATING_MAX * 100}%"></div></div>
            </div>`;
        }).join("");

        all("img[data-icon]").forEach(img => img.addEventListener("error", () => {
            img.replaceWith(img.dataset.icon);
        }));
    }

    /* ---------- YouTube iframe ---------- */

    const placeholder = one("[data-video-placeholder]");
    const wrapper = one("[data-video-wrapper]");

    if (/^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\//.test(girl.youtube || "")) {
        one("[data-video-frame]").src = girl.youtube;
        placeholder.hidden = true;
    } else {
        wrapper.hidden = true;
        setGirlImage(one("[data-video-thumb]"), girl, "t");
    }

})();

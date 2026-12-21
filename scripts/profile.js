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

    /* ---------- text: anything with no data is hidden ---------- */

    const hide = el => { if (el) { el.style.display = "none"; } };
    const clean = value => String(value ?? "").trim();

    const groupText = girl.group ? `Qualifying Group ${girl.group}` : "";
    const reaction = clean(girl.reaction);
    const verb = girl.messType ? getMessVerb(girl) : "Messed";

    const fields = {
        name: girl.name,
        id: girl.id,
        qualifyingGroup: groupText,
        group: groupText,
        age: girl.age,
        bio: girl.bio,
        appearance: girl.appearance,
        reactionLabel: reaction ? `Reaction to Being ${verb}` : "",
        reaction: reaction,
        messType: girl.messType,
        mediaSource: [girl.from, girl.mediaSourceType].filter(Boolean).join(" · "),
        status: getGirlStatus(girl),
        videoHeading: `Watch ${girl.name} Getting ${verb}`
    };

    Object.entries(fields).forEach(([field, value]) => fill(field, clean(value)));

    /* Hide each empty field. Its wrapper (and so its label) is hidden
       too when nothing else in that wrapper has any content. */

    all("[data-field]").forEach(el => {
        if (el.textContent.trim()) { return; }
        hide(el);

        const box = el.closest("[data-row]") || el.parentElement;
        if (!box || box === content) { return; }

        const inUse = box.querySelector("img, iframe, button, a") ||
            [...box.querySelectorAll("[data-field]")].some(f => f.textContent.trim());

        if (!inUse) { hide(box); }
    });

    const groupLink = one("[data-group-link]");
    if (girl.group) {
        if (groupLink) { groupLink.href = getGroupURL(girl.group); }
    } else {
        hide(groupLink);
    }

    const vote = one("#voteButton");
    vote.disabled = !girl.group || getStatusKey(girl) === "eliminated";
    if (!girl.group) { hide(vote); }
    vote.addEventListener("click", () => {
        const progress = getTournamentStatus(girl);
        const stage = progress && progress.stage;
        location.href = stage && stage !== "groups" ? stageURL(stage) : getGroupURL(girl.group);
    });

    /* ---------- image carousel: A, B, C ---------- */

    const images = [...all("[data-slide-image]")];
    const dots = [...all(".carousel-dot")];
    let current = 0;

    function show(index) {
        current = (index + images.length) % images.length;
        images.forEach((img, i) => img.classList.toggle("active", i === current));
        dots.forEach((dot, i) => dot.classList.toggle("active", i === current));
    }

    one(".carousel-arrow.prev").addEventListener("click", () => show(current - 1));
    one(".carousel-arrow.next").addEventListener("click", () => show(current + 1));
    dots.forEach((dot, i) => dot.addEventListener("click", () => show(i)));

    images.forEach((img, i) => {
        img.alt = `${girl.name} image ${i + 1}`;

        if (i < 2) {
            setGirlImage(img, girl, "abc"[i]);
            return;
        }

        /* image C: no fallback picture, remove the slide if it's missing */
        setGirlImage(img, girl, "c", () => {
            const index = images.indexOf(img);
            images.splice(index, 1);
            img.remove();
            dots.splice(index, 1).forEach(dot => dot.remove());
            show(current >= images.length ? 0 : current);
        }, false);
    });

    /* ---------- ratings ---------- */

    const rated = RATING_CATEGORIES.filter(c => girl.ratings && Number(girl.ratings[c.key]) > 0);

    if (!rated.length) {
        hide(one("[data-ratings-section]"));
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
        /* no video: hide the whole video area, with no thumbnail */
        const section = wrapper.closest("[data-video-section], section");

        if (section && !section.querySelector('[data-field="name"]')) {
            hide(section);
        } else {
            [wrapper, placeholder, ...all('[data-field="videoHeading"]')].forEach(hide);
        }
    }

})();

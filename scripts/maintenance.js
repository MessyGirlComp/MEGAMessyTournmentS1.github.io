/* =========================================================
   MAINTENANCE MODE
   true  = visitors are sent to maintenance.html
   false = the site works normally

   To look at the site yourself while it is on, open any page
   with ?preview=1 on the end. ?preview=0 turns that off.
========================================================= */

const MAINTENANCE_MODE = false;

(function () {

    const root = new URL("../", document.currentScript.src);
    let preview = false;

    try {
        const flag = new URLSearchParams(location.search).get("preview");
        if (flag === "1") { sessionStorage.setItem("mmt_preview", "1"); }
        if (flag === "0") { sessionStorage.removeItem("mmt_preview"); }
        preview = sessionStorage.getItem("mmt_preview") === "1";
    } catch (e) {}

    if (MAINTENANCE_MODE && !preview) {
        location.replace(new URL("maintenance.html", root).href);
    }

})();

// Opening a page from a home page tile: the tile lifts out of the stack and unfolds into the page's heading.
// Normally js/main.js has the page ready and it all happens in one movement (unfoldTile). If the page isn't ready,
// or the site is opened from a folder, the tile lifts on the home page (liftTile) and the new page carries on
// from there. For that, this file loads at the start of <body>.
window.pageStarts = {}; // filled by the scripts of single pages, used by js/main.js

(function () {
    const root = document.documentElement;
    const lying = "perspective(1300px) rotateX(58deg) rotateZ(45deg)"; // how the tiles lie in the stack
    const facing = "perspective(1300px) rotateX(16deg) rotateZ(10deg)";
    const flat = "perspective(1300px) rotateX(0deg) rotateZ(0deg)";

    // Where the tile waits while the browser changes page: the same place on both pages
    function middle() {
        const width = Math.min(window.innerWidth * 0.68, 400);
        const height = width * 0.6;
        return { left: (window.innerWidth - width) / 2, top: window.innerHeight * 0.4 - height / 2, width, height };
    }

    const box = (b, radius, transform) => ({
        left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px",
        borderRadius: radius + "px", transform
    });

    function makeCard(page) {
        const place = middle();
        const card = document.createElement("div");
        card.className = "tile-card";
        card.dataset.page = page;
        card.setAttribute("aria-hidden", "true");
        const shade = document.createElement("div");
        const name = document.createElement("span");
        name.textContent = page[0].toUpperCase() + page.slice(1);
        name.style.left = place.width * 0.07 + "px";
        name.style.top = place.width * 0.06 + "px";
        name.style.fontSize = place.width * 0.1 + "px";
        card.append(shade, name);
        Object.assign(card.style, box(place, 24, facing));
        document.body.append(card);
        return card;
    }

    // Where a tile in the stack is, as a flat square
    function placeOf(tile) {
        const seen = tile.querySelector(".tile-top").getBoundingClientRect();
        const size = seen.width / Math.SQRT2; // a square turned by 45 degrees looks this much wider
        return {
            left: seen.left + (seen.width - size) / 2, top: seen.top + (seen.height - size) / 2,
            width: size, height: size
        };
    }

    // The card becomes the heading while the rest of the page rises in below it
    async function land(card, frames, move, page) {
        const band = page.querySelector(".page-band");
        try {
            const title = band.querySelector("h1");
            const bandBox = band.getBoundingClientRect();
            const titleBox = title.getBoundingClientRect();
            const [shade, name] = card.children;
            const small = parseFloat(name.style.fontSize);
            const large = parseFloat(getComputedStyle(title).fontSize);
            const start = `translate(${parseFloat(name.style.left)}px, ${parseFloat(name.style.top)}px) scale(${small / large})`;
            const end = `translate(${titleBox.left - bandBox.left}px, ${titleBox.top - bandBox.top}px)`;
            const light = getComputedStyle(title).color;
            Object.assign(name.style, { left: 0, top: 0, fontSize: large + "px", transform: start });

            const landing = card.animate([...frames, box(bandBox, 0, flat)], { ...move, fill: "both" });
            shade.animate([{ opacity: 0 }, { opacity: 1 }], { ...move, fill: "both" });
            name.animate([{ transform: start, color: "#fff" }, { transform: end, color: light }], { ...move, fill: "both" });
            if (frames.length > 1) name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 40, fill: "backwards" });

            const rows = page.querySelectorAll(".timeline-item, .main-content > :not(.timeline)");
            [...rows].filter(row => row.offsetParent).slice(0, 8).forEach((row, i) => row.animate(
                [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }],
                { duration: 380, delay: move.duration * 0.3 + i * 40, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }));
            document.querySelectorAll(".topbar, .page-tabs").forEach(bar => {
                if (bar.matches(".page-tabs") && getComputedStyle(bar).position === "fixed") return; // phones: the bar stays put
                bar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: move.duration * 0.35, fill: "backwards" });
            });
            root.classList.remove("unfolding");
            band.style.visibility = "hidden";
            await landing.finished;
            band.querySelector("p").animate([{ opacity: 0 }, { opacity: 1 }], 200);
        } finally {
            band.style.visibility = "";
            resetTile();
        }
    }

    window.resetTile = function () {
        root.classList.remove("lifting", "unfolding");
        document.querySelectorAll(".tile-card").forEach(card => card.remove());
        document.querySelector(".lifted")?.classList.remove("lifted");
    };

    // ---------- The page is ready: one movement ----------
    // swap() puts the new page in place of the home page and returns it
    window.unfoldTile = async function (tile, home, swap) {
        const from = placeOf(tile);
        tile.classList.add("lifted");
        Object.assign(home.style, { // stays where it is, fading out
            position: "fixed", top: -window.scrollY + "px", left: 0, width: "100%", zIndex: 1, pointerEvents: "none"
        });
        const fade = home.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease-out", fill: "both" });
        const page = swap();
        const card = makeCard(page.dataset.page);
        await land(card, [box(from, from.width * 0.12, lying), { ...box(middle(), 24, facing), offset: 0.4 }],
            { duration: 520, easing: "cubic-bezier(0.3, 0.1, 0.2, 1)" }, page);
        home.style.cssText = home.style.cssText.replace(/(position|top|left|width|z-index|pointer-events):[^;]*;/g, "");
        fade.cancel();
    };

    // ---------- Otherwise: lift the tile here, unfold it on the new page ----------
    window.liftTile = function (tile, done) {
        const from = placeOf(tile);
        const card = makeCard(tile.dataset.page);
        tile.classList.add("lifted");
        root.classList.add("lifting");
        card.lastChild.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], 200);
        card.animate([box(from, from.width * 0.12, lying), box(middle(), 24, facing)],
            { duration: 200, easing: "cubic-bezier(0.3, 0, 0.6, 1)" });
        setTimeout(done, 200);
    };

    if (!root.classList.contains("from-tile")) return;
    const name = location.pathname.split("/").pop().replace(".html", "");
    const card = makeCard(name);
    root.classList.add("unfolding"); // hides the page until the tile starts to move
    document.addEventListener("DOMContentLoaded", () =>
        land(card, [box(middle(), 24, facing)], { duration: 380, easing: "cubic-bezier(0.25, 0.4, 0.2, 1)" },
            document.querySelector(".page")));
})();

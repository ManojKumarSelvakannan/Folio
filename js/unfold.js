// Opening a page from a home page tile: the tile lifts out of the stack and turns to face you (home page),
// then unfolds into the heading of the new page (that page). Loaded at the start of <body> on every page,
// so the new page can draw the tile in the same spot before anything else appears.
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

    // ---------- Home page: lift the tile ----------
    window.liftTile = function (tile, done) {
        const seen = tile.querySelector(".tile-top").getBoundingClientRect();
        const size = seen.width / Math.SQRT2; // a square turned by 45 degrees looks this much wider
        const from = {
            left: seen.left + (seen.width - size) / 2, top: seen.top + (seen.height - size) / 2,
            width: size, height: size
        };
        const card = makeCard(tile.dataset.page);
        tile.classList.add("lifted");
        root.classList.add("lifting");
        card.lastChild.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], 300);
        card.animate([box(from, size * 0.12, lying), box(middle(), 24, facing)],
            { duration: 300, easing: "cubic-bezier(0.3, 0, 0.2, 1)" });
        setTimeout(done, 300);
    };

    window.resetTile = function () {
        root.classList.remove("lifting", "unfolding");
        document.querySelectorAll(".tile-card").forEach(card => card.remove());
        document.querySelector(".lifted")?.classList.remove("lifted");
    };

    // ---------- New page: unfold the tile into the heading ----------
    if (!root.classList.contains("from-tile")) return;
    const card = makeCard(document.body.dataset.page);
    root.classList.add("unfolding"); // hides the page until the tile starts to move

    document.addEventListener("DOMContentLoaded", async () => {
        try {
            const band = document.querySelector(".page-band");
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

            const move = { duration: 460, easing: "cubic-bezier(0.45, 0, 0.15, 1)", fill: "both" };
            const landing = card.animate([box(middle(), 24, facing), box(bandBox, 0, flat)], move);
            shade.animate([{ opacity: 0 }, { opacity: 1 }], move);
            name.animate([{ transform: start, color: "#fff" }, { transform: end, color: light }], move);

            const rows = document.querySelectorAll(".timeline-item, .main-content > :not(.timeline)");
            [...rows].filter(row => row.offsetParent).slice(0, 8).forEach((row, i) => row.animate(
                [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }],
                { duration: 420, delay: 180 + i * 55, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }));
            document.querySelectorAll(".topbar, .page-tabs").forEach(bar => {
                if (bar.matches(".page-tabs") && getComputedStyle(bar).position === "fixed") return; // phones: the bar stays put
                bar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 160, fill: "backwards" });
            });
            root.classList.remove("unfolding");
            band.style.visibility = "hidden";
            await landing.finished;
            band.style.visibility = "";
            band.querySelector("p").animate([{ opacity: 0 }, { opacity: 1 }], 220);
        } finally {
            document.querySelector(".page-band").style.visibility = "";
            resetTile();
        }
    });
})();

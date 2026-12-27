// Home page: builds the 3D stack from the links in .stack-list.
pageStarts.home = function (page) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 620px)"); // same width as css/mobile.css
    const stack = page.querySelector(".stack");
    const rig = stack.querySelector(".stack-tiles");
    const note = stack.querySelector(".stack-note");
    const links = [...stack.querySelectorAll(".stack-list a")];

    // ---------- Name: letters rise one by one ----------
    let n = 0;
    page.querySelectorAll(".hero-name > span").forEach(word => {
        const letters = [...word.textContent].map(letter => {
            const i = document.createElement("i");
            i.style.setProperty("--n", n++);
            i.textContent = letter === " " ? "\u00a0" : letter;
            return i;
        });
        word.replaceChildren(...letters);
    });

    // ---------- Tiles ----------
    const tiles = links.map((link, index) => {
        const tile = document.createElement("div");
        tile.className = "tile";
        tile.dataset.page = link.dataset.page;
        tile.dataset.index = index;
        for (let z = 0; z <= 12; z += 3) {
            const layer = document.createElement("i"); // stacked layers give the tile its thickness
            layer.style.transform = `translateZ(${z}px)`;
            tile.append(layer);
        }
        const top = document.createElement("div");
        top.className = "tile-top";
        top.textContent = link.textContent;
        tile.append(top);
        tile.addEventListener("click", e => {
            if (e.metaKey || e.ctrlKey) window.open(link.href, "_blank", "noopener");
            else openPage(link);
        });
        rig.append(tile);
        return tile;
    });

    let current = -1;
    let touring = !calm.matches; // opens each tile in turn until the visitor takes over

    function open(index) {
        current = index;
        const slide = phone.matches ? 30 : 36;
        tiles.forEach((tile, i) => {
            const height = ((tiles.length - 1) / 2 - i) * (phone.matches ? 49 : 57) +
                (i < index ? 34 : i > index ? -14 : 0);
            tile.style.transform = `translateZ(${height}px)` + (i === index ? ` translate(${slide}px, ${-slide}px)` : "");
        });
        links.forEach((link, i) => link.classList.toggle("open", i === index));
        const title = document.createElement("strong");
        title.textContent = links[index].textContent;
        note.replaceChildren(title, links[index].dataset.note);
        page.style.setProperty("--open",
            getComputedStyle(links[index]).getPropertyValue("--tile-text"));
    }

    function takeOver(e) {
        const tile = e.target.closest(".tile");
        const index = tile ? Number(tile.dataset.index) : links.indexOf(e.target.closest("a"));
        if (index < 0) return;
        touring = false;
        if (index !== current) open(index);
    }
    stack.addEventListener("pointerover", e => { if (e.pointerType === "mouse") takeOver(e); });
    stack.addEventListener("focusin", takeOver);

    // ---------- Position, with a gentle sway ----------
    function place(time) {
        const width = stack.clientWidth;
        const height = stack.clientHeight;
        const sway = calm.matches ? 0 : Math.sin(time / 1700) * 3;
        const spot = phone.matches // phones: centred, as the list beside it is hidden
            ? `translate(-8px, 4px) scale(${Math.min(width / 415, height / 385, 1.1)})`
            : `translate(${-width * 0.185}px, -14px) scale(${Math.min(width / 520, height / 570) * 0.9})`;
        rig.style.transform = `${spot} rotateX(58deg) rotateZ(${45 + sway}deg)`;
    }

    let nextStop = performance.now() + 3600;
    let moving = false;
    function frame(time) {
        if (!page.awake) { // off screen
            moving = false;
            return;
        }
        place(time);
        if (touring && time > nextStop) {
            nextStop = time + 3000;
            open((current + 1) % tiles.length);
        }
        requestAnimationFrame(frame);
    }

    open(1);
    place(performance.now());
    window.addEventListener("resize", () => { if (!page.isConnected) return; open(current); place(performance.now()); });

    return () => { // the page is on screen again
        if (moving || calm.matches) return;
        moving = true;
        nextStop = performance.now() + 3600;
        requestAnimationFrame(frame);
    };
};

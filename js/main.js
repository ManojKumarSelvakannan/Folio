// Moving between pages without loading them: the frame (top bar and tabs) stays, and only the .page inside changes.
// The other pages are fetched once this one has loaded. On phones, the pages before and after this one also wait
// just off the screen, so a swipe slides them in under the finger.
// If a page isn't ready, or the site is opened from a folder, links load the page the ordinary way.
(function () {
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 620px)"); // same width as css/mobile.css
    const tabs = document.querySelector(".page-tabs");
    const topbar = document.querySelector(".topbar");
    const order = [...tabs.querySelectorAll("a")].map(tab => tab.dataset.page);
    const pages = new Map(); // name: { page, title }
    let current = document.querySelector(".page");
    let busy = false;

    const tabOf = name => tabs.querySelector(`[data-page="${name}"]`);
    const place = name => order.indexOf(name);

    // ---------- Highlight on the tabs ----------
    const slide = document.createElement("div");
    slide.className = "tab-slide";
    tabs.append(slide);
    tabs.classList.add("sliding");

    function select(name, animate) {
        const tab = tabOf(name);
        tabs.querySelector("[aria-current]")?.removeAttribute("aria-current");
        tab.setAttribute("aria-current", "page");
        slide.classList.toggle("moving", animate);
        slide.dataset.page = name;
        slide.style.left = tab.offsetLeft + "px";
        slide.style.top = tab.offsetTop + "px";
        slide.style.width = tab.offsetWidth + "px";
        slide.style.height = tab.offsetHeight + "px";
    }

    // ---------- Getting pages ready ----------
    function start(page) { // runs the page's own script once
        if (page.started) return;
        page.started = true;
        page.resume = pageStarts[page.dataset.page]?.(page);
    }

    function wake(page) {
        page.inert = false;
        page.awake = true;
        page.resume?.();
    }

    function sleep(page) {
        page.inert = true;
        page.awake = false;
    }

    function park(page) { // just off the screen, on the side it comes from
        const side = place(page.dataset.page) < place(current.dataset.page) ? -100 : 100;
        page.classList.add("parked");
        page.style.transform = `translateX(${side}%)`;
        sleep(page);
        if (!page.isConnected) tabs.after(page);
        start(page);
    }

    function arrange() { // phones: park the pages on both sides, and put the others away
        if (busy || swipe) return;
        pages.forEach(({ page }, name) => {
            if (page === current) return;
            if (phone.matches && Math.abs(place(name) - place(current.dataset.page)) === 1) park(page);
            else page.remove();
        });
    }

    const whenIdle = window.requestIdleCallback ? work => requestIdleCallback(work, { timeout: 600 }) : work => setTimeout(work, 120);

    const version = doc => doc.querySelector('script[src^="js/main.js"]').getAttribute("src");

    async function fetchPage(name) {
        const answer = await fetch(tabOf(name).getAttribute("href"));
        if (!answer.ok) return;
        const next = new DOMParser().parseFromString(await answer.text(), "text/html");
        if (version(next) !== version(document)) return; // the site was updated since this page loaded
        pages.set(name, { page: document.importNode(next.querySelector(".page"), true), title: next.title });
    }

    async function fetchPages() {
        const here = place(current.dataset.page);
        const nearest = order.filter(name => !pages.has(name)).sort((a, b) => Math.abs(place(a) - here) - Math.abs(place(b) - here));
        for (const name of nearest) {
            await fetchPage(name).catch(() => {});
            whenIdle(arrange);
        }
    }

    // ---------- Changing page ----------
    // Makes a ready page the current one and returns the old one, for the caller to put away
    function show(name, remember = true) {
        const old = current;
        const { page, title } = pages.get(name);
        page.classList.remove("parked");
        page.style.transform = "";
        if (!page.isConnected) tabs.after(page);
        sleep(old);
        current = page;
        const wasHidden = getComputedStyle(tabs).display === "none";
        document.body.classList.toggle("home", name === "home");
        root.classList.remove("arriving", "from-tile", "from-tab");
        document.title = title;
        if (remember) history.pushState(null, "", tabOf(name).getAttribute("href"));
        select(name, !wasHidden);
        start(page);
        wake(page);
        return old;
    }

    function putAway(page) {
        if (phone.matches && Math.abs(place(page.dataset.page) - place(current.dataset.page)) === 1) {
            park(page);
        } else {
            page.style.transform = "";
            page.remove();
        }
        whenIdle(arrange);
    }

    function toTop() {
        window.scrollTo({ top: 0, behavior: "instant" });
    }

    const fadeIn = part => part.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });

    function open(name, tile) {
        if (busy || name === current.dataset.page) return;
        if (!pages.has(name)) {
            load(name, tile);
            return;
        }
        if (tile && !calm.matches) {
            busy = true;
            const home = current;
            unfoldTile(tile, home, () => {
                show(name);
                toTop();
                return current;
            }).finally(() => {
                busy = false;
                putAway(home);
                const title = current.querySelector("h1"); // screen readers: start at the new page
                title.tabIndex = -1;
                title.focus({ preventScroll: true });
            });
            return;
        }
        change(name);
    }

    function change(name, remember) { // a quick fade
        const old = show(name, remember);
        putAway(old);
        if (remember !== false) toTop();
        if (calm.matches) return;
        fadeIn(current);
        if (old.dataset.page === "home") fadeIn(topbar);
    }

    // The ordinary way, with an animation that carries on after loading
    function load(name, tile) {
        const address = tabOf(name).href;
        const leave = from => {
            try { sessionStorage.setItem("arriving", from); } catch {}
            location.href = address;
        };
        if (calm.matches) {
            location.href = address;
            return;
        }
        busy = true;
        select(name, true);
        if (tile) {
            liftTile(tile, () => leave("tile"));
        } else {
            root.classList.remove("arriving", "from-tile", "from-tab");
            root.classList.add("leaving");
            setTimeout(leave, 220, "tab");
        }
    }

    window.openPage = link => open(link.dataset.page, current.querySelector(`.tile[data-page="${link.dataset.page}"]`));

    document.addEventListener("click", e => {
        const link = e.target.closest("a[data-page]");
        if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openPage(link);
    });

    window.addEventListener("popstate", () => { // Back and Forward
        const name = location.pathname.split("/").pop().replace(".html", "").replace("index", "") || "home";
        if (name === current.dataset.page) return;
        if (busy || swipe || !pages.has(name)) location.reload();
        else change(name, false);
    });

    // ---------- Phones: swipe ----------
    let swipe = null;

    const shift = (page, x) => { page.style.transform = `translateX(${x}px)`; };

    function swipeStart(e) {
        if (swipe?.sideways) return; // a second finger
        swipe = null;
        if (busy || !phone.matches || e.touches.length > 1 || window.visualViewport?.scale > 1.05) return;
        const { clientX: x, clientY: y } = e.touches[0];
        if (x < 24 || x > window.innerWidth - 24) return; // the phone's own back and forward swipes
        if (e.target.closest(".contact-stage, .page-tabs, dialog")) return; // dragging the 3D card spins it
        const main = current.querySelector("main");
        swipe = { x, y, from: x, dx: 0, sideways: false, trail: [], cards: null };
        if (e.target.closest(".cert-panel")) { // these cards swipe too: change page only past the first or last one
            swipe.cards = { atStart: main.scrollLeft < 4, atEnd: main.scrollLeft > main.scrollWidth - main.clientWidth - 4 };
        }
    }

    function swipeMove(e) {
        if (!swipe) return;
        const { clientX: x, clientY: y } = e.touches[0];
        if (!swipe.sideways) {
            const dx = x - swipe.x;
            const dy = y - swipe.y;
            if (Math.hypot(dx, dy) < 8) return;
            const cardsMove = swipe.cards && !(dx < 0 ? swipe.cards.atEnd : swipe.cards.atStart);
            if (e.touches.length > 1 || cardsMove || Math.abs(dx) < Math.abs(dy) * 1.2) { // scrolling, not swiping
                swipe = null;
                return;
            }
            swipe.sideways = true;
            swipe.from = x; // follow from here, without a jump
            swipe.width = window.innerWidth;
            current.awake = false; // hold the 3D animations still while the finger moves
        }
        if (e.cancelable) e.preventDefault(); // no scrolling up or down during a swipe
        swipe.dx = x - swipe.from;
        swipe.trail.push([e.timeStamp, x]);
        if (swipe.trail.length > 5) swipe.trail.shift();
        if (!calm.matches) follow();
    }

    function follow() {
        const { dx, width } = swipe;
        const name = order[place(current.dataset.page) + (dx < 0 ? 1 : -1)];
        const next = pages.get(name)?.page;
        if (swipe.next && swipe.next !== next) park(swipe.next); // changed direction
        if (next && !next.classList.contains("parked")) park(next);
        swipe.next = next;
        swipe.name = name;
        root.classList.toggle("to-home", name === "home");
        shift(current, next ? dx : dx * 0.2); // barely moves when there is nothing on that side
        if (next) shift(next, dx + (dx < 0 ? width : -width));
    }

    async function swipeEnd(e) {
        if (!swipe) return;
        const done = swipe;
        if (!done.sideways) {
            swipe = null;
            return;
        }
        const { dx, trail } = done;
        const [t0, x0] = trail[0];
        const [t1, x1] = trail[trail.length - 1];
        const speed = e.timeStamp - t1 < 80 && t1 > t0 ? (x1 - x0) / (t1 - t0) : 0; // pixels per millisecond
        const name = done.name ?? order[place(current.dataset.page) + (dx < 0 ? 1 : -1)];
        const goes = e.type === "touchend" && name &&
            (Math.abs(speed) > 0.3 ? Math.sign(speed) === Math.sign(dx) : Math.abs(dx) > window.innerWidth * 0.35);

        if (calm.matches || (goes && !done.next)) { // nothing followed the finger
            swipe = null;
            current.style.transform = "";
            wake(current);
            if (goes) open(name);
            return;
        }

        busy = true;
        const { next, width } = done;
        const side = dx < 0 ? -1 : 1;
        const left = goes ? width - Math.abs(dx) : Math.abs(dx);
        const time = Math.min(300, Math.max(140, left / Math.max(Math.abs(speed), 1.1))); // carries on at the finger's speed
        const move = (page, x) => page.animate([{ transform: page.style.transform }, { transform: `translateX(${x}px)` }],
            { duration: time, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "both" });
        const moves = [move(current, goes ? side * width : 0)];
        if (next) moves.push(move(next, goes ? 0 : -side * width));
        if (goes) select(name, true);
        await Promise.all(moves.map(m => m.finished)).catch(() => {});

        if (goes) {
            const old = show(name);
            putAway(old);
            toTop();
            if (old.dataset.page === "home") fadeIn(topbar);
        } else {
            current.style.transform = "";
            if (next) park(next);
            wake(current);
        }
        moves.forEach(m => m.cancel());
        root.classList.remove("to-home");
        swipe = null;
        busy = false;
    }

    document.addEventListener("touchstart", swipeStart, { passive: true });
    document.addEventListener("touchmove", swipeMove, { passive: false });
    document.addEventListener("touchend", swipeEnd);
    document.addEventListener("touchcancel", swipeEnd);

    // ---------- Start ----------
    pages.set(current.dataset.page, { page: current, title: document.title });
    select(current.dataset.page, false);
    start(current);
    wake(current);

    window.addEventListener("resize", () => { if (!busy) select(current.dataset.page, false); });
    phone.addEventListener("change", arrange);
    if (location.protocol !== "file:") { // a page opened from a folder may not fetch others
        if (document.readyState === "complete") fetchPages();
        else window.addEventListener("load", fetchPages);
    }

    // The browser's Back button can bring back a page that was left mid-animation
    window.addEventListener("pageshow", e => {
        if (!e.persisted) return;
        busy = false;
        swipe = null;
        resetTile();
        root.classList.remove("arriving", "from-tile", "from-tab", "leaving", "to-home");
        select(current.dataset.page, false);
        wake(current);
        try { sessionStorage.removeItem("arriving"); } catch {}
    });
})();

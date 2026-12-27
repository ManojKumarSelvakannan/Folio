// Moving between pages.
// From the home page: the tile lifts out and becomes the next page's heading (js/unfold.js).
// Phones: swiping sideways opens the page before or after this one.
// From a tab: the highlight slides to the new tab while the page below fades.
(function () {
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let tabs, main;
    let leaving = false;

    function leave(link, from, delay) {
        setTimeout(() => {
            try { sessionStorage.setItem("arriving", from); } catch {}
            location.href = link.href;
        }, delay);
    }

    // ---------- Home page tiles ----------
    function openPage(link) {
        if (leaving) return;
        const tile = document.querySelector(`.tile[data-page="${link.dataset.page}"]`);
        if (tile?.closest("[inert]")) return; // the home page is already fading out
        if (calm.matches || !tile) {
            location.href = link.href;
            return;
        }
        leaving = true;
        if (unfoldHere(tile, link)) return; // the page was ready: no page change needed
        const tab = tabs?.querySelector(`[data-page="${link.dataset.page}"]`);
        if (tab) select(tab, true); // phones: the bar's highlight moves along
        liftTile(tile, () => leave(link, "tile", 0));
    }
    window.openPage = openPage;

    // ---------- Tabs ----------
    const slide = document.createElement("div");
    slide.className = "tab-slide";

    function select(tab, animate) {
        tabs.querySelector("[aria-current]")?.removeAttribute("aria-current");
        tab.setAttribute("aria-current", "page");
        slide.classList.toggle("moving", animate);
        slide.dataset.page = tab.dataset.page;
        slide.style.left = tab.offsetLeft + "px";
        slide.style.top = tab.offsetTop + "px";
        slide.style.width = tab.offsetWidth + "px";
        slide.style.height = tab.offsetHeight + "px";
    }

    function showThisPage() {
        select(tabs.querySelector(`[data-page="${document.body.dataset.page}"]`), false);
    }

    // Also called by js/unfold.js when a page has opened in place
    function startPage() {
        const opened = Boolean(tabs);
        leaving = false;
        tabs = document.querySelector(".page-tabs");
        main = document.querySelector("main");
        if (!tabs) return;
        tabs.append(slide);
        tabs.classList.add("sliding");
        if (opened) { // phones: the highlight slides over from Home
            select(tabs.querySelector('[data-page="home"]'), false);
            slide.getBoundingClientRect();
            select(tabs.querySelector(`[data-page="${document.body.dataset.page}"]`), true);
        } else {
            showThisPage();
        }
    }
    window.startPage = startPage;
    startPage();
    window.addEventListener("resize", () => { if (tabs && !leaving) showThisPage(); });

    function openTab(tab, from = "tab") {
        if (leaving) return;
        if (calm.matches) {
            location.href = tab.href;
            return;
        }
        leaving = true;
        select(tab, true);
        root.classList.remove("arriving", "from-tile", "from-tab", "from-next", "from-previous");
        root.classList.add("leaving");
        leave(tab, from, from === "tab" ? 220 : 180);
    }

    // ---------- Phones: swipe ----------
    const phone = window.matchMedia("(max-width: 620px)"); // same width as css/mobile.css
    let swipe = null;

    // The page a swipe leads to: finger to the left opens the next one, to the right the one before
    function neighbour(dx) {
        const pages = [...tabs.querySelectorAll("a")];
        return pages[pages.findIndex(a => a.dataset.page === document.body.dataset.page) + (dx < 0 ? 1 : -1)];
    }

    function follow(dx) {
        main.style.transition = "none";
        main.style.transform = `translateX(${dx * (neighbour(dx) ? 0.45 : 0.12)}px)`; // barely moves at the first and last page
    }

    function settle() {
        main.style.transition = "transform 0.25s ease";
        main.style.transform = "";
    }

    function swipeStart(e) {
        swipe = null;
        if (leaving || !phone.matches || e.touches.length > 1 || window.visualViewport?.scale > 1.05) return;
        const { clientX: x, clientY: y } = e.touches[0];
        if (x < 24 || x > window.innerWidth - 24) return; // the phone's own back and forward swipes
        if (e.target.closest(".contact-stage, .page-tabs, dialog")) return; // dragging the 3D card spins it
        swipe = { x, y, dx: 0, time: e.timeStamp, sideways: false, cards: null };
        if (e.target.closest(".cert-panel")) { // these cards swipe too: change page only past the first or last one
            swipe.cards = { atStart: main.scrollLeft < 4, atEnd: main.scrollLeft > main.scrollWidth - main.clientWidth - 4 };
        }
    }

    function swipeMove(e) {
        if (!swipe) return;
        const dx = e.touches[0].clientX - swipe.x;
        const dy = e.touches[0].clientY - swipe.y;
        if (!swipe.sideways) {
            if (Math.hypot(dx, dy) < 10) return;
            const cardsMove = swipe.cards && !(dx < 0 ? swipe.cards.atEnd : swipe.cards.atStart);
            if (e.touches.length > 1 || cardsMove || Math.abs(dx) < Math.abs(dy) * 1.5) { // scrolling, not swiping
                swipe = null;
                return;
            }
            swipe.sideways = true;
        }
        swipe.dx = dx;
        if (!calm.matches) follow(dx);
    }

    function swipeEnd(e) {
        if (!swipe?.sideways) return;
        const { dx, time } = swipe;
        swipe = null;
        const far = Math.abs(dx) > window.innerWidth * 0.25;
        const flick = Math.abs(dx) > 40 && e.timeStamp - time < 300;
        const tab = e.type === "touchend" && (far || flick) && neighbour(dx);
        if (!tab) {
            settle();
            return;
        }
        if (!calm.matches) {
            main.style.transition = "transform 0.18s ease-in, opacity 0.18s ease-in";
            main.style.transform = `translateX(${dx < 0 ? -45 : 45}%)`;
        }
        openTab(tab, dx < 0 ? "next" : "previous");
    }

    document.addEventListener("touchstart", swipeStart, { passive: true });
    document.addEventListener("touchmove", swipeMove, { passive: true });
    document.addEventListener("touchend", swipeEnd);
    document.addEventListener("touchcancel", swipeEnd);

    // ---------- Clicks ----------
    document.addEventListener("click", e => {
        const link = e.target.closest("a[data-page]");
        if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (link.getAttribute("aria-current")) return;
        if (tabs?.contains(link)) {
            openTab(link);
            return;
        }
        openPage(link);
    });

    // Coming back with the browser's Back button can restore the page mid-animation
    window.addEventListener("pageshow", e => {
        if (!e.persisted) return;
        leaving = false;
        resetTile();
        root.classList.remove("arriving", "from-tile", "from-tab", "from-next", "from-previous", "leaving");
        main.style.transition = main.style.transform = "";
        if (tabs) showThisPage();
        try { sessionStorage.removeItem("arriving"); } catch {}
    });
})();

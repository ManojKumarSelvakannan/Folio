// Moving between pages.
// From a home page tile: the tile's colour fills the screen, then clears on the next page.
// From a tab: the highlight slides to the new tab while the page below fades.
(function () {
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tabs = document.querySelector(".page-tabs");
    let leaving = false;

    function leave(link, from, delay) {
        setTimeout(() => {
            try { sessionStorage.setItem("arriving", from); } catch {}
            location.href = link.href;
        }, delay);
    }

    // ---------- Home page tiles ----------
    function openPage(link, x, y) {
        if (leaving) return;
        if (calm.matches) {
            location.href = link.href;
            return;
        }
        leaving = true;
        const flood = document.createElement("div");
        flood.className = "flood";
        flood.dataset.page = link.dataset.page;
        flood.style.setProperty("--x", x + "px");
        flood.style.setProperty("--y", y + "px");
        document.body.append(flood);
        flood.getBoundingClientRect(); // start the transition from the small circle
        flood.classList.add("full");
        leave(link, "tile", 480);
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

    if (tabs) {
        tabs.append(slide);
        tabs.classList.add("sliding");
        showThisPage();
        window.addEventListener("resize", () => { if (!leaving) showThisPage(); });
    }

    function openTab(tab) {
        if (leaving) return;
        if (calm.matches) {
            location.href = tab.href;
            return;
        }
        leaving = true;
        select(tab, true);
        root.classList.remove("arriving", "from-tile", "from-tab");
        root.classList.add("leaving");
        leave(tab, "tab", 340);
    }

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
        const box = link.getBoundingClientRect();
        openPage(link, e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
    });

    // Coming back with the browser's Back button can restore the page mid-animation
    window.addEventListener("pageshow", e => {
        if (!e.persisted) return;
        leaving = false;
        document.querySelectorAll(".flood").forEach(f => f.remove());
        root.classList.remove("arriving", "from-tile", "from-tab", "leaving");
        if (tabs) showThisPage();
        try { sessionStorage.removeItem("arriving"); } catch {}
    });
})();

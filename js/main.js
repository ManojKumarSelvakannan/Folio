// Moving between pages.
// From the home page: the tile lifts out and becomes the next page's heading (js/unfold.js).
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
    function openPage(link) {
        if (leaving) return;
        const tile = document.querySelector(`.tile[data-page="${link.dataset.page}"]`);
        if (calm.matches || !tile) {
            location.href = link.href;
            return;
        }
        leaving = true;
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
        openPage(link);
    });

    // Coming back with the browser's Back button can restore the page mid-animation
    window.addEventListener("pageshow", e => {
        if (!e.persisted) return;
        leaving = false;
        resetTile();
        root.classList.remove("arriving", "from-tile", "from-tab", "leaving");
        if (tabs) showThisPage();
        try { sessionStorage.removeItem("arriving"); } catch {}
    });
})();

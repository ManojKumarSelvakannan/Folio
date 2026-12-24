// Page change: the clicked tile's colour fills the screen, then the next page fades in from it.
(function () {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let leaving = false;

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
        setTimeout(() => {
            try { sessionStorage.setItem("arriving", "1"); } catch {}
            location.href = link.href;
        }, 480);
    }
    window.openPage = openPage;

    document.addEventListener("click", e => {
        const link = e.target.closest("a[data-page]");
        if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (link.getAttribute("aria-current")) return;
        const box = link.getBoundingClientRect();
        openPage(link, e.clientX || box.left + box.width / 2, e.clientY || box.top + box.height / 2);
    });

    // Coming back with the browser's Back button can restore the page mid-transition
    window.addEventListener("pageshow", e => {
        if (!e.persisted) return;
        leaving = false;
        document.querySelectorAll(".flood").forEach(f => f.remove());
        document.documentElement.classList.remove("arriving");
        try { sessionStorage.removeItem("arriving"); } catch {}
    });
})();

document.addEventListener("DOMContentLoaded", function () {
    const navLinks = document.querySelectorAll(".nav-links a");
    const sections = [];

    navLinks.forEach(link => {
        const id = link.getAttribute("href").substring(1);
        const section = document.getElementById(id);
        if (section) sections.push({ id, link, section });
    });

    function setActive(id) {
        navLinks.forEach(l => {
            const isActive = l.getAttribute("href") === "#" + id;
            l.classList.toggle("active", isActive);
            if (isActive) l.setAttribute("aria-current", "true");
            else l.removeAttribute("aria-current");
        });
    }

    // The last section is too short to reach the middle of the screen
    function atPageEnd() {
        return window.scrollY > 0 &&
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    }

    function setActiveAtEnd() {
        // Prefer the section the visitor clicked, if it is on screen
        const clicked = sections.find(s => "#" + s.id === location.hash);
        const top = clicked ? clicked.section.getBoundingClientRect().top : -1;
        const onScreen = top >= 0 && top < window.innerHeight;
        setActive(onScreen ? clicked.id : sections[sections.length - 1].id);
    }

    // Already at the bottom, a click changes the hash without scrolling
    window.addEventListener("hashchange", () => {
        if (atPageEnd() && sections.length) setActiveAtEnd();
    });

    let wasAtEnd = false;
    window.addEventListener("scroll", () => {
        const atEnd = atPageEnd();
        if (atEnd && !wasAtEnd && sections.length) {
            setActiveAtEnd();
        } else if (!atEnd && wasAtEnd) {
            const line = window.innerHeight * 0.42;
            const current = sections.filter(s => s.section.getBoundingClientRect().top <= line).pop();
            if (current) setActive(current.id);
        }
        wasAtEnd = atEnd;
    }, { passive: true });

    // Phone menu
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.getElementById("site-nav");

    function setMenu(open) {
        nav.classList.toggle("open", open);
        toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
    nav.addEventListener("click", e => {
        if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && nav.classList.contains("open")) {
            setMenu(false);
            toggle.focus();
        }
    });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !atPageEnd()) setActive(entry.target.id);
            });
        }, { rootMargin: "-40% 0px -55% 0px" });

        sections.forEach(s => observer.observe(s.section));
    }
});

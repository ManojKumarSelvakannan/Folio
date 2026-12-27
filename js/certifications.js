pageStarts.certifications = function (page) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const phone = window.matchMedia("(max-width: 620px)"); // css/mobile.css: swiped cards, still badges
    const tabs = [...page.querySelectorAll(".cert-tab")];
    const panels = [...page.querySelectorAll(".cert-panel")];
    const main = page.querySelector("main");
    let current = null;

    // ---------- 3D badge ----------
    const medals = new Map(panels.map(panel => [panel, createMedal(panel)]));

    function createMedal(panel) {
        const scene = panel.querySelector(".medal-scene");
        const medal = panel.querySelector(".medal");
        const face = panel.querySelector(".medal-face");

        function addCopy(className, depth) {
            const img = face.cloneNode();
            img.className = className;
            img.alt = "";
            if (depth !== undefined) img.style.transform = `translateZ(${depth}px)`;
            medal.append(img);
        }

        for (let z = -13; z <= 13; z += 2) addCopy("medal-layer", z);
        addCopy("medal-back");
        const shine = document.createElement("div");
        shine.className = "medal-shine";
        medal.append(shine);

        const m = { angle: 0, speed: 0, turns: 0, tiltX: 0, hoverX: 0, hoverY: 0, dragging: false };
        let lastX = 0, startX = 0;

        scene.addEventListener("pointerdown", e => {
            if (e.button !== 0) return;
            m.dragging = true;
            m.speed = 0;
            lastX = startX = e.clientX;
            scene.setPointerCapture(e.pointerId);
            scene.classList.add("dragging");
        });
        scene.addEventListener("pointermove", e => {
            const box = scene.getBoundingClientRect();
            if (m.dragging) {
                const dx = e.clientX - lastX;
                lastX = e.clientX;
                m.angle += dx * 0.7;
                m.speed = dx * 0.7;
            } else if (e.pointerType === "mouse") {
                m.hoverX = (e.clientX - box.left) / box.width - 0.5;
                m.hoverY = (e.clientY - box.top) / box.height - 0.5;
            }
        });
        function release(e) {
            if (!m.dragging) return;
            m.dragging = false;
            scene.classList.remove("dragging");
            if (e.type === "pointerup" && Math.abs(e.clientX - startX) < 5) {
                m.turns = Math.round(m.angle / 360) + 1; // a click gives one full spin
            } else {
                m.turns = Math.round((m.angle + m.speed * 14) / 360); // a flick carries on
            }
            if (calm.matches) m.angle = m.turns * 360;
        }
        scene.addEventListener("pointerup", release);
        scene.addEventListener("pointercancel", release);
        scene.addEventListener("pointerleave", () => { m.hoverX = m.hoverY = 0; });

        m.step = function (time, dt) {
            if (!m.dragging) {
                const sway = calm.matches ? 0 : Math.sin(time / 1400) * 14;
                const goal = m.turns * 360 + (m.hoverX ? m.hoverX * 50 : sway);
                m.speed = (m.speed + (goal - m.angle) * 0.012 * dt) * Math.pow(0.87, dt);
                m.angle += m.speed * dt;
            }
            m.tiltX += (-m.hoverY * 28 - m.tiltX) * Math.min(1, 0.1 * dt);
            medal.style.setProperty("--ry", m.angle.toFixed(2) + "deg");
            medal.style.setProperty("--rx", m.tiltX.toFixed(2) + "deg");
            medal.style.setProperty("--shine", (50 + Math.sin(m.angle * Math.PI / 180) * 90).toFixed(1) + "%");
        };
        m.spinIn = function () {
            m.turns = 0;
            m.speed = 0;
            m.angle = calm.matches ? 0 : -360;
        };
        return m;
    }

    let previous = performance.now();
    let moving = false;
    function frame(time) {
        if (!page.awake) { // off screen
            moving = false;
            return;
        }
        const dt = Math.min((time - previous) / 16.7, 3); // same speed on any refresh rate
        previous = time;
        if (current && dt > 0 && !phone.matches) medals.get(current).step(time, dt);
        requestAnimationFrame(frame);
    }

    // ---------- Picking a credential ----------
    function show(id) {
        const panel = panels.find(p => p.id === id) || panels[0];
        if (panel === current) return;
        current = panel;
        panels.forEach(p => {
            p.hidden = p !== panel;
            p.classList.toggle("entering", p === panel);
        });
        tabs.forEach(t => {
            const on = t.hash === "#" + panel.id;
            t.classList.toggle("selected", on);
            if (on) t.setAttribute("aria-current", "true");
            else t.removeAttribute("aria-current");
        });
        medals.get(panel).spinIn();
        if (phone.matches) { // bring its card to the middle
            const card = panel.getBoundingClientRect();
            const row = main.getBoundingClientRect();
            main.scrollBy({ left: card.left + card.width / 2 - row.left - row.width / 2, behavior: "instant" });
        }
    }

    tabs.forEach(tab => tab.addEventListener("click", e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); // switch in place instead of jumping down the page
        history.replaceState(null, "", tab.hash);
        show(tab.hash.slice(1));
    }));
    window.addEventListener("hashchange", () => page.awake && show(location.hash.slice(1)));
    show(location.hash.slice(1));

    // Arriving on a link to one credential: start at the top, not at the panel
    if (location.hash && document.readyState !== "complete") {
        history.scrollRestoration = "manual";
        window.addEventListener("load", () => requestAnimationFrame(() =>
            window.scrollTo({ top: 0, behavior: "instant" })));
    }

    // ---------- Enlarged certificate ----------
    const dialog = page.querySelector(".cert-dialog");
    const large = dialog.querySelector("img");
    page.querySelectorAll(".cert-paper").forEach(link => link.addEventListener("click", e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        large.src = link.href;
        large.alt = link.querySelector("img").alt;
        dialog.showModal();
    }));
    dialog.querySelector(".cert-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });

    // ---------- Copy credential ID ----------
    page.querySelectorAll(".copy-id").forEach(button => button.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(button.dataset.id);
            button.textContent = "Copied";
        } catch {
            button.textContent = "Copy failed";
        }
        setTimeout(() => { button.textContent = "Copy"; }, 1800);
    }));

    return () => { // the page is on screen
        if (!phone.matches) medals.get(current).spinIn();
        if (moving) return;
        moving = true;
        previous = performance.now();
        requestAnimationFrame(frame);
    };
};

// Contact page: a 3D card that spins to a picture of whichever contact button is chosen.
pageStarts.contact = function (page) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stage = page.querySelector(".contact-stage");
    const choices = [...page.querySelectorAll(".contact-choice")];

    // ---------- Build the card ----------
    const spin = document.createElement("div");
    spin.className = "card-spin";
    for (let z = -12; z <= 12; z += 4) { // stacked layers give the card its thickness
        const layer = document.createElement("div");
        layer.className = "card-layer";
        layer.style.transform = `translateZ(${z}px)`;
        spin.append(layer);
    }
    const front = document.createElement("div");
    const back = document.createElement("div");
    front.className = "card-side";
    back.className = "card-side back";
    spin.append(front, back);
    page.querySelector(".contact-card").append(spin);

    function draw(side, index) {
        if (side.shows === index) return;
        side.shows = index;
        const { id, value } = choices[index].dataset;
        const [base, middle, top] = contactArt[id].map(art => `<svg viewBox="0 0 600 280">${art}</svg>`);
        side.innerHTML = `<div class="card-base">${base}</div><div class="card-middle">${middle}</div>` +
            `<div class="card-front">${top}</div><div class="card-caption"><span></span><strong></strong></div>`;
        side.querySelector("span").textContent = choices[index].querySelector(".contact-label").textContent;
        side.querySelector("strong").textContent = value;
    }

    // ---------- Choosing ----------
    let current = 0;
    let halfTurns = 0; // where the card should rest: even = front, odd = back
    let angle = 0;
    let speed = 0;
    let dragging = false;
    let lastX = 0;
    let touring = !calm.matches; // shows each picture in turn until the visitor takes over

    function mark() {
        stage.className = `contact-stage colour-${choices[current].dataset.id}` + (dragging ? " dragging" : "");
        choices.forEach((choice, i) => choice.classList.toggle("selected", i === current));
    }

    function choose(index) {
        if (index === current) return;
        current = index;
        halfTurns++;
        mark();
        if (calm.matches) place();
    }

    function takeOver(e) {
        const index = choices.indexOf(e.target.closest(".contact-choice"));
        if (index < 0) return;
        touring = false;
        choose(index);
    }
    const list = page.querySelector(".contact-list");
    list.addEventListener("pointerover", takeOver);
    list.addEventListener("focusin", takeOver);

    // ---------- Dragging ----------
    stage.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        touring = false;
        dragging = true;
        speed = 0;
        lastX = e.clientX;
        stage.setPointerCapture(e.pointerId);
        mark();
    });
    stage.addEventListener("pointermove", e => {
        if (!dragging) return;
        speed = (e.clientX - lastX) * 0.5;
        lastX = e.clientX;
        angle += speed;
        if (calm.matches) place();
    });
    function release() {
        if (!dragging) return;
        dragging = false;
        halfTurns = Math.round((angle + speed * 14) / 180); // rest on the nearest side
        mark();
        if (calm.matches) place();
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);

    // ---------- Movement ----------
    function place() {
        if (calm.matches && !dragging) {
            angle = halfTurns * 180;
            draw(front, current);
            draw(back, current);
        }
        spin.style.transform = `rotateX(8deg) rotateY(${angle}deg)`;

        // Update the side that faces away, so both sides always show the current choice
        const facing = Math.cos(angle * Math.PI / 180);
        if (Math.abs(facing) > 0.15) draw(facing > 0 ? back : front, current);
    }

    let previous = performance.now();
    let nextStop = previous + 4000;
    let moving = false;
    function frame(time) {
        if (!page.awake) { // off screen
            moving = false;
            return;
        }
        const dt = Math.min((time - previous) / 16.7, 3); // same speed on any refresh rate
        previous = time;
        if (touring && time > nextStop) {
            nextStop = time + 3800;
            choose((current + 1) % choices.length);
        }
        if (!dragging && dt > 0) {
            const rest = halfTurns * 180 + Math.sin(time / 1500) * 13 - 6;
            speed = (speed + (rest - angle) * 0.012 * dt) * Math.pow(0.86, dt);
            angle += speed * dt;
        }
        place();
        requestAnimationFrame(frame);
    }

    draw(front, 0);
    draw(back, 0);
    mark();
    place();

    return () => { // the page is on screen
        if (moving || calm.matches) return;
        moving = true;
        previous = performance.now();
        nextStop = previous + 4000;
        requestAnimationFrame(frame);
    };
};

// Phones: tap a job to open it, one at a time. css/mobile.css shows these buttons and folds the
// other jobs away; on wider screens the buttons are hidden and every job is always open.
pageStarts.experience = function (page) {
    const jobs = [...page.querySelectorAll(".timeline-item")];

    function open(job) {
        jobs.forEach(j => {
            j.classList.toggle("open", j === job);
            j.querySelector(".job-toggle").setAttribute("aria-expanded", j === job);
        });
    }

    jobs.forEach(job => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "job-toggle only-phone";
        button.setAttribute("aria-label", job.querySelector(".company-name").textContent + " details");
        button.setAttribute("aria-expanded", job.classList.contains("open"));
        button.addEventListener("click", () => {
            const top = button.getBoundingClientRect().top;
            open(job.classList.contains("open") ? null : job);
            // Keep the tapped job where it was when a job above it closes
            window.scrollBy({ top: button.getBoundingClientRect().top - top, behavior: "instant" });
        });
        job.append(button);
    });
};

// 05 ENGINEERING & WORKFLOW
// Mengisi garis tahap mengikuti scroll. Tanpa JS atau dengan reduced motion
// garisnya tampil penuh dan semua isi tetap terbaca.
(() => {
  const list = document.querySelector("#workflow-steps");
  if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const steps = [...list.querySelectorAll(".workflow-step")];
  list.classList.add("is-tracking");

  let pending = false;
  function update() {
    pending = false;
    const rect = list.getBoundingClientRect();
    const mark = window.innerHeight * 0.6;   // ujung garis berada di 60% tinggi layar
    const fill = Math.max(0, Math.min(1, (mark - rect.top) / Math.max(1, rect.height)));
    list.style.setProperty("--fill", fill.toFixed(4));
    steps.forEach((step) => {
      step.classList.toggle("is-reached", step.getBoundingClientRect().top <= mark);
    });
  }
  function requestUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }

  // Ikon hanya bergerak selama terlihat di layar.
  if ("IntersectionObserver" in window) {
    const player = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle("is-playing", entry.isIntersecting));
    }, { threshold: 0.25 });
    list.querySelectorAll(".workflow-art").forEach((art) => player.observe(art));
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  update();
})();

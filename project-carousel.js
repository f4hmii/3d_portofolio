// Selected Works: showcase satu project per layar.
// Tanpa kelas .is-pinned project tampil berurutan biasa (HP, layar pendek,
// reduced motion, atau tanpa JS). Dengan .is-pinned panggungnya menempel di
// viewport dan posisi scroll menentukan project yang tampil.
(() => {
  const showcase = document.querySelector("#works-showcase");
  const nav = document.querySelector("#works-nav");
  const count = document.querySelector("#works-count");
  if (!showcase || !nav || !count) return;

  const works = [...showcase.querySelectorAll(".work")];
  if (!works.length) return;
  showcase.style.setProperty("--works", String(works.length));

  const pinQuery = window.matchMedia(
    "(min-width: 901px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)",
  );
  let active = -1;

  const buttons = works.map((work, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "works-nav-item";
    button.setAttribute("aria-label", `Project ${index + 1}: ${work.querySelector("h3").textContent}`);
    button.addEventListener("click", () => goTo(index));
    nav.append(button);
    return button;
  });

  function travel() {
    return Math.max(1, showcase.offsetHeight - window.innerHeight);
  }

  function goTo(index) {
    const top = showcase.getBoundingClientRect().top + window.scrollY;
    // Tengah segmen, supaya pembulatan scroll tidak jatuh ke project sebelahnya.
    window.scrollTo({ top: top + ((index + 0.5) / works.length) * travel(), behavior: "smooth" });
  }

  function setActive(index) {
    if (index === active) return;
    active = index;
    works.forEach((work, i) => {
      work.classList.toggle("is-active", i === index);
      work.classList.toggle("is-past", i < index);
    });
    buttons.forEach((button, i) => {
      button.classList.toggle("is-active", i === index);
      if (i === index) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    count.textContent = `${String(index + 1).padStart(2, "0")} / ${String(works.length).padStart(2, "0")}`;
  }

  let pending = false;
  function update() {
    pending = false;
    if (!pinQuery.matches) return;
    const progress = -showcase.getBoundingClientRect().top / travel();
    setActive(Math.max(0, Math.min(works.length - 1, Math.floor(progress * works.length))));
  }
  function requestUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }

  function applyMode() {
    showcase.classList.toggle("is-pinned", pinQuery.matches);
    requestUpdate();
  }

  setActive(0);
  applyMode();
  pinQuery.addEventListener("change", applyMode);
  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
})();

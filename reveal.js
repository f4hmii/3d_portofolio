/**
 * Text enter/exit, one animation per page.
 *
 * Markup: a container with [data-reveal-group] and [data-reveal-anim="<variant>"],
 * plus one [data-reveal] per text block. This script only decides when a group is
 * in or out of view and hands each block its delay; the movement itself belongs to
 * the variant in reveal.css, so every page can behave differently.
 *
 * Pacing comes from the group: --stagger (ms between blocks) and --stagger-cap
 * (longest delay), both optional.
 *
 * The entrance waits for the loading screen to finish, otherwise it would play
 * hidden behind the loader and nobody would see it.
 *
 * Reduced motion: the script returns before adding html.reveal-on, so nothing is
 * ever hidden for those users (see reveal.css).
 */
(function () {
  "use strict";

  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var groups = document.querySelectorAll("[data-reveal-group]");
  if (!groups.length) return;

  function num(value, fallback) {
    var n = parseFloat(value);
    return isNaN(n) ? fallback : n;
  }

  function init() {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var items = entry.target.__revealItems;
        // a group whose top has passed above the viewport is leaving upward
        var leavingUp = entry.boundingClientRect.top < 0;
        items.forEach(function (el) {
          el.classList.remove("out-up", "out-down");
          if (entry.isIntersecting) {
            el.classList.add("is-in");
          } else {
            el.classList.remove("is-in");
            el.classList.add(leavingUp ? "out-up" : "out-down");
          }
        });
      });
    // threshold 0: a group enters as soon as any part of it is visible, and only
    // leaves once it is fully out — a percentage threshold would delay the
    // entrance badly on a group several screens tall (exit uses isIntersecting).
    }, { threshold: 0 });

    Array.prototype.forEach.call(groups, function (group) {
      var style = getComputedStyle(group);
      var stagger = num(style.getPropertyValue("--stagger"), 70);
      var cap = num(style.getPropertyValue("--stagger-cap"), 350);
      var variant = group.getAttribute("data-reveal-anim") || "rise";
      // "pair" style variants need to know which side each block comes from
      var alternate = group.hasAttribute("data-reveal-alt");
      // only the group's own blocks: a nested group keeps its own variant, and
      // without this filter the outer group would animate the inner one's items too
      var items = Array.prototype.filter.call(
        group.querySelectorAll("[data-reveal]"),
        function (el) { return el.closest("[data-reveal-group]") === group; }
      );
      group.__revealItems = items;
      Array.prototype.forEach.call(items, function (el, i) {
        el.style.setProperty("--d", Math.round(Math.min(i * stagger, cap)) + "ms");
        el.setAttribute("data-reveal-do", variant);
        if (alternate) el.setAttribute("data-reveal-side", i % 2 ? "right" : "left");
      });
      observer.observe(group);
    });

    document.documentElement.classList.add("reveal-on");
  }

  var loader = document.getElementById("site-loader");
  if (!loader) { init(); return; }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    observer.disconnect();
    clearTimeout(bail);
    init();
  }

  var observer = new MutationObserver(function () {
    if (loader.classList.contains("is-finished") || !document.contains(loader)) start();
  });
  observer.observe(loader, { attributes: true, attributeFilter: ["class"] });
  observer.observe(document.body, { childList: true });
  // the loader removes itself; if it ever fails to, the reveal still starts
  var bail = setTimeout(start, 6000);
})();

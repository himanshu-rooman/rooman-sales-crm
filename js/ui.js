/* Small shared helpers: selectors, reduced-motion check (with an explicit opt-in), live region. */
(function () {
  const U = (window.UI = {});
  U.$ = (s, r = document) => r.querySelector(s);
  U.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  U.reduced = () => mq.matches && document.documentElement.dataset.motion !== "on";
  try { if (sessionStorage.getItem("rooman-motion") === "on") document.documentElement.dataset.motion = "on"; } catch (e) {}

  /* If the system asks for reduced motion, say so and offer an explicit opt-in. */
  U.motionNote = function (host) {
    if (!mq.matches || !host) return;
    const n = document.createElement("div");
    n.className = "motion-note";
    n.innerHTML = '<span></span><button type="button" class="btn btn--line btn--xs" aria-pressed="false"></button>';
    const t = n.querySelector("span"), b = n.querySelector("button");
    const paint = () => {
      const on = document.documentElement.dataset.motion === "on";
      t.textContent = on ? "Animations are on for this page, overriding your system setting." : "Animations are off because your device asks for reduced motion. Steps change instantly.";
      b.textContent = on ? "Turn animations off" : "Play animations";
      b.setAttribute("aria-pressed", String(on));
    };
    b.addEventListener("click", () => {
      const on = document.documentElement.dataset.motion !== "on";
      if (on) document.documentElement.dataset.motion = "on"; else delete document.documentElement.dataset.motion;
      try { sessionStorage.setItem("rooman-motion", on ? "on" : "off"); } catch (e) {}
      paint();
      U.say(on ? "Animations on" : "Animations off");
    });
    paint();
    host.prepend(n);
  };

  U.icon = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>'
  };

  let live;
  U.say = (msg) => {
    if (!live) {
      live = document.createElement("div");
      live.className = "sr-only";
      live.setAttribute("aria-live", "polite");
      document.body.appendChild(live);
    }
    live.textContent = "";
    setTimeout(() => (live.textContent = msg), 30);
  };
})();

/* Shared UI helpers: tabs with sliding underline, press groups, crossfade, live region. */
(function () {
  const U = (window.UI = {});
  U.$ = (s, r = document) => r.querySelector(s);
  U.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  U.reduced = () => mq.matches && document.documentElement.dataset.motion !== "on";
  try { if (sessionStorage.getItem("rooman-motion") === "on") document.documentElement.dataset.motion = "on"; } catch (e) {}

  /* Restart the entrance animation on an element. */
  U.enter = (el) => { if (!el || U.reduced()) return; el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter"); };

  /* If the system asks for reduced motion, say so and offer an explicit opt-in. */
  U.motionNote = function (host) {
    if (!mq.matches) return;
    const n = document.createElement("div");
    n.className = "motion-note is-shown";
    n.setAttribute("data-motion-note", "");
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
      document.querySelectorAll("[data-motion-note]").forEach((x) => x.dispatchEvent(new Event("paint")));
      UI.say(on ? "Animations on" : "Animations off");
    });
    n.addEventListener("paint", paint);
    paint();
    host.prepend(n);
  };

  U.icon = {
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 3 7 3 7H3s3-1 3-7zM10 20a2 2 0 0 0 4 0"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>'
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

  /* Tabs: roving tabindex, arrow keys, sliding underline. */
  U.tabs = function (list, opts = {}) {
    const tabs = U.$$('[role="tab"]', list);
    const ind = U.$(".tab-indicator", list);
    let cur = -1;
    function place() {
      const t = tabs[cur];
      if (!t || !ind || !t.offsetWidth) return;
      ind.style.width = t.offsetWidth + "px";
      ind.style.transform = "translateX(" + t.offsetLeft + "px)";
    }
    function select(i, focus) {
      if (i === cur) return;
      const prev = cur;
      cur = i;
      tabs.forEach((t, k) => {
        t.setAttribute("aria-selected", k === i ? "true" : "false");
        t.tabIndex = k === i ? 0 : -1;
      });
      place();
      if (focus) tabs[i].focus();
      const first = prev === -1;
      if (opts.onSelect) opts.onSelect(i);
      if (!first && list.classList.contains("subtabs")) U.enter(document.getElementById(list.id + "-panel"));
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(i));
      t.addEventListener("keydown", (e) => {
        const n = tabs.length;
        let k = null;
        if (e.key === "ArrowRight") k = (cur + 1) % n;
        else if (e.key === "ArrowLeft") k = (cur - 1 + n) % n;
        else if (e.key === "Home") k = 0;
        else if (e.key === "End") k = n - 1;
        if (k !== null) { e.preventDefault(); select(k, true); }
      });
    });
    window.addEventListener("resize", place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    select(opts.initial || 0);
    return { select, place, get index() { return cur; } };
  };

  /* Exclusive press group of buttons using aria-pressed and data-v. */
  U.pressGroup = function (root, cb) {
    const btns = U.$$("button[data-v]", root);
    function set(v, silent) {
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
      if (!silent && cb) cb(v);
    }
    btns.forEach((b) => b.addEventListener("click", () => set(b.dataset.v)));
    return { set, get value() { const b = btns.find((x) => x.getAttribute("aria-pressed") === "true"); return b && b.dataset.v; } };
  };

  /* Crossfade text/html content inside el. */
  U.swap = function (el, html) {
    if (U.reduced()) { el.innerHTML = html; return; }
    el.classList.add("out");
    setTimeout(() => { el.innerHTML = html; el.classList.remove("out"); }, 140);
  };

  U.btnGroup = (name, items, active) =>
    `<div class="tools" role="group" aria-label="${name}">` +
    items.map(([v, l]) => `<button type="button" class="fchip" data-v="${v}" aria-pressed="${v === active}">${l}</button>`).join("") + "</div>";

  U.subtabs = (id, label, items) =>
    `<div class="subtabs" role="tablist" aria-label="${label}" id="${id}">` +
    items.map(([k, l], i) => `<button type="button" class="tab" role="tab" id="${id}-${k}" aria-controls="${id}-panel" aria-selected="${i === 0}">${l}</button>`).join("") +
    '<span class="tab-indicator" aria-hidden="true"></span></div>';
})();

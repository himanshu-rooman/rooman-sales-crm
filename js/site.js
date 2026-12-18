/* Site behaviour: CRM links, mobile menu, scroll-aware navigation, active section,
   reveals, progress bar and the hero heading. Observers only; the single scroll listener
   (progress bar) is rAF-throttled and passive. */
(function () {
  const $ = UI.$, $$ = UI.$$;
  const cfg = window.ROOMAN_CONFIG || {};
  const bar = $("#bar");
  const hasIO = "IntersectionObserver" in window;

  /* CRM links */
  const crm = (cfg.CRM_URL || "").trim();
  $$("[data-crm]").forEach((a) => { if (crm) a.href = crm; else a.hidden = true; });

  /* Mobile menu (disclosure) */
  const btn = $("#menu-btn"), menu = $("#mobile-menu");
  function closeMenu(focus) { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); if (focus) btn.focus(); }
  btn.addEventListener("click", () => { const open = menu.hidden; menu.hidden = !open; btn.setAttribute("aria-expanded", String(open)); });
  menu.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(true); });
  btn.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) closeMenu(true); });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(false); });
  window.matchMedia("(min-width:901px)").addEventListener("change", (e) => { if (e.matches) closeMenu(false); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".site-header")) closeMenu(false); });

  /* Explore Workflow */
  $$("[data-explore]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); closeMenu(false); window.focusDemo && window.focusDemo(e.detail === 0); history.replaceState(null, "", "#workflow"); }));

  /* Navigation: glass at the top, solid once the page moves (sentinel, no scroll handler) */
  if (hasIO) {
    const s = document.createElement("div");
    s.setAttribute("aria-hidden", "true");
    s.style.cssText = "position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none;visibility:hidden";
    document.body.prepend(s);
    new IntersectionObserver((e) => bar.classList.toggle("is-scrolled", !e[0].isIntersecting)).observe(s);
  }

  /* Ink state while the pill floats over an Ink panel: a 1px observation line at the pill's centre */
  const darkEls = $$("[data-nav-dark]");
  let darkIO, hits = new Set(), t;
  function watchDark() {
    if (!hasIO || !darkEls.length) return;
    if (darkIO) darkIO.disconnect();
    hits = new Set();
    const mid = Math.round(16 + bar.offsetHeight / 2), vh = window.innerHeight;
    darkIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? hits.add(en.target) : hits.delete(en.target)));
      bar.classList.toggle("is-dark", hits.size > 0);
    }, { rootMargin: `-${mid}px 0px -${Math.max(0, vh - mid - 1)}px 0px` });
    darkEls.forEach((el) => darkIO.observe(el));
  }
  watchDark();
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(watchDark, 150); });

  /* Active section */
  const map = { workflow: "#workflow", features: "#features", who: "#who", faq: "#faq", closing: null };
  const links = $$('.nav a[href^="#"], .mobile-menu a[href^="#"]:not(.btn)');
  const secs = Object.keys(map).map((id) => document.getElementById(id)).filter(Boolean);
  let current = null, lock = 0;
  const paint = () => links.forEach((a) => (current && map[current] === a.getAttribute("href") ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  if (hasIO) {
    const vis = new Map();
    const recompute = () => {
      if (performance.now() < lock) return;
      const id = secs.map((s) => s.id).find((i) => vis.get(i));
      if (id !== current) { current = id || null; paint(); }
    };
    const io = new IntersectionObserver((en) => { en.forEach((x) => vis.set(x.target.id, x.isIntersecting)); recompute(); }, { rootMargin: "-35% 0px -55% 0px" });
    secs.forEach((s) => io.observe(s));
    links.forEach((a) => a.addEventListener("click", () => {
      const id = Object.keys(map).find((k) => map[k] === a.getAttribute("href"));
      if (!id) return;
      lock = performance.now() + 900; current = id; paint(); setTimeout(recompute, 950);
    }));
  }

  /* Progress bar */
  const prog = $("#progress");
  let tick = false;
  function update() {
    tick = false;
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    prog.style.transform = "scaleX(" + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ")";
  }
  window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  update();

  /* Hero heading: words rise into place (text unchanged, only wrapped) */
  const h1 = $("#hero-h");
  if (h1 && !UI.reduced()) {
    let w = 0;
    const frag = document.createDocumentFragment();
    const wrap = (node) => { const r = document.createElement("span"); r.className = "rise"; const i = document.createElement("span"); i.style.setProperty("--w", w++); i.appendChild(node); r.appendChild(i); return r; };
    Array.from(h1.childNodes).forEach((n) => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(" ")); else frag.appendChild(wrap(document.createTextNode(p))); });
      else frag.appendChild(wrap(n));
    });
    h1.textContent = ""; h1.appendChild(frag); h1.classList.add("is-split");
  }

  /* FAQ: open card turns green (class, so it works without :has) */
  $$(".faq__list details").forEach((d) => d.addEventListener("toggle", () => d.closest("li").classList.toggle("is-open", d.open)));

  /* Reveals: visible without JS; staggered among siblings */
  const items = $$(".reveal");
  items.forEach((el) => {
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal"));
    el.style.setProperty("--d", (sibs.length > 1 ? sibs.indexOf(el) * 90 : 0) + "ms");
  });
  if (!hasIO) { items.forEach((el) => el.classList.add("is-in")); return; }
  const rio = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("is-in"); rio.unobserve(x.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  document.documentElement.classList.add("rv");
  items.forEach((el) => rio.observe(el));
})();

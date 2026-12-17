/* Scroll-aware navigation, active section, hero word-rise, count-up and reveal stagger.
   Uses IntersectionObserver throughout; no scroll handlers here (the progress bar in motion.js keeps its single rAF one). */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => (window.UI ? UI.reduced() : window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const bar = $(".site-header .bar");
  const hasIO = "IntersectionObserver" in window;

  /* 1. Navigation state: glass at the top, solid once the page moves (sentinel, no scroll listener) */
  if (bar && hasIO) {
    const sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none;visibility:hidden";
    document.body.prepend(sentinel);
    new IntersectionObserver((e) => bar.classList.toggle("is-scrolled", !e[0].isIntersecting)).observe(sentinel);
  }

  /* 2. Ink state: while the pill floats over an Ink panel it switches to ink, cream text and the reverse logo.
        A 1px observation line at the pill's vertical centre decides it. */
  const darkEls = $$("[data-nav-dark]");
  let darkIO, hits = new Set(), resizeT;
  function watchDark() {
    if (!bar || !hasIO || !darkEls.length) return;
    if (darkIO) darkIO.disconnect();
    hits = new Set();
    const mid = Math.round(16 + bar.offsetHeight / 2); // the pill's stuck position: top 16px
    const vh = window.innerHeight;
    darkIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? hits.add(en.target) : hits.delete(en.target)));
      bar.classList.toggle("is-dark", hits.size > 0);
    }, { rootMargin: `-${mid}px 0px -${Math.max(0, vh - mid - 1)}px 0px` });
    darkEls.forEach((el) => darkIO.observe(el));
  }
  watchDark();
  window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(watchDark, 150); });

  /* 3. Active section in the navigation */
  const links = $$('.nav a[href^="#"], .mobile-menu a[href^="#"]:not(.btn)');
  // sections with no nav item (null) still take part, so a neighbouring link never lights up early
  const map = { workflow: null, "product-tour": "#product-tour", features: "#features", how: null, results: null, who: "#who", faq: "#faq", closing: null };
  const sections = Object.keys(map).map((id) => document.getElementById(id)).filter(Boolean);
  let current = null, lockUntil = 0;
  const cockpitOpen = () => {
    const t = $("#tab-4"), a = $("#acc-4");
    return (t && t.getAttribute("aria-selected") === "true" && t.offsetParent !== null) || (a && a.getAttribute("aria-expanded") === "true" && a.offsetParent !== null);
  };
  function paint() {
    let href = current && map[current];
    if (current === "product-tour" && cockpitOpen()) href = "#sales-cockpit";
    links.forEach((a) => {
      const on = href && a.getAttribute("href") === href;
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  if (hasIO && sections.length) {
    const vis = new Map();
    const recompute = () => {
      if (performance.now() < lockUntil) return;
      const id = sections.map((s) => s.id).find((i) => vis.get(i));
      if (id !== current) { current = id || null; paint(); }
    };
    const secIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => vis.set(en.target.id, en.isIntersecting));
      recompute();
    }, { rootMargin: "-35% 0px -55% 0px" });
    sections.forEach((s) => secIO.observe(s));
    // clicking a link: show it active straight away, then hand back to the observer
    links.forEach((a) => a.addEventListener("click", () => {
      const h = a.getAttribute("href");
      const id = Object.keys(map).find((k) => map[k] && map[k] === h) || (h === "#sales-cockpit" ? "product-tour" : null);
      if (!id) return;
      lockUntil = performance.now() + 900;
      current = id; paint();
      setTimeout(recompute, 950);
    }));
    ["#tab-4", "#acc-4"].forEach((sel) => { const el = $(sel); if (el) new MutationObserver(paint).observe(el, { attributes: true, attributeFilter: ["aria-selected", "aria-expanded"] }); });
    window.addEventListener("resize", paint);
  }

  /* 4. Hero heading: words rise into place (text is unchanged, only wrapped) */
  const h1 = $("#hero-h");
  if (h1 && !reduced()) {
    let w = 0;
    const frag = document.createDocumentFragment();
    const wrap = (node) => { const r = document.createElement("span"); r.className = "rise"; const i = document.createElement("span"); i.style.setProperty("--w", w++); i.appendChild(node); r.appendChild(i); return r; };
    Array.from(h1.childNodes).forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(" "));
          else frag.appendChild(wrap(document.createTextNode(part)));
        });
      } else frag.appendChild(wrap(n));
    });
    h1.textContent = "";
    h1.appendChild(frag);
    h1.classList.add("is-split");
  }

  /* 5. Split marked headings into words for the blur-in reveal */
  $$("[data-words]").forEach((el) => {
    if (reduced()) return;
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((t, i) => {
      const s = document.createElement("span");
      s.className = "w"; s.style.setProperty("--w", i); s.textContent = t;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  });

  /* 6. Stagger siblings that reveal together */
  $$(".reveal").forEach((el) => {
    if (el.style.getPropertyValue("--d")) return;
    const sibs = Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal"));
    el.style.setProperty("--d", (sibs.length > 1 ? sibs.indexOf(el) * 90 : 0) + "ms");
  });

  /* 7. Count-up (final figure is already in the HTML, so no-JS and reduced motion read correctly) */
  const counters = $$("[data-count]");
  function run(el) {
    const end = parseFloat(el.dataset.count), suf = el.dataset.suffix || "";
    const t0 = performance.now(), dur = 1200;
    (function tick(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  if (hasIO && !reduced()) {
    const cio = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { cio.unobserve(en.target); run(en.target); } }), { threshold: 0.6 });
    counters.forEach((c) => {
      const suf = c.dataset.suffix || "";
      c.textContent = "0" + suf;
      cio.observe(c);
    });
  }
})();

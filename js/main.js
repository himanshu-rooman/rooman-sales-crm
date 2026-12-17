/* Navigation, mobile menu and CTA behaviour, driven by js/config.js. */
(function () {
  const cfg = window.ROOMAN_CONFIG || {};
  const booking = (cfg.BOOKING_URL || "").trim();
  const crm = (cfg.CRM_URL || "").trim();

  // Open CRM (the hero copy keeps one ghost button: Open CRM now, Try the CRM Tour once booking is live)
  UI.$$("[data-crm]").forEach((a) => { if (crm) a.href = crm; else a.hidden = true; });
  if (booking) UI.$$("[data-hero-crm]").forEach((a) => { a.hidden = true; });

  // Primary / secondary CTAs
  function tourClick(e) {
    e.preventDefault();
    closeMenu();
    window.focusDemo();
  }
  UI.$$('[data-cta="primary"]').forEach((a) => {
    if (booking) { a.textContent = "Book a Demo"; a.href = booking; a.target = "_blank"; a.rel = "noopener"; a.insertAdjacentHTML("beforeend", '<span class="sr-only"> (opens in a new tab)</span>'); }
    else { a.textContent = "Try the CRM Tour"; a.addEventListener("click", tourClick); }
  });
  UI.$$('[data-cta="secondary"]').forEach((a) => {
    a.hidden = !booking;
    if (booking) a.addEventListener("click", tourClick);
  });

  // Reduced-motion notices for the tour and cockpit (the hero adds its own)
  UI.motionNote(UI.$("#product-tour .section__head"));

  // Footer
  const fn = UI.$("#footer-nav");
  (cfg.EXTRA_FOOTER_LINKS || []).forEach((l) => {
    if (!l || !l.href || !l.label) return;
    const a = document.createElement("a");
    a.href = l.href; a.textContent = l.label; fn.appendChild(a);
  });

  // Mobile menu (disclosure pattern)
  const btn = UI.$("#menu-btn"), menu = UI.$("#mobile-menu");
  function closeMenu(focus) {
    menu.hidden = true; btn.setAttribute("aria-expanded", "false");
    if (focus) btn.focus();
  }
  btn.addEventListener("click", () => {
    const open = menu.hidden;
    menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  });
  menu.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(true); });
  btn.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) closeMenu(true); });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(false); });
  window.matchMedia("(min-width:1201px)").addEventListener("change", (e) => { if (e.matches) closeMenu(false); });

  // Sales Cockpit: reveal the fourth panel (tab or accordion), scroll to it, move focus.
  function showCockpit() {
    window.openTour(3);
    const mobile = window.matchMedia("(max-width:860px)").matches;
    const target = mobile ? UI.$("#acc-4") : UI.$("#panel-4 .panel-title");
    UI.$("#sales-cockpit").scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  }
  UI.$$("[data-open-tour]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); closeMenu(false); showCockpit(); history.replaceState(null, "", "#sales-cockpit"); }));
  if (location.hash === "#sales-cockpit") setTimeout(showCockpit, 50);

  if (!booking) console.info("Rooman Sales CRM: BOOKING_URL is empty, so the primary CTA is 'Try the CRM Tour'.");
})();

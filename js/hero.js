/* Hero: buying signal -> lead -> call logged -> follow-up on calendar -> funnel position.
   Everything shown is derived from three values (step, day, outcome), so Back, Replay and
   rapid clicks can never duplicate a call or a follow-up. All state is local to this page.
   A short automatic walkthrough plays once; any interaction takes over. */
(function () {
  const mount = UI.$("#hero-demo-mount");
  const STEPS = [
    ["Signal", "<strong>Buying signal.</strong> A sample enquiry has submitted a form. Select Open lead."],
    ["Lead", "<strong>Lead detail.</strong> See the enquiry and its recent activity, then log a call."],
    ["Call", "<strong>Call logged.</strong> The lead is now Contacted. Choose a day, then select Add follow-up."],
    ["Follow-up", "<strong>Follow-up added.</strong> The task is on the calendar and in that day’s agenda."],
    ["Cockpit", "<strong>Sales Cockpit.</strong> Your manager sees the contacted enquiry in the funnel."]
  ];
  const OUTCOMES = ["Interested", "Call back later", "No answer"];
  const DAYNAME = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday" };
  const FUNNEL = [["Enquiry", 100], ["Contacted", 71], ["Interested or demo", 34], ["Enrolled", 15]];

  mount.innerHTML = `
  <div class="demo" id="hero-demo" data-step="1" role="group" aria-label="Interactive demo: from buying signal to scheduled follow-up">
    <div class="demo__bar">
      <span class="badge">Illustrative demo</span>
      <span class="enq-chip" id="enq-chip"><i aria-hidden="true"></i>Sample enquiry · Course enquiry</span>
    </div>
    <ol class="steps" id="steps">${STEPS.map((s, i) =>
      `<li><button type="button" data-i="${i + 1}"><span class="bar"></span><span class="lbl">${i + 1}. ${s[0]}</span></button></li>`).join("")}</ol>
    <div class="demo__stage">
      <div class="demo__left">
        <article class="card lead" id="h-lead" aria-label="Sample enquiry">
          <div class="lead__head">
            <div style="display:flex;gap:12px;align-items:flex-start;min-width:0">
              <span class="sig-ico" aria-hidden="true">${UI.icon.bolt}</span>
              <div>
                <span class="pills"><span class="pill pill--y" id="h-kind">Buying signal</span> <span class="pill pill--s" id="h-status">New</span></span>
                <p class="lead__title" style="margin-top:6px">Form submitted</p>
                <p class="lead__sub">Sample enquiry · Course enquiry form</p>
              </div>
            </div>
          </div>
          <div class="lead__actions" id="h-open-wrap"><button type="button" class="btn btn--primary btn--sm" id="h-open">Open lead</button></div>
          <div class="expand" id="h-expand"><div>
            <dl class="dl">
              <dt>Source</dt><dd>Website form</dd>
              <dt>Priority</dt><dd><span class="pill pill--o">Hot</span></dd>
              <dt>Owner</dt><dd>Sales rep</dd>
            </dl>
            <div class="act"><h5>Recent activity</h5><ul id="h-activity"></ul></div>
            <div class="task-slot" id="h-task-slot" aria-label="Follow-up task"><span class="ph">Follow-up task appears after the call</span></div>
            <div class="lead__actions" id="h-log-wrap"><button type="button" class="btn btn--primary btn--sm" id="h-log">Log a call</button></div>
          </div></div>
        </article>
        <div class="others" id="h-others">
          <h4>Other recent signals</h4>
          <ul>
            <li><span>Email opened</span><span class="pill">Sample enquiry B</span></li>
            <li><span>Link clicked</span><span class="pill">Sample enquiry C</span></li>
          </ul>
        </div>
      </div>
      <div class="demo__right">
        <section class="slot" id="h-outcome" aria-label="Call outcome">
          <span class="slot__ph">Call outcome appears here after you log a call.</span>
          <div class="slot__body">
            <h4>Call outcome</h4>
            <div class="opt" role="radiogroup" aria-label="Call outcome">${OUTCOMES.map((o, i) =>
              `<label><input type="radio" name="h-out" value="${o}" ${i === 0 ? "checked" : ""}><span>${o}</span></label>`).join("")}</div>
            <p class="meta" id="h-out-meta"></p>
          </div>
        </section>
        <section class="slot" id="h-calslot" aria-label="Shared calendar">
          <span class="slot__ph">The shared calendar opens after the call is logged.</span>
          <div class="slot__body">
            <h4>Shared calendar</h4>
            <div id="h-cal"></div>
            <div class="agenda agenda--hero" id="h-agenda"></div>
            <div class="confirm" id="h-confirm" role="status"></div>
            <div class="lead__actions">
              <button type="button" class="btn btn--primary btn--sm" id="h-add">Add follow-up</button>
              <button type="button" class="btn btn--primary btn--sm" id="h-cockpit">View in Sales Cockpit</button>
            </div>
          </div>
        </section>
      </div>
      <section class="slot hcock" id="h-mgr" aria-label="Sales Cockpit" style="grid-column:1/-1">
        <span class="slot__ph">Sales Cockpit shows where this contacted enquiry sits in the funnel.</span>
        <div class="slot__body">
          <h4>Sales Cockpit · Illustrative funnel</h4>
          <div class="hf" id="h-funnel">${FUNNEL.map((f, i) =>
            `<div class="hf-row" data-i="${i}" style="--i:${i}"><span>${f[0]}</span><span class="hf-track"><span class="hf-fill" data-w="${f[1]}"></span></span>${i === 1 ? '<span class="hf-here"><span class="pill pill--g">Sample enquiry is here: Contacted</span></span>' : ""}</div>`).join("")}</div>
          <p class="meta" id="h-mgr-text" style="margin-top:10px"></p>
        </div>
      </section>
    </div>
    <div class="demo__ctrl">
      <p class="demo__cap" id="h-cap" aria-live="polite"></p>
      <div class="btns">
        <button type="button" class="btn btn--line btn--sm" id="h-back">Back</button>
        <button type="button" class="btn btn--primary btn--sm" id="h-next">Next</button>
        <button type="button" class="btn btn--line btn--sm" id="h-replay">Replay</button>
      </div>
    </div>
  </div>`;

  const $ = (s) => UI.$(s, mount);
  const demo = $("#hero-demo");
  const chip = document.createElement("span");
  chip.className = "chip";
  chip.innerHTML = UI.icon.check + "Follow-up call";
  chip.hidden = true;
  $("#h-task-slot").prepend(chip);

  let step = 1, day = "Thu", outcome = OUTCOMES[0], anim = null, ghost = null;
  const cal = UI.calendar($("#h-cal"), {
    selected: day, label: "Choose a day for the follow-up",
    renderCell: () => "",
    onSelect: (d) => { day = d.key; render(true); }
  });

  function inView(el) {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth;
  }

  function stopFlight() {
    if (anim) { anim.cancel(); anim = null; }
    if (ghost) { ghost.remove(); ghost = null; }
    chip.style.visibility = "";
  }

  // The chip flies as a uniformly scaled copy (lift, arc, land), so its text is never stretched.
  function moveChip(target, animate) {
    stopFlight();
    const a = chip.getBoundingClientRect();
    target.appendChild(chip);
    const b = chip.getBoundingClientRect();
    if (!animate || UI.reduced() || !a.width || !b.width || !inView(target)) return false;
    ghost = chip.cloneNode(true);
    ghost.removeAttribute("hidden");
    Object.assign(ghost.style, { position: "fixed", left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px", margin: "0", zIndex: "60", pointerEvents: "none", transformOrigin: "0 0", whiteSpace: "nowrap", animation: "none" });
    ghost.setAttribute("aria-hidden", "true");
    document.body.appendChild(ghost);
    chip.style.visibility = "hidden";
    const k = Math.max(0.6, Math.min(1, b.width / a.width));
    const dx = b.left + (b.width - a.width * k) / 2 - a.left, dy = b.top + (b.height - a.height * k) / 2 - a.top;
    const sh0 = "0 0 0 rgba(26,28,30,0)", sh1 = "0 14px 28px rgba(26,28,30,.32)";
    anim = ghost.animate([
      { transform: "translate(0,0) scale(1)", boxShadow: sh0 },
      { transform: `translate(${dx * 0.1}px,${dy * 0.1 - 26}px) scale(1.18)`, boxShadow: sh1, offset: 0.2 },
      { transform: `translate(${dx * 0.7}px,${dy * 0.7 - 14}px) scale(${(1.1 + k) / 2})`, boxShadow: sh1, offset: 0.72 },
      { transform: `translate(${dx}px,${dy}px) scale(${k})`, boxShadow: sh0 }
    ], { duration: 700, easing: "cubic-bezier(.35,.1,.2,1)", fill: "forwards" });
    const dayBtn = target.closest(".cal__day");
    anim.onfinish = () => {
      if (ghost) { ghost.remove(); ghost = null; }
      chip.style.visibility = ""; anim = null;
      if (dayBtn) {
        dayBtn.classList.remove("land"); void dayBtn.offsetWidth; dayBtn.classList.add("land");
        dayBtn.addEventListener("animationend", () => dayBtn.classList.remove("land"), { once: true });
      }
    };
    return true;
  }

  function setOn(el, on, pop) {
    const was = el.classList.contains("is-on");
    el.classList.toggle("is-on", on);
    if (on) el.removeAttribute("inert"); else el.setAttribute("inert", "");
    if (on && !was && pop && !UI.reduced()) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  }

  /* Draws everything from state. `animate` is true when the change comes from the visitor or the walkthrough. */
  function render(animate) {
    const scheduled = step >= 4, contacted = step >= 3;
    demo.dataset.step = step;
    $("#h-expand").classList.toggle("is-open", step >= 2);
    $("#h-open-wrap").style.display = step === 1 ? "" : "none";
    $("#h-log-wrap").style.display = step === 2 ? "" : "none";
    $("#h-kind").textContent = step >= 2 ? "Lead" : "Buying signal";
    const st = $("#h-status");
    const label = contacted ? "Contacted" : "New";
    const changed = st.textContent !== label;
    st.textContent = label;
    st.className = "pill " + (contacted ? "pill--g" : "pill--s");
    if (changed && animate && !UI.reduced()) { void st.offsetWidth; st.classList.add("bump"); }
    $("#h-activity").innerHTML =
      (contacted ? `<li><span>Outbound call logged · ${outcome}</span><span>Just now</span></li>` : "") +
      "<li><span>Form submitted · Course enquiry form</span><span>Today</span></li><li><span>Link clicked · Course brochure</span><span>Today</span></li>";

    setOn($("#h-outcome"), contacted, animate);
    setOn($("#h-calslot"), contacted, animate);
    setOn($("#h-mgr"), step === 5, animate);
    $("#h-out-meta").textContent = "Outbound call · 4 min · Completed · Outcome: " + outcome;
    $("#h-add").style.display = step === 3 ? "" : "none";
    $("#h-cockpit").style.display = step === 4 ? "" : "none";

    // task chip: in the lead panel until added, then in the chosen calendar day
    const home = $("#h-task-slot");
    const target = scheduled ? cal.cell(day) : home;
    const was = chip.hidden;
    chip.hidden = !contacted;
    if (contacted && chip.parentNode !== target) moveChip(target, animate && !was);
    else if (contacted && was && animate && !UI.reduced()) chip.animate([{ opacity: 0, transform: "translateY(8px) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "ease-out" });
    if (!contacted) { stopFlight(); if (chip.parentNode !== home) home.prepend(chip); }
    home.querySelector(".ph").textContent = scheduled ? "Scheduled for " + DAYNAME[day] : "Follow-up task appears after the call";

    cal.select(day, true);
    UI.$$(".cal__day", mount).forEach((b) => {
      const d = UI.DAYS.find((x) => x.key === b.dataset.day);
      b.setAttribute("aria-label", d.name + (scheduled && d.key === day ? ", follow-up call scheduled" : ""));
    });

    // agenda for the selected day, updated in place
    $("#h-agenda").innerHTML = `<h5>${DAYNAME[day]} agenda</h5>` + (scheduled
      ? `<ul><li class="${animate ? "flash" : ""}"><span class="ti"><b>Follow-up call</b><span>Sample enquiry · Owner: Sales rep</span></span><span class="pill pill--g">Scheduled</span></li></ul>`
      : `<p class="agenda__empty" style="margin-top:8px">Nothing scheduled for ${DAYNAME[day]} yet.</p>`);

    const conf = $("#h-confirm");
    conf.className = "confirm" + (scheduled ? "" : " is-off");
    conf.innerHTML = scheduled
      ? UI.icon.check + `<span>Follow-up call added to ${DAYNAME[day]} for Sample enquiry.</span>`
      : `<span>${contacted ? "Selected day: " + DAYNAME[day] + ". Select Add follow-up to schedule the call." : "Choose a day after the call is logged."}</span>`;

    $("#h-mgr-text").textContent = `Sample enquiry · Contacted · Owner: Sales rep · Next step: Follow-up call, ${DAYNAME[day]}. Bars are illustrative.`;
    UI.$$(".hf-fill", mount).forEach((f) => { f.style.width = step === 5 ? f.dataset.w + "%" : "0"; });

    UI.$$("#steps button", mount).forEach((b) => {
      const i = +b.dataset.i;
      b.className = (i <= step ? "on " : "") + (i === step ? "cur" : "");
      if (i === step) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.setAttribute("aria-label", `Step ${i} of 5: ${STEPS[i - 1][0]}`);
    });
    $("#h-cap").innerHTML = `<span class="sr-only">Step ${step} of 5. </span>` + STEPS[step - 1][1];
    $("#h-back").disabled = step === 1;
    $("#h-next").disabled = step === 5;
  }

  function focusAction() {
    const map = { 1: "#h-open", 2: "#h-log", 3: "#h-add", 4: "#h-cockpit", 5: "#h-replay" };
    const el = $(map[step]);
    if (el && el.offsetParent) el.focus({ preventScroll: true });
  }

  let lastInput = 0;
  ["wheel", "touchstart", "touchmove", "keydown", "mousedown"].forEach((e) => window.addEventListener(e, () => { lastInput = Date.now(); }, { passive: true }));
  const recentInput = () => Date.now() - lastInput < 1500;
  let token = 0, pendingTo = 0;

  function go(n, refocus, auto) {
    n = Math.max(1, Math.min(5, n));
    if (n === step || n === pendingTo) return;
    const wasFocused = mount.contains(document.activeElement) ? document.activeElement : null;
    const apply = () => {
      step = n;
      render(true);
      const gone = wasFocused && (!wasFocused.offsetParent || wasFocused.disabled);
      if (refocus || gone) focusAction();
    };
    pendingTo = 0;
    const t = ++token;
    // Adding the follow-up: if the calendar is off-screen (phones), scroll it into view first
    // so the visitor can watch the chip land. The walkthrough skips this while the visitor is scrolling.
    if (step === 3 && n === 4 && !UI.reduced()) {
      if (!inView(cal.cell(day)) && !(auto && recentInput())) {
        $("#h-calslot").scrollIntoView({ block: "center", behavior: "smooth" });
        pendingTo = n;
        setTimeout(() => { pendingTo = 0; if (t === token) apply(); }, 420);
        return;
      }
    }
    apply();
  }

  $("#h-open").addEventListener("click", () => go(2, true));
  $("#h-log").addEventListener("click", () => go(3, true));
  $("#h-add").addEventListener("click", () => go(4, true));
  $("#h-cockpit").addEventListener("click", () => go(5, true));
  $("#h-next").addEventListener("click", () => go(step + 1));
  $("#h-back").addEventListener("click", () => go(step - 1));
  $("#h-replay").addEventListener("click", () => {
    token++; pendingTo = 0; stopFlight();
    step = 1; day = "Thu"; outcome = OUTCOMES[0];
    mount.querySelector('input[value="Interested"]').checked = true;
    render(false);
    focusAction();
  });
  UI.$$("#steps button", mount).forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
  UI.$$('input[name="h-out"]', mount).forEach((r) => r.addEventListener("change", () => { outcome = r.value; render(false); }));

  UI.motionNote(demo);
  render(false);

  /* Used by the "Try the CRM Tour" CTAs: scroll to the demo and focus its first action. */
  window.focusDemo = function () {
    demo.scrollIntoView({ block: "start" });
    focusAction();
  };
})();

/* Workflow demo: select a lead, log an interaction, schedule a follow-up.
   All state lives in one object and the view is drawn from it, so Back and Replay can never
   duplicate an interaction or a follow-up. Everything is sample data and stays on this page. */
(function () {
  const mount = UI.$("#demo-mount");
  if (!mount) return;

  const LEADS = [
    { id: 0, name: "Sample enquiry A", init: "A", source: "Website form", status: "New", tone: "s" },
    { id: 1, name: "Sample enquiry B", init: "B", source: "Email campaign", status: "Warm", tone: "y" },
    { id: 2, name: "Sample enquiry C", init: "C", source: "Referral", status: "New", tone: "s" }
  ];
  const TYPES = ["Call", "Email", "Meeting"];
  const OUTCOMES = ["Interested", "Call back later", "No answer"];
  const ACTIONS = ["Call back", "Send details", "Book a meeting"];
  const TIMES = ["10:00", "14:00", "16:30"];
  const STEPS = ["Select a lead", "Log an interaction", "Schedule follow-up"];
  const CAPS = [
    "<strong>Select a lead.</strong> Pick an enquiry to see its source and status.",
    "<strong>Log an interaction.</strong> Choose how you reached out and what happened.",
    "<strong>Schedule follow-up.</strong> Choose the next action and when to do it."
  ];

  // Three days from tomorrow, labelled from the real calendar
  const DATES = [1, 2, 3].map((n) => {
    const d = new Date(); d.setDate(d.getDate() + n);
    const lbl = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    return n === 1 ? "Tomorrow · " + lbl : lbl;
  });

  const fresh = () => ({ step: 1, done: false, lead: null, typeI: 0, outcome: null, actionI: 0, date: 0, time: TIMES[0], logged: false, note: "" });
  let S = fresh();
  let T = {};            // fields the visitor has set by hand; autoplay never overrides these
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  mount.innerHTML = `
  <div class="demo" id="demo" role="group" aria-label="Interactive demo: select a lead, log an interaction, schedule a follow-up">
    <ol class="stepper" id="stepper">${STEPS.map((s, i) =>
      `<li><button type="button" data-i="${i + 1}"><span class="stepper__n">${i + 1}</span><span class="stepper__l">${s}</span></button></li>`).join("")}</ol>
    <div class="demo__body">
      <section class="pane pane--leads" aria-label="Leads">
        <h3 class="pane__h">Leads</h3>
        <ul class="leads" id="leads"></ul>
      </section>
      <section class="pane pane--main" id="pane" aria-live="polite" tabindex="-1"></section>
    </div>
    <div class="demo__foot">
      <p class="demo__cap" id="cap"></p>
      <div class="btns" id="btns"></div>
    </div>
  </div>`;

  const $ = (s) => UI.$(s, mount);
  const demo = $("#demo");
  const pill = (txt, tone) => `<span class="pill pill--${tone}">${esc(txt)}</span>`;
  const leadStatus = (l) => (S.lead === l.id ? (S.done ? ["Follow-up set", "g"] : S.logged ? ["Contacted", "g"] : [l.status, l.tone]) : [l.status, l.tone]);

  function radios(name, items, cur, fmt) {
    return `<div class="chips" role="radiogroup" aria-label="${name}">` + items.map((v, i) =>
      `<label class="chip"><input type="radio" name="${name}" value="${i}"${v === cur || i === cur ? " checked" : ""}><span>${esc(fmt ? fmt(v, i) : v)}</span></label>`).join("") + "</div>";
  }

  /* Built once, then patched in place so selection and status changes can transition without redrawing. */
  function leadsList() {
    const ul = $("#leads");
    if (ul.children.length !== LEADS.length) {
      ul.innerHTML = LEADS.map((l) => `<li><button type="button" class="lead" data-id="${l.id}">
        <span class="av av--${l.id}" aria-hidden="true">${l.init}</span>
        <span class="lead__t"><b>${l.name}</b><span>${l.source}</span></span><span class="slot"></span></button></li>`).join("");
    }
    LEADS.forEach((l) => {
      const b = UI.$(`.lead[data-id="${l.id}"]`, ul), on = S.lead === l.id;
      b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); b.disabled = S.step > 1;
      const [st, tone] = leadStatus(l), slot = UI.$(".slot", b), key = st + tone;
      if (slot.dataset.k !== key) {
        const first = slot.dataset.k === undefined;
        slot.dataset.k = key; slot.innerHTML = pill(st, tone);
        if (!first) slot.firstChild.classList.add("swap");
      }
    });
  }

  function summary() {
    const l = LEADS[S.lead];
    return `<div class="sum"><span class="av av--${l.id}" aria-hidden="true">${l.init}</span><div><b>${l.name}</b><span>${l.source}</span></div>${pill(...leadStatus(l))}</div>`;
  }

  function timeline() {
    const items = [["Form submitted · Course enquiry form", "Today", ""]];
    if (S.logged) items.unshift([`${TYPES[S.typeI]} logged · ${OUTCOMES[S.outcome]}${S.note ? " · " + S.note : ""}`, "Just now", "is-new"]);
    if (S.done) items.unshift([`Follow-up · ${ACTIONS[S.actionI]} · ${DATES[S.date].replace("Tomorrow · ", "")}, ${S.time}`, "Scheduled", "is-new"]);
    return `<ul class="tl">${items.map((i) => `<li class="${i[2]}"><span>${esc(i[0])}</span><em>${i[1]}</em></li>`).join("")}</ul>`;
  }

  function paneHTML() {
    if (S.done) {
      const l = LEADS[S.lead];
      return `<div class="done">
        <span class="done__ico">${UI.icon.check}</span>
        <span class="done__tag">Workflow completed</span>
        <h3 class="pane__title" tabindex="-1">Follow-up scheduled</h3>
        <p class="done__line"><b>${ACTIONS[S.actionI]}</b> with ${l.name} · ${esc(DATES[S.date].replace("Tomorrow · ", "Tomorrow, "))} at ${S.time}</p>
        ${timeline()}
      </div>`;
    }
    if (S.step === 1) {
      if (S.lead === null) return `<div class="empty"><h3 class="pane__title" tabindex="-1">Select a lead</h3><p>Choose an enquiry to see its details.</p><span class="sk" aria-hidden="true"><i></i><i></i><i></i></span></div>`;
      const l = LEADS[S.lead];
      return `<h3 class="pane__title" tabindex="-1">${l.name}</h3>
        <dl class="facts"><div><dt>Name</dt><dd>${l.name}</dd></div><div><dt>Source</dt><dd>${l.source}</dd></div><div><dt>Status</dt><dd>${pill(l.status, l.tone)}</dd></div></dl>`;
    }
    if (S.step === 2) {
      return `${summary()}
        <h3 class="pane__title" tabindex="-1">Log an interaction</h3>
        <fieldset class="fld"><legend>Type</legend>${radios("type", TYPES, S.typeI)}</fieldset>
        <fieldset class="fld"><legend>Outcome</legend>${radios("outcome", OUTCOMES, S.outcome === null ? -1 : S.outcome)}</fieldset>
        <p class="ok${S.logged ? " is-on" : ""}" id="ok" role="status">${UI.icon.check}<span>Interaction recorded</span></p>
        <div class="fld"><label class="fld__l" for="note">Note <span>(optional)</span></label><input id="note" class="txt" type="text" maxlength="80" autocomplete="off" placeholder="e.g. Asked for the course brochure" value="${esc(S.note)}"></div>`;
    }
    return `${summary()}
      <h3 class="pane__title" tabindex="-1">Schedule follow-up</h3>
      <fieldset class="fld"><legend>Next action</legend>${radios("action", ACTIONS, S.actionI)}</fieldset>
      <fieldset class="fld"><legend>Date</legend>${radios("date", DATES, S.date, (v) => v)}</fieldset>
      <fieldset class="fld"><legend>Time</legend>${radios("time", TIMES, TIMES.indexOf(S.time))}</fieldset>`;
  }

  function foot() {
    const b = $("#btns");
    if (S.done) {
      b.innerHTML = `<button type="button" class="btn btn--line btn--sm" id="replay">Start over</button>
        <a class="btn btn--primary btn--sm" data-crm href="${(window.ROOMAN_CONFIG || {}).CRM_URL || "#"}" target="_blank" rel="noopener">Open CRM${UI.icon.arrow}<span class="sr-only"> (opens in a new tab)</span></a>`;
      return;
    }
    const label = ["Next", "Log interaction", "Save follow-up"][S.step - 1];
    b.innerHTML = `<button type="button" class="btn btn--line btn--sm" id="back"${S.step === 1 ? " disabled" : ""}>Back</button>
      <button type="button" class="btn btn--primary btn--sm" id="go">${label}</button>`;
    ready();
  }
  function ready() {
    const go = $("#go"); if (!go) return;
    go.disabled = S.step === 1 ? S.lead === null : S.step === 2 ? S.outcome === null : false;
  }

  function draw(animate) {
    demo.dataset.step = S.done ? 4 : S.step;
    leadsList();
    const pane = $("#pane");
    pane.innerHTML = paneHTML();
    if (animate && !UI.reduced()) { pane.classList.remove("enter"); void pane.offsetWidth; pane.classList.add("enter"); }
    UI.$$("#stepper button", mount).forEach((b) => {
      const i = +b.dataset.i, done = S.done || i < S.step;
      b.className = (done ? "is-done " : "") + (i === S.step && !S.done ? "is-cur" : "");
      if (i === S.step && !S.done) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = !(done && !S.done && i < S.step);
      b.setAttribute("aria-label", `Step ${i} of 3: ${STEPS[i - 1]}${done ? " (done)" : ""}`);
      b.querySelector(".stepper__n").innerHTML = done ? UI.icon.check : i;
    });
    $("#cap").innerHTML = S.done ? "<strong>Done.</strong> This is sample data. Open the CRM to work with real leads." : `<span class="sr-only">Step ${S.step} of 3. </span>` + CAPS[S.step - 1];
    foot();
  }

  function focusTitle() { const t = UI.$(".pane__title", mount); if (t) t.focus({ preventScroll: true }); }

  function go(n) {
    S.step = n; draw(true);
  }

  function pickLead(id, animate) {
    if (S.lead !== id) { S.logged = false; S.outcome = null; S.typeI = 0; S.actionI = 0; S.date = 0; S.time = TIMES[0]; S.note = ""; const l = T.lead; T = {}; T.lead = l; }
    S.lead = id; draw(!!animate);
  }
  function advance() {
    if (S.step === 1) go(2);
    else if (S.step === 2) { S.logged = true; UI.say("Interaction logged"); go(3); }
    else { S.done = true; draw(true); UI.say("Follow-up scheduled"); }
  }
  function setField(name, v) {
    if (name === "type") S.typeI = v;
    if (name === "outcome") S.outcome = v;
    if (name === "action") S.actionI = v;
    if (name === "date") S.date = v;
    if (name === "time") S.time = TIMES[v];
    ready();
  }

  mount.addEventListener("click", (e) => {
    const lead = e.target.closest(".lead");
    if (lead && !lead.disabled) {
      T.lead = true; pickLead(+lead.dataset.id);
      UI.$(`.lead[data-id="${S.lead}"]`, mount).focus({ preventScroll: true });
      UI.say(LEADS[S.lead].name + " selected");
      return;
    }
    const st = e.target.closest("#stepper button");
    if (st && !st.disabled) { go(+st.dataset.i); focusTitle(); return; }
    if (e.target.closest("#back")) { go(Math.max(1, S.step - 1)); focusTitle(); return; }
    if (e.target.closest("#replay")) { S = fresh(); T = {}; draw(true); UI.$(".lead", mount).focus({ preventScroll: true }); return; }
    if (e.target.closest("#go")) { advance(); focusTitle(); }
  });
  mount.addEventListener("change", (e) => {
    const r = e.target; if (r.type !== "radio") return;
    T[r.name] = true; setField(r.name, +r.value);
  });
  mount.addEventListener("input", (e) => { if (e.target.id === "note") { S.note = e.target.value; T.note = true; } });

  /* ---------- automatic demonstration: a small state machine ----------
     IDLE → (2 s of inactivity) → AUTO_PLAYING → COMPLETED → (hold, reset, 2 s) → AUTO_PLAYING …
     Any meaningful visitor action cancels the run at once (MANUAL), and after 2 s without another
     one (WAITING) the show resumes from the current state (RESUMING) instead of starting over.
     The script only fills what is still empty and never overwrites what the visitor chose.
     All timing goes through ONE timer handle (`tm`), and a run token makes a cancelled run unable
     to act again, so timers cannot pile up and actions cannot be duplicated. */
  const ST = { IDLE: "idle", AUTO: "auto", MANUAL: "manual", WAIT: "waiting", RESUME: "resuming", DONE: "completed" };
  const CANCEL = {};
  const INACTIVITY = 2000;
  // Every automatic run picks its own random options (never the same combination twice in a row).
  const NOTES = [
    ["Asked for the course brochure", "Keen to start next month", "Wants fee details"],
    ["Asked us to follow up after 4 PM", "Busy this week, try Monday", "Wants to discuss with family"],
    ["Line was busy, try again", "Went to voicemail", "No reply on the first attempt"]
  ];
  const rnd = (n) => Math.floor(Math.random() * n);
  let last = "", sc = null;
  function roll() {
    let x, key;
    do {
      const outcome = rnd(3);
      x = { lead: rnd(3), type: rnd(3), outcome, note: NOTES[outcome][rnd(3)], action: rnd(3), date: rnd(3), time: rnd(3) };
      key = [x.lead, x.type, x.outcome, x.action, x.date, x.time].join();
    } while (key === last);
    last = key; return x;
  }

  let mode = ST.IDLE, run = 0, tm = 0, pending = null, inView = false, announced = false;

  const eligible = () => inView && !document.hidden && !UI.reduced();
  function setMode(m) {
    mode = m;
    const auto = m === ST.AUTO || m === ST.RESUME;
    demo.classList.toggle("is-auto", auto);
    $("#pane").setAttribute("aria-live", auto ? "off" : "polite");
  }
  /* The one place that cancels anything pending: the timer, the sleeping run and the run token. */
  function cancelAll() {
    run++; clearTimeout(tm); tm = 0;
    if (pending) { const rej = pending; pending = null; rej(CANCEL); }
  }
  const sleep = (ms, tok) => new Promise((res, rej) => {
    pending = rej;
    tm = setTimeout(() => { pending = null; tok === run ? res() : rej(CANCEL); }, ms);
  });
  /* Wait for inactivity, then take over. Replaces any earlier wait, so there is only ever one. */
  function arm() {
    cancelAll();
    const waiting = mode === ST.MANUAL || mode === ST.WAIT;
    setMode(waiting ? ST.WAIT : ST.IDLE);
    if (!eligible()) return;
    tm = setTimeout(() => { tm = 0; if (eligible()) start(); }, INACTIVITY);
  }
  /* A meaningful action by the visitor (never a programmatic update, mouse move or scroll). */
  function activity() { cancelAll(); setMode(ST.MANUAL); arm(); }

  function setChip(name, i) {
    const inp = UI.$(`input[name="${name}"][value="${i}"]`, mount);
    if (inp) { inp.checked = true; setField(name, i); }
  }
  function fillNote(text) {
    const f = $("#note"); if (!f) return;
    S.note = text; f.value = text; f.classList.remove("flash"); void f.offsetWidth; f.classList.add("flash");
  }

  async function script(tok) {
    const w = (ms) => sleep(ms, tok);
    if (!sc) sc = roll();
    if (!S.done && S.step === 1) {
      await w(900);
      if (S.lead === null) { pickLead(sc.lead, true); await w(2800); } else await w(1400);
      advance(); await w(1600);
    }
    if (!S.done && S.step === 2) {
      if (!T.type) { setChip("type", sc.type); await w(900); }
      if (!T.outcome && S.outcome === null) { setChip("outcome", sc.outcome); await w(900); }
      if (!T.note && !S.note) { fillNote(sc.note); await w(1000); }
      S.logged = true; leadsList(); const ok = $("#ok"); if (ok) ok.classList.add("is-on");
      await w(1900);
      advance(); await w(1600);
    }
    if (!S.done && S.step === 3) {
      if (!T.action) { setChip("action", sc.action); await w(900); }
      if (!T.date) { setChip("date", sc.date); await w(900); }
      if (!T.time) { setChip("time", sc.time); await w(900); }
      await w(500);
      advance();
      if (!announced) { announced = true; UI.say("Workflow completed"); }
    }
  }

  async function start() {
    cancelAll();
    // A finished workflow (shown by us or completed by hand) is reset; anything else resumes where it is.
    const fromState = !S.done && (S.step > 1 || S.lead !== null);
    if (S.done) { S = fresh(); T = {}; sc = null; draw(true); }
    const tok = run;
    setMode(fromState ? ST.RESUME : ST.AUTO);
    try {
      for (;;) {
        await script(tok);
        setMode(ST.DONE);
        await sleep(6000, tok);                       // keep the finished state visible
        S = fresh(); T = {}; sc = null; draw(true);    // reset the sample data
        setMode(ST.IDLE);
        await sleep(INACTIVITY, tok);                  // wait before the next showing
        setMode(ST.AUTO);
      }
    } catch (err) { if (err !== CANCEL) throw err; }
  }

  /* Activity detection: deliberate actions only. */
  const meaningful = (t) => t.closest && t.closest("button, input, label, a, .lead, .chip");
  demo.addEventListener("pointerdown", (e) => { if (meaningful(e.target)) activity(); }, true);
  demo.addEventListener("keydown", (e) => { if (meaningful(e.target) && e.key !== "Tab") activity(); }, true);
  demo.addEventListener("change", activity, true);
  demo.addEventListener("input", activity, true);

  /* Pause when the demo is off screen or the tab is hidden; re-evaluate when it is back. */
  const away = () => { cancelAll(); if (mode === ST.AUTO || mode === ST.RESUME || mode === ST.DONE) setMode(ST.MANUAL); };
  new IntersectionObserver((en) => {
    inView = en[0].isIntersecting;
    if (inView) arm(); else away();
  }, { threshold: 0.4 }).observe(demo);
  document.addEventListener("visibilitychange", () => { if (document.hidden) away(); else arm(); });

  UI.motionNote(demo);
  draw(false);

  /* "Explore Workflow": scroll to the demo and focus its first lead. */
  window.focusDemo = function (keyboard) {
    mount.scrollIntoView({ block: "start" });
    if (!keyboard) return;           // pointer users get the automatic demo after 2 s
    const l = UI.$(".lead:not([disabled])", mount); if (l) l.focus({ preventScroll: true });
  };
})();

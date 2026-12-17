/* Sales Cockpit (Ink panel) and Reports. Sample data only.
   Stage labels stay fixed; segment widths ease to new values when the breakdown changes. */
(function () {
  const { $, $$ } = UI;
  const root = $("#pv-4");
  const STAGES = [["Enquiry", "New enquiries"], ["Contacted", "First contact made"], ["Interested or demo", "Showed interest or booked a demo"], ["Enrolled", "Joined a course"]];
  const DATA = {
    source: { label: "Source", groups: [["Website form", [60, 45, 22, 9]], ["Referral", [30, 26, 16, 9]], ["Campaign", [50, 28, 10, 3]]] },
    course: { label: "Course", groups: [["Course A", [55, 40, 20, 8]], ["Course B", [48, 33, 15, 7]], ["Course C", [37, 26, 13, 6]]] },
    rep: { label: "Rep", groups: [["Sales rep 1", [52, 44, 22, 10]], ["Sales rep 2", [45, 32, 15, 6]], ["Sales rep 3", [43, 23, 11, 5]]] }
  };
  const COLOURS = ["var(--yellow)", "var(--green)", "var(--salmon)"];
  const RANGE = {
    today: { f: 0.25, m: [1, 0.8, 0.55, 0.3], name: "today", rev: 48, speed: 9, alerts: 1, unc: 3, hot: 2 },
    week: { f: 0.3, m: [1, 0.92, 0.8, 0.62], name: "the last 7 days", rev: 55, speed: 14, alerts: 3, unc: 8, hot: 5 },
    month: { f: 1, m: [1, 1, 1, 1], name: "the last 30 days", rev: 62, speed: 18, alerts: 6, unc: 14, hot: 9 }
  };
  const TARGET = 15;
  let by = "source", range = "month";

  root.innerHTML = `
  <section class="cockpit dark on-dark" aria-labelledby="ck-h">
    <div class="cockpit__top">
      <div><span class="badge">Illustrative demo</span>
        <h4 class="ck-title" id="ck-h" style="margin-top:14px">Sales Cockpit</h4>
        <p>The funnel from enquiry to enrolment. Change the breakdown to see where each group slows down.</p></div>
    </div>
    <div class="ck-tools">
      <div class="ck-group"><span id="ck-r-l">Date range</span><div class="seg" role="group" aria-labelledby="ck-r-l" id="ck-range">
        <button type="button" data-v="today" aria-pressed="false">Today</button><button type="button" data-v="week" aria-pressed="false">7 days</button><button type="button" data-v="month" aria-pressed="true">30 days</button></div></div>
      <div class="ck-group"><span id="ck-b-l">Breakdown</span><div class="seg" role="group" aria-labelledby="ck-b-l" id="ck-by">
        <button type="button" data-v="source" aria-pressed="true">Source</button><button type="button" data-v="course" aria-pressed="false">Course</button><button type="button" data-v="rep" aria-pressed="false">Rep</button></div></div>
    </div>
    <div class="ck-main">
      <div>
        <div class="funnel" id="ck-funnel">${STAGES.map((s, i) =>
          `<div class="f-row" data-i="${i}" style="--i:${i}"><div class="st">${s[0]}<small>${s[1]}</small></div>
           <div class="f-track"><div class="f-bar"></div><span class="f-val">0</span></div></div>`).join("")}</div>
        <div class="legend" id="ck-legend" aria-label="Breakdown legend"></div>
        <div class="summary" aria-live="polite"><p id="ck-sum"></p></div>
      </div>
      <div class="kpis" id="ck-kpis"></div>
    </div>
    <div class="digest" id="ck-digest"></div>
  </section>

  <section class="reports" aria-labelledby="rp-h">
    <div class="reports__top">
      <div><span class="badge">Illustrative demo</span><h4 id="rp-h" style="margin-top:12px;font-size:clamp(24px,2.6vw,32px)">Reports</h4>
        <p style="margin-top:8px;max-width:520px">Reports is a separate capability. Create your own reports, then search and filter them.</p></div>
      <button type="button" class="btn btn--primary btn--sm" id="rp-new">Create report</button>
    </div>
    <div class="tools"><label class="search">${UI.icon.search}<span class="sr-only">Search reports</span><input id="rp-q" type="search" placeholder="Search reports" autocomplete="off"></label>
      ${UI.btnGroup("Report type", [["All", "All"], ["Pipeline", "Pipeline"], ["Activity", "Activity"], ["Response", "Response"]], "All")}</div>
    <ul class="list" id="rp-list" style="margin-top:14px"></ul>
    <p class="note" id="rp-note" role="status"></p>
  </section>`;

  const g = (g) => $(g, root);
  const bars = $$(".f-bar", root), vals = $$(".f-val", root);

  function countTo(el, to) {
    const from = +el.textContent || 0;
    cancelAnimationFrame(el._raf);
    if (UI.reduced() || from === to) { el.textContent = to; return; }
    const t0 = performance.now(), d = 560;
    const f = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) el._raf = requestAnimationFrame(f); };
    el._raf = requestAnimationFrame(f);
  }

  /* Replay the funnel growing in when the Cockpit panel is revealed. */
  UI.cockpitIn = function () {
    if (UI.reduced()) return;
    $$(".f-seg", root).forEach((s) => { s.style.transition = "none"; s.style.width = "0"; });
    vals.forEach((v) => { cancelAnimationFrame(v._raf); v.textContent = "0"; });
    void root.offsetWidth;
    $$(".f-seg", root).forEach((s) => { s.style.transition = ""; });
    build();
  };

  function groups() {
    const f = RANGE[range].f;
    return DATA[by].groups.map(([n, c]) => [n, c.map((v, i) => Math.round(v * f * RANGE[range].m[i]))]);
  }

  function build() {
    const gs = groups();
    // create segments once per breakdown, then set widths so the CSS transition eases them
    const total0 = gs.reduce((a, x) => a + x[1][0], 0) || 1;
    bars.forEach((bar, si) => {
      const sig = by;
      if (bar.children.length !== gs.length) {
        bar.innerHTML = gs.map((_, k) => `<span class="f-seg" style="--c:${COLOURS[k]}"></span>`).join("");
        void bar.offsetWidth;
      }
      bar.dataset.by = sig;
      $$(".f-seg", bar).forEach((seg, k) => {
        const v = gs[k][1][si];
        seg.style.width = (v / total0) * 100 + "%";
        seg.textContent = v;
        seg.title = gs[k][0] + ": " + v;
      });
      const tot = gs.reduce((a, x) => a + x[1][si], 0);
      countTo(vals[si], tot);
      bar.parentNode.parentNode.setAttribute("aria-label", `${STAGES[si][0]}: ${tot} (${gs.map((x) => x[0] + " " + x[1][si]).join(", ")})`);
      bar.parentNode.parentNode.setAttribute("role", "group");
    });
    $("#ck-legend", root).innerHTML = gs.map((x, k) => `<span><i style="--c:${COLOURS[k]}"></i>${x[0]} <b>${x[1][3]}</b> enrolled</span>`).join("");

    const tot = (si) => gs.reduce((a, x) => a + x[1][si], 0);
    let drop = 0, di = 0;
    for (let i = 0; i < 3; i++) { const d = 1 - tot(i + 1) / (tot(i) || 1); if (d > drop) { drop = d; di = i; } }
    const best = gs.slice().sort((a, b) => b[1][3] / (b[1][0] || 1) - a[1][3] / (a[1][0] || 1))[0];
    const txt = `For ${RANGE[range].name}, ${best[0]} turns the most enquiries into enrolments (${Math.round((best[1][3] / (best[1][0] || 1)) * 100)}%). The biggest drop is between ${STAGES[di][0].toLowerCase()} and ${STAGES[di + 1][0].toLowerCase()}, where ${Math.round(drop * 100)}% of enquiries fall away.`;
    const sum = $("#ck-sum", root);
    if (sum.textContent !== txt) UI.swap(sum, txt);

    const R = RANGE[range], within = R.speed <= TARGET;
    $("#ck-kpis", root).innerHTML = `
      <div class="kpi kpi--wide"><h4>Revenue tracking</h4><span class="v">${R.rev}% of sample target</span>
        <div class="meter" role="img" aria-label="${R.rev}% of sample target"><span style="width:0" data-w="${R.rev}"></span></div><span class="s">Sample figure, shown without currency.</span></div>
      <div class="kpi"><h4>Speed to first contact</h4><span class="v">${R.speed} min</span>
        <span class="s">Median · target ${TARGET} min</span><span class="pill ${within ? "pill--g" : "pill--s"}" style="align-self:flex-start">${within ? "Within target" : "Over target"}</span></div>
      <div class="kpi"><h4>Response-target alerts</h4><span class="v">${R.alerts}</span>
        <span class="s">Enquiries waiting past the ${TARGET} minute target</span><span class="pill ${R.alerts > 3 ? "pill--s" : "pill--y"}" style="align-self:flex-start">${R.alerts > 3 ? "Needs action" : "Watch"}</span></div>
      <div class="kpi"><h4>Uncontacted leads</h4><span class="v">${R.unc}</span><span class="s">No call or email logged yet</span></div>
      <div class="kpi"><h4>Hot leads awaiting action</h4><span class="v">${R.hot}</span><span class="s">Interested, with no follow-up booked</span></div>`;
    requestAnimationFrame(() => $$(".meter span", root).forEach((m) => (m.style.width = m.dataset.w + "%")));

    $("#ck-digest", root).innerHTML = `<h4>Daily digest</h4><p style="font-size:14px;color:rgba(251,248,233,.9)">A short summary your team receives each morning.</p>
      <ul><li>${R.unc} uncontacted leads to pick up</li><li>${R.hot} hot leads awaiting action</li><li>${R.alerts} response-target alerts</li>
      <li>Sample enquiry moved to Contacted after a logged call and booked follow-up</li></ul>`;
  }

  UI.pressGroup(g("#ck-range"), (v) => { range = v; build(); });
  UI.pressGroup(g("#ck-by"), (v) => { by = v; build(); });
  build();

  /* Reports */
  const REPORTS = [["Enquiries by source", "Pipeline"], ["Stage conversion", "Pipeline"], ["Calls by rep", "Activity"], ["Overdue tasks", "Activity"], ["Speed to first contact", "Response"], ["Response-target breaches", "Response"]];
  let cat = "All", n = 0;
  const list = g("#rp-list"), q = g("#rp-q");
  function drawR() {
    const s = q.value.trim().toLowerCase();
    const r = REPORTS.filter((x) => (cat === "All" || x[1] === cat) && x[0].toLowerCase().includes(s));
    list.innerHTML = r.length ? r.map((x) => `<li><span class="ti"><b>${x[0]}</b><span>Sample report</span></span><span class="pill pill--n">${x[1]}</span></li>`).join("") : "<li>No reports match. Try another search or filter.</li>";
  }
  UI.pressGroup(g(".reports .tools"), (v) => { cat = v; drawR(); });
  q.addEventListener("input", drawR);
  g("#rp-new").addEventListener("click", () => {
    const c = cat === "All" ? "Pipeline" : cat;
    REPORTS.unshift(["New sample report " + ++n, c]);
    q.value = ""; drawR();
    g("#rp-note").textContent = "Created “New sample report " + n + "” in " + c + ". Nothing is saved.";
  });
  drawR();
})();

/* Product tour: one component, tabs on desktop and accordions on phones.
   Previews use invented sample data only and keep every interaction local. */
(function () {
  const { $, $$ } = UI;
  const items = $$("#tour-items .tour__item");
  const panels = items.map((_, i) => $("#panel-" + (i + 1)));
  const accs = items.map((_, i) => $("#acc-" + (i + 1)));
  const tabEls = $$("#tour-tabs [role=tab]");
  const mobile = window.matchMedia("(max-width:860px)");
  let open = 0;
  let tabs;

  let shown = 0;
  function render() {
    // slide the new panel in from the side the visitor is moving towards
    const itemsEl = $("#tour-items");
    itemsEl.style.setProperty("--dx", mobile.matches || open === shown ? "0px" : (open > shown ? "44px" : "-44px"));
    const reveal4 = open === 3 && shown !== 3;
    if (open >= 0) shown = open;
    panels.forEach((p, i) => {
      const on = i === open;
      p.hidden = !on;
      accs[i].setAttribute("aria-expanded", String(on));
      p.setAttribute("role", mobile.matches ? "region" : "tabpanel");
      p.setAttribute("aria-labelledby", mobile.matches ? "acc-" + (i + 1) : "tab-" + (i + 1));
    });
    if (reveal4 && UI.cockpitIn) requestAnimationFrame(() => UI.cockpitIn());
  }
  function setRoles() { render(); if (tabs) setTimeout(tabs.place, 0); }

  tabs = UI.tabs($("#tour-tabs"), {
    initial: 0,
    onSelect: (i) => { open = i; render(); }
  });
  accs.forEach((b, i) => b.addEventListener("click", () => {
    if (mobile.matches && open === i) { open = -1; render(); return; }
    open = i; render(); tabs.select(i);
  }));
  mobile.addEventListener("change", () => { if (open < 0) open = tabs.index; setRoles(); });

  window.openTour = function (i) {
    tabs.select(i);
    open = i;
    render();
  };
  render();

  /* ---------- shared bits ---------- */
  const badge = '<span class="badge">Illustrative demo</span>';
  const PILL = {
    High: "pill--s", Medium: "pill--y", Low: "", Hot: "pill--o", Warm: "pill--y", Cold: "pill--n",
    New: "pill--y", Contacted: "pill--g", Qualified: "pill--n",
    "On track": "pill--g", "Needs attention": "pill--y", "At risk": "pill--s",
    Completed: "pill--g", Missed: "pill--s", "In progress": "pill--y", "Not started": "", Done: "pill--g",
    Inbound: "pill--g", Outbound: "pill--n", Overdue: "pill--s", Touched: "pill--g", Untouched: "pill--s", Lost: "pill--s", Open: "pill--g"
  };
  const pill = (v) => `<span class="pill ${PILL[v] || ""}">${v}</span>`;
  const tbl = (label, cols, rows, fmt) =>
    `<div class="table-wrap" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${cols.map((c) => `<th scope="col">${c[1]}</th>`).join("")}</tr></thead><tbody>` +
    (rows.length ? rows.map((r) => `<tr>${cols.map((c) => `<td>${fmt ? fmt(c[0], r[c[0]], r) : r[c[0]]}</td>`).join("")}</tr>`).join("") :
      `<tr><td colspan="${cols.length}">No matching sample records.</td></tr>`) + "</tbody></table></div>";
  const sel = (id, label, opts) =>
    `<label class="field">${label}<select id="${id}">${opts.map((o) => `<option>${o}</option>`).join("")}</select></label>`;

  function popover(btn, pop) {
    function close(focus) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); if (focus) btn.focus(); }
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const was = pop.hidden;
      $$(".popover").forEach((p) => { if (p !== pop) p.hidden = true; });
      pop.hidden = !was;
      btn.setAttribute("aria-expanded", String(was));
    });
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
    pop.addEventListener("click", (e) => e.stopPropagation());
    document.addEventListener("click", () => close(false));
  }

  /* ---------- 1. Who needs attention? ---------- */
  (function () {
    const root = $("#pv-1");
    const SIG = [
      ["form", "Form submitted", "Sample enquiry A", "Course enquiry form", "Today"],
      ["click", "Link clicked", "Sample enquiry B", "Course brochure link", "Today"],
      ["open", "Email opened", "Sample enquiry C", "Follow-up email", "Today"],
      ["open", "Email opened", "Sample enquiry D", "Welcome email", "Yesterday"],
      ["form", "Form submitted", "Sample enquiry E", "Callback request form", "Yesterday"],
      ["click", "Link clicked", "Sample enquiry F", "Pricing page link", "Yesterday"]
    ];
    const LEADS = [
      ["Sample enquiry A", "Form submitted, not yet contacted", "Hot"],
      ["Sample enquiry B", "Clicked a link twice", "Warm"],
      ["Sample enquiry C", "Opened an email today", "Warm"]
    ];
    const SUM = {
      Rep: [["Calls logged", "18"], ["Follow-ups scheduled", "9"], ["Tasks overdue", "2"]],
      Team: [["Calls logged", "96"], ["Follow-ups scheduled", "41"], ["Tasks overdue", "7"]]
    };
    root.innerHTML = `
      <div class="preview__bar">
        ${UI.subtabs("p1-tabs", "Dashboard views", [["home", "Home"], ["guru", "Guru coaching"]])}
        <div class="tools">${badge}
          <span class="pop-wrap"><button type="button" class="btn btn--line btn--xs" id="p1-ask" aria-controls="p1-ask-pop">${UI.icon.spark} Ask CRM</button>
            <div class="popover" id="p1-ask-pop" hidden role="dialog" aria-label="Ask CRM">
              <h4>Ask CRM</h4><p class="meta">Try a sample question.</p>
              <div class="tools" style="margin-top:10px;flex-direction:column;align-items:stretch">
                <button type="button" class="fchip" data-q="Which leads are going cold?">Which leads are going cold?</button>
                <button type="button" class="fchip" data-q="What is due today?">What is due today?</button>
              </div>
              <p class="note" id="p1-ans" role="status"></p>
            </div></span>
          <span class="pop-wrap"><button type="button" class="btn btn--line btn--xs bell" id="p1-bell" aria-controls="p1-bell-pop">${UI.icon.bell} Notifications <span class="n" id="p1-n">3</span></button>
            <div class="popover" id="p1-bell-pop" hidden role="dialog" aria-label="Notifications">
              <h4>Notifications</h4>
              <ul class="list" id="p1-nl"><li><span class="ti"><b>Form submitted</b><span>Sample enquiry A</span></span></li><li><span class="ti"><b>Task due today</b><span>Follow-up call</span></span></li><li><span class="ti"><b>Lead going cold</b><span>Sample enquiry G</span></span></li></ul>
              <div class="tools" style="margin-top:10px"><button type="button" class="btn btn--line btn--xs" id="p1-read">Mark all as read</button></div>
            </div></span>
        </div>
      </div>
      <div id="p1-tabs-panel" role="tabpanel" aria-labelledby="p1-tabs-home"></div>`;
    const panel = $("#p1-tabs-panel", root);

    function home() {
      panel.innerHTML = `<div class="grid grid--2" style="grid-template-columns:minmax(0,3fr) minmax(0,2fr)">
        <div class="card" style="border-radius:var(--r-card)">
          <h4>Recent buying signals</h4>
          ${UI.btnGroup("Filter signals", [["all", "All"], ["open", "Email opens"], ["click", "Link clicks"], ["form", "Form submissions"]], "all")}
          <ul class="list" id="p1-sig"></ul>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="card"><h4>Needs attention</h4><div class="tools"><span class="pill pill--s">2 overdue tasks</span><span class="pill pill--y">2 leads going cold</span><button type="button" class="btn btn--line btn--xs" id="p1-togu">See in Guru</button></div></div>
          <div class="card"><h4>Prioritised leads</h4><ul class="list">${LEADS.map((l) =>
            `<li><span class="ti"><b>${l[0]}</b><span>${l[1]}</span></span>${pill(l[2])}</li>`).join("")}</ul></div>
          <div class="card"><h4>Recent activity</h4><ul class="list">
            <li><span class="ti"><b>Sales rep logged a call</b><span>Sample enquiry A</span></span></li>
            <li><span class="ti"><b>Task marked complete</b><span>Send course details</span></span></li>
            <li><span class="ti"><b>Status changed to Contacted</b><span>Sample enquiry B</span></span></li></ul></div>
        </div></div>`;
      const list = $("#p1-sig", panel);
      const draw = (f) => {
        const rows = SIG.filter((s) => f === "all" || s[0] === f);
        list.innerHTML = rows.map((s) => `<li><span class="ti"><b>${s[1]}</b><span>${s[2]} · ${s[3]}</span></span><span class="pill">${s[4]}</span></li>`).join("");
      };
      draw("all");
      UI.pressGroup(panel, draw);
      $("#p1-togu", panel).addEventListener("click", () => t1.select(1, true));
    }
    function guru() {
      const tasks = ["Send course details", "Confirm demo attendance"];
      panel.innerHTML = `<div class="grid grid--2">
        <div class="card" style="grid-column:1/-1;background:var(--yellow);border-color:transparent"><span class="pill pill--n">Guru weekly coaching</span>
          <p class="lead__title" style="margin-top:8px">Contact hot leads on the day they submit a form.</p>
          <p class="meta">Your sample coaching focus for this week, based on your recent calls and follow-ups.</p></div>
        <div class="card"><h4>Summary</h4>
          <div class="tools" role="group" aria-label="Summary level"><button type="button" class="fchip" data-v="Rep" aria-pressed="true">Rep</button><button type="button" class="fchip" data-v="Team" aria-pressed="false">Team</button></div>
          <ul class="list" id="p1-sum"></ul></div>
        <div class="card"><h4>Suggested next steps</h4><ul class="list" id="p1-steps">
          ${["Call Sample enquiry A", "Email Sample enquiry B", "Move Sample enquiry G to nurturing"].map((s) =>
            `<li><span>${s}</span><button type="button" class="fchip" aria-pressed="false">Mark done</button></li>`).join("")}</ul></div>
        <div class="card"><h4>Overdue tasks</h4><ul class="list">${tasks.map((t) => `<li><span class="ti"><b>${t}</b><span>Sales rep</span></span>${pill("Overdue")}</li>`).join("")}</ul></div>
        <div class="card"><h4>Leads going cold</h4><ul class="list">
          <li><span class="ti"><b>Sample enquiry G</b><span>No activity for 7 days</span></span><span class="pill pill--s">Going cold</span></li>
          <li><span class="ti"><b>Sample enquiry H</b><span>No activity for 5 days</span></span><span class="pill pill--y">Watch</span></li></ul></div>
        <div class="card" style="grid-column:1/-1"><h4>Call practice</h4>
          <div class="tools">${sel("p1-scn", "Scenario", ["Answering a fees question", "Handling “call me later”", "Booking a demo"])}
          <button type="button" class="btn btn--primary btn--xs" id="p1-practice">Start practice</button></div>
          <p class="note" id="p1-prac" role="status"></p></div></div>`;
      const sum = (v) => ($("#p1-sum", panel).innerHTML = SUM[v].map((r) => `<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join(""));
      sum("Rep");
      UI.pressGroup($(".card .tools", panel).parentNode, sum);
      $$("#p1-steps button", panel).forEach((b) => b.addEventListener("click", () => {
        const on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", String(on));
        b.textContent = on ? "Done" : "Mark done";
        b.closest("li").firstElementChild.style.textDecoration = on ? "line-through" : "";
      }));
      $("#p1-practice", panel).addEventListener("click", () => {
        $("#p1-prac", panel).textContent = "Practice started: “" + $("#p1-scn", panel).value + ".” In the product you would rehearse the call; here it is a preview only.";
      });
    }
    const t1 = UI.tabs($("#p1-tabs", root), { onSelect: (i) => { (i ? guru : home)(); $("#p1-tabs-panel", root).setAttribute("aria-labelledby", "p1-tabs-" + (i ? "guru" : "home")); } });

    popover($("#p1-ask", root), $("#p1-ask-pop", root));
    popover($("#p1-bell", root), $("#p1-bell-pop", root));
    const ANS = { "Which leads are going cold?": "Sample answer: two leads have had no activity this week. Open them from Guru.", "What is due today?": "Sample answer: one follow-up call and one task are due today." };
    $$("[data-q]", root).forEach((b) => b.addEventListener("click", () => { $("#p1-ans", root).textContent = ANS[b.dataset.q]; }));
    $("#p1-read", root).addEventListener("click", () => {
      $("#p1-n", root).textContent = "0";
      $("#p1-bell", root).setAttribute("aria-label", "Notifications, none unread");
      $("#p1-nl", root).innerHTML = '<li>You are all caught up.</li>';
    });
  })();

  /* ---------- 2. What do we know about this opportunity? ---------- */
  (function () {
    const root = $("#pv-2");
    const D = {
      leads: [
        { n: "Sample enquiry A", src: "Website form", st: "New", pri: "High", view: "Qualification" },
        { n: "Sample enquiry B", src: "Referral", st: "Contacted", pri: "Medium", view: "Qualification" },
        { n: "Sample enquiry C", src: "Campaign", st: "New", pri: "Low", view: "Nurturing" },
        { n: "Sample enquiry D", src: "Website form", st: "Contacted", pri: "Medium", view: "Nurturing" },
        { n: "Sample enquiry E", src: "Campaign", st: "New", pri: "Low", view: "Junk" },
        { n: "Sample enquiry F", src: "Referral", st: "Qualified", pri: "High", view: "Qualification" },
        { n: "Sample enquiry G", src: "Website form", st: "New", pri: "Medium", view: "Nurturing" }
      ],
      contacts: [
        { n: "Sample contact A", owner: "Sales rep 1", life: "Prospect", status: "Active" },
        { n: "Sample contact B", owner: "Sales rep 2", life: "Customer", status: "Active" },
        { n: "Sample contact C", owner: "Sales rep 1", life: "Customer", status: "Inactive" },
        { n: "Sample contact D", owner: "Sales rep 2", life: "Prospect", status: "Inactive" },
        { n: "Sample contact E", owner: "Sales rep 1", life: "Prospect", status: "Active" }
      ],
      accounts: [
        { n: "Sample account A", seg: "Warm", touch: "Touched" },
        { n: "Sample account B", seg: "Cold", touch: "Untouched" },
        { n: "Sample account C", seg: "Warm", touch: "Touched" },
        { n: "Sample account D", seg: "Cold", touch: "Touched" },
        { n: "Sample account E", seg: "Warm", touch: "Untouched" }
      ],
      deals: [
        { n: "Sample deal A", owner: "Sales rep 1", stage: "Qualified", health: "On track", risk: "None", view: "Open" },
        { n: "Sample deal B", owner: "Sales rep 2", stage: "Proposal", health: "Needs attention", risk: "No recent contact", view: "Open" },
        { n: "Sample deal C", owner: "Sales rep 1", stage: "Negotiation", health: "At risk", risk: "Close date passed", view: "Open" },
        { n: "Sample deal D", owner: "Sales rep 2", stage: "Proposal", health: "On track", risk: "None", view: "Open" },
        { n: "Sample deal E", owner: "Sales rep 1", stage: "Lost", health: "At risk", risk: "Went with another provider", view: "Lost" }
      ]
    };
    const T = {
      leads: { label: "Leads", cols: [["n", "Enquiry"], ["src", "Source"], ["st", "Status"], ["pri", "Priority"]], views: ["Qualification", "Nurturing", "Junk"], viewKey: "view",
        filters: [["src", "Source", ["All", "Website form", "Referral", "Campaign"]], ["st", "Status", ["All", "New", "Contacted", "Qualified"]]], sort: "pri", create: "Create lead", imp: true, adv: [["n", "Enquiry"], ["src", "Source"], ["st", "Status"]] },
      contacts: { label: "Contacts", cols: [["n", "Contact"], ["owner", "Owner"], ["life", "Lifecycle"], ["status", "Status"]],
        filters: [["owner", "Owner", ["All", "Sales rep 1", "Sales rep 2"]], ["life", "Lifecycle", ["All", "Prospect", "Customer"]], ["status", "Status", ["All", "Active", "Inactive"]]], create: "Create contact" },
      accounts: { label: "Accounts", cols: [["n", "Account"], ["seg", "Segment"], ["touch", "Activity"]], views: ["Warm", "Cold"], viewKey: "seg", allView: true,
        filters: [["touch", "Activity", ["All", "Touched", "Untouched"]]], create: "Create account" },
      deals: { label: "Deals", cols: [["n", "Deal"], ["owner", "Owner"], ["stage", "Stage"], ["health", "Health"], ["risk", "Risk indicator"]], views: ["Open", "Lost"], viewKey: "view",
        filters: [["owner", "Owner", ["All", "Sales rep 1", "Sales rep 2"]], ["stage", "Stage", ["All", "Qualified", "Proposal", "Negotiation"]]], create: "Create deal", forecast: true }
    };
    const rank = { High: 3, Medium: 2, Low: 1 };
    const state = {};
    Object.keys(T).forEach((k) => (state[k] = { view: T[k].views ? (T[k].allView ? "All" : T[k].views[0]) : null, f: {}, desc: true, adv: false, ak: "n", at: "", count: 0, mode: "List" }));

    root.innerHTML = `
      <div class="preview__bar">${UI.subtabs("p2-tabs", "Record types", Object.keys(T).map((k) => [k, T[k].label]))}${badge}</div>
      <div class="tools"><label class="search">${UI.icon.search}<span class="sr-only">Global search</span><input id="p2-q" type="search" placeholder="Search leads, contacts and accounts" autocomplete="off"></label></div>
      <div id="p2-results" class="results" hidden></div>
      <div id="p2-tabs-panel" role="tabpanel" aria-labelledby="p2-tabs-leads"></div>`;
    const main = $("#p2-tabs-panel", root);
    let type = "leads";

    function rows(k) {
      const t = T[k], s = state[k];
      let r = D[k].concat(s.extra || []);
      if (t.views && s.view !== "All") r = r.filter((x) => x[t.viewKey] === s.view);
      t.filters && t.filters.forEach(([f]) => { if (s.f[f] && s.f[f] !== "All") r = r.filter((x) => x[f] === s.f[f]); });
      if (s.adv && s.at) r = r.filter((x) => String(x[s.ak]).toLowerCase().includes(s.at.toLowerCase()));
      if (t.sort) r = r.slice().sort((a, b) => (rank[b[t.sort]] - rank[a[t.sort]]) * (s.desc ? 1 : -1));
      return r;
    }
    const fmt = (c, v) => (["st", "pri", "health", "touch"].includes(c) ? pill(v) : c === "seg" ? pill(v) : c === "n" ? `<b>${v}</b>` : v);

    function table() {
      const t = T[type], s = state[type];
      const out = $("#p2-table", main);
      if (t.forecast && s.mode === "Forecast") {
        const st = ["Qualified", "Proposal", "Negotiation"];
        const r = D.deals.filter((d) => d.view === "Open");
        const max = Math.max(...st.map((x) => r.filter((d) => d.stage === x).length));
        out.innerHTML = `<div class="forecast" role="img" aria-label="Forecast by stage, open deals only">` + st.map((x) => {
          const n = r.filter((d) => d.stage === x).length;
          return `<div class="row"><span>${x}</span><span class="track"><span class="fill" style="width:${(n / max) * 100}%"></span></span><b>${n} ${n === 1 ? "deal" : "deals"}</b></div>`;
        }).join("") + `<p class="meta">Lost deals are excluded from the forecast.</p></div>`;
        return;
      }
      out.innerHTML = tbl(t.label + " sample table", t.cols, rows(type), fmt);
    }

    function draw() {
      const t = T[type], s = state[type];
      main.innerHTML = `
        <div class="tools" style="margin-top:14px">
          ${t.views ? UI.btnGroup(t.label + " views", (t.allView ? [["All", "All"]] : []).concat(t.views.map((v) => [v, v])), s.view) : ""}
          ${t.forecast ? UI.btnGroup("Deals layout", [["List", "List"], ["Forecast", "Forecast"]], s.mode).replace('class="tools"', 'class="tools" id="p2-mode"') : ""}
        </div>
        <div class="tools" id="p2-filters" style="margin-top:10px">
          ${(t.filters || []).map(([f, l, o]) => sel("p2-f-" + f, l, o)).join("")}
          ${t.sort ? `<button type="button" class="fchip" id="p2-sort">Sort by priority: ${s.desc ? "high to low" : "low to high"}</button>` : ""}
          ${t.adv ? `<button type="button" class="fchip" id="p2-adv" aria-pressed="${s.adv}">Advanced search</button>` : ""}
          <button type="button" class="btn btn--primary btn--xs" id="p2-create">${t.create}</button>
          ${t.imp ? '<button type="button" class="btn btn--line btn--xs" id="p2-imp">Import leads</button>' : ""}
        </div>
        <div class="tools" id="p2-advrow" style="margin-top:10px" ${s.adv ? "" : "hidden"}>
          ${t.adv ? `<label class="field">Field<select id="p2-ak">${t.adv.map(([k, l]) => `<option value="${k}" ${k === s.ak ? "selected" : ""}>${l}</option>`).join("")}</select></label>
          <label class="field">Contains<input id="p2-at" type="text" value="${s.at}"></label>` : ""}
        </div>
        <div id="p2-table"></div><p class="note" id="p2-note" role="status"></p>`;
      table();
      (t.filters || []).forEach(([f]) => { const e = $("#p2-f-" + f, main); e.value = s.f[f] || "All"; e.addEventListener("change", () => { s.f[f] = e.value; table(); }); });
      const groups = $$(".tools", main);
      if (t.views) UI.pressGroup(groups[0], (v) => { s.view = v; table(); });
      if (t.forecast) UI.pressGroup($("#p2-mode", main), (v) => { s.mode = v; table(); });
      const note = (m) => { $("#p2-note", main).textContent = m; };
      const add = (n, extra) => {
        s.extra = (s.extra || []).concat([Object.assign({ n: "New sample " + t.label.toLowerCase().replace(/s$/, "") + " " + (++s.count) }, extra)]);
        table(); note("Added a sample row to the table. Nothing is saved.");
      };
      const base = { leads: { src: "Website form", st: "New", pri: "Medium", view: s.view }, contacts: { owner: "Sales rep 1", life: "Prospect", status: "Active" },
        accounts: { seg: s.view === "Cold" ? "Cold" : "Warm", touch: "Untouched" }, deals: { owner: "Sales rep 1", stage: "Qualified", health: "On track", risk: "None", view: "Open" } };
      $("#p2-create", main).addEventListener("click", () => add(null, base[type]));
      const imp = $("#p2-imp", main);
      if (imp) imp.addEventListener("click", () => { add(null, Object.assign({}, base.leads, { src: "Import" })); add(null, Object.assign({}, base.leads, { src: "Import" })); note("Imported two sample rows. Nothing is saved."); });
      const sort = $("#p2-sort", main);
      if (sort) sort.addEventListener("click", () => { s.desc = !s.desc; sort.textContent = "Sort by priority: " + (s.desc ? "high to low" : "low to high"); table(); });
      const adv = $("#p2-adv", main);
      if (adv) {
        adv.addEventListener("click", () => { s.adv = !s.adv; adv.setAttribute("aria-pressed", String(s.adv)); $("#p2-advrow", main).hidden = !s.adv; table(); });
        $("#p2-ak", main).addEventListener("change", (e) => { s.ak = e.target.value; table(); });
        $("#p2-at", main).addEventListener("input", (e) => { s.at = e.target.value; table(); });
      }
    }
    UI.tabs($("#p2-tabs", root), { onSelect: (i) => { type = Object.keys(T)[i]; main.setAttribute("aria-labelledby", "p2-tabs-" + type); draw(); } });

    const res = $("#p2-results", root);
    $("#p2-q", root).addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      res.hidden = !q;
      main.hidden = !!q;
      if (!q) return;
      let total = 0;
      const html = ["leads", "contacts", "accounts"].map((k) => {
        const r = D[k].filter((x) => Object.values(x).join(" ").toLowerCase().includes(q));
        total += r.length;
        return r.length ? `<h4>${T[k].label} (${r.length})</h4>` + tbl(T[k].label + " search results", T[k].cols, r, fmt) : "";
      }).join("");
      res.innerHTML = (total ? html : "<p class=\"note\">No matching sample records.</p>");
      UI.say(total + " sample results");
    });
  })();

  /* ---------- 3. What happens next? ---------- */
  (function () {
    const root = $("#pv-3");
    const TODAY = 2;
    const di = (d) => UI.DAYS.findIndex((x) => x.key === d);
    const TASKS = [
      { t: "Send course details", day: "Mon", owner: "Sales rep", pri: "High", prog: "Not started", rel: "Sample enquiry A" },
      { t: "Update lead status", day: "Mon", owner: "Sales rep", pri: "Low", prog: "Done", rel: "Sample enquiry B" },
      { t: "Confirm demo attendance", day: "Tue", owner: "Sales rep", pri: "Medium", prog: "In progress", rel: "Sample enquiry C" },
      { t: "Share fee structure", day: "Wed", owner: "Sales rep", pri: "Medium", prog: "In progress", rel: "Sample account A" },
      { t: "Follow-up call", day: "Thu", owner: "Sales rep", pri: "High", prog: "Not started", rel: "Sample enquiry" }
    ].map((x) => Object.assign(x, { overdue: di(x.day) < TODAY && x.prog !== "Done" }));
    const MEET = [
      { t: "Demo walkthrough", day: "Tue", host: "Sales rep", venue: "Video call", start: "10:00", end: "10:45" },
      { t: "Centre visit", day: "Thu", host: "Sales rep", venue: "Centre office", start: "14:00", end: "14:30" },
      { t: "Pipeline review", day: "Fri", host: "Sales manager", venue: "Meeting room", start: "11:00", end: "11:30" }
    ];
    const CALLS = [
      { day: "Mon", dir: "Outbound", rel: "Sample enquiry A", dur: "4 min", outcome: "Interested", status: "Completed", rec: true },
      { day: "Tue", dir: "Inbound", rel: "Sample enquiry C", dur: "2 min", outcome: "Question answered", status: "Completed", rec: true },
      { day: "Wed", dir: "Missed", rel: "Sample enquiry D", dur: "0 min", outcome: "No answer", status: "Missed", rec: false },
      { day: "Wed", dir: "Outbound", rel: "Sample enquiry B", dur: "1 min", outcome: "Call back later", status: "Completed", rec: true }
    ];
    const KEYS = [["cal", "Calendar"], ["tasks", "Tasks"], ["meet", "Meetings"], ["calls", "Calls"], ["rec", "Recordings"]];
    root.innerHTML = `<div class="preview__bar">${UI.subtabs("p3-tabs", "Planning views", KEYS)}${badge}</div><div id="p3-tabs-panel" role="tabpanel" aria-labelledby="p3-tabs-cal"></div>`;
    const body = $("#p3-tabs-panel", root);
    const dayItems = (d) => ({ tasks: TASKS.filter((x) => x.day === d), meet: MEET.filter((x) => x.day === d), calls: CALLS.filter((x) => x.day === d) });

    const views = {
      cal() {
        body.innerHTML = `<div id="p3-cal"></div><div class="agenda fade-swap" id="p3-agenda" aria-live="polite"></div>`;
        const ag = $("#p3-agenda", body);
        const show = (d) => {
          const it = dayItems(d.key);
          const rows = [].concat(
            it.tasks.map((x) => `<li><span class="ti"><b>${x.t}</b><span>${x.rel} · Owner: ${x.owner}</span></span><span>${pill("Task")}${x.overdue ? " " + pill("Overdue") : ""}</span></li>`),
            it.meet.map((x) => `<li><span class="ti"><b>${x.t}</b><span>${x.start} to ${x.end} · ${x.venue} · Host: ${x.host}</span></span>${pill("Meeting")}</li>`),
            it.calls.map((x) => `<li><span class="ti"><b>${x.dir} call</b><span>${x.rel} · ${x.dur} · ${x.outcome}</span></span>${pill(x.status)}</li>`));
          return `<h4 style="font-size:13px;letter-spacing:.08em">${d.name}${d.today ? " (today)" : ""}</h4>` +
            (rows.length ? `<ul>${rows.join("")}</ul>` : '<p class="agenda__empty">Nothing planned for this day.</p>');
        };
        const cal = UI.calendar($("#p3-cal", body), {
          selected: "Wed", label: "Shared calendar, choose a day",
          renderCell: (d) => { const i = dayItems(d.key); const n = i.tasks.length + i.meet.length + i.calls.length;
            return `<span class="count">${n} ${n === 1 ? "item" : "items"}</span><span>${i.tasks.length} task${i.tasks.length === 1 ? "" : "s"}</span><span>${i.meet.length} meeting${i.meet.length === 1 ? "" : "s"}</span><span>${i.calls.length} call${i.calls.length === 1 ? "" : "s"}</span>`; },
          aria: (d) => { const i = dayItems(d.key); return `${d.name}: ${i.tasks.length} tasks, ${i.meet.length} meetings, ${i.calls.length} calls`; },
          onSelect: (d) => { cal.select(d.key, true); UI.swap(ag, show(d)); }
        });
        ag.innerHTML = show(UI.DAYS[TODAY]);
      },
      tasks() {
        body.innerHTML = UI.btnGroup("Task filter", [["all", "All tasks"], ["over", "Overdue"]], "all") + '<div id="p3-t"></div>';
        const draw = (f) => {
          const r = TASKS.filter((x) => f === "all" || x.overdue);
          $("#p3-t", body).innerHTML = tbl("Tasks", [["t", "Task"], ["owner", "Owner"], ["due", "Due"], ["pri", "Priority"], ["prog", "Progress"], ["rel", "Related record"]],
            r.map((x) => Object.assign({ due: x.overdue ? "Overdue" : x.day }, x)), (c, v) => (c === "due" ? (v === "Overdue" ? pill("Overdue") : v) : c === "pri" || c === "prog" ? pill(v) : c === "t" ? `<b>${v}</b>` : v));
        };
        draw("all"); UI.pressGroup(body, draw);
      },
      meet() {
        body.innerHTML = '<div style="margin-top:6px"></div>' + tbl("Meetings", [["t", "Meeting"], ["host", "Host"], ["venue", "Venue"], ["day", "Day"], ["start", "Start"], ["end", "End"]], MEET, (c, v) => (c === "t" ? `<b>${v}</b>` : v));
      },
      calls() {
        body.innerHTML = UI.btnGroup("Call filter", [["all", "All calls"], ["Inbound", "Inbound"], ["Outbound", "Outbound"], ["Missed", "Missed"]], "all") + '<div id="p3-c"></div>';
        const draw = (f) => {
          $("#p3-c", body).innerHTML = tbl("Call log", [["dir", "Type"], ["day", "Day"], ["rel", "Related record"], ["dur", "Duration"], ["outcome", "Outcome"], ["status", "Status"]],
            CALLS.filter((x) => f === "all" || x.dir === f), (c, v) => (c === "dir" || c === "status" ? pill(v) : v));
        };
        draw("all"); UI.pressGroup(body, draw);
      },
      rec() {
        const r = CALLS.filter((x) => x.rec);
        body.innerHTML = `<ul class="list" style="margin-top:6px">${r.map((x, i) =>
          `<li><span class="ti"><b>${x.dir} call · ${x.rel}</b><span>${x.day} · ${x.dur} · ${x.outcome}</span></span>
           <span style="display:flex;gap:10px;align-items:center"><span class="meta" data-s="${i}">Recording available</span><button type="button" class="fchip" data-p="${i}" aria-pressed="false">Play sample</button></span></li>`).join("")}</ul>
          <p class="note">The recordings list is a preview. No audio plays in this demo.</p>`;
        $$("[data-p]", body).forEach((b) => b.addEventListener("click", () => {
          const on = b.getAttribute("aria-pressed") !== "true";
          $$("[data-p]", body).forEach((o) => { o.setAttribute("aria-pressed", "false"); o.textContent = "Play sample"; $(`[data-s="${o.dataset.p}"]`, body).textContent = "Recording available"; });
          if (on) { b.setAttribute("aria-pressed", "true"); b.textContent = "Stop sample"; $(`[data-s="${b.dataset.p}"]`, body).textContent = "Sample playing (no audio)"; }
        }));
      }
    };
    UI.tabs($("#p3-tabs", root), { onSelect: (i) => { views[KEYS[i][0]](); body.setAttribute("aria-labelledby", "p3-tabs-" + KEYS[i][0]); } });
  })();
})();

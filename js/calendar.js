/* Reusable week calendar. Days are toggle buttons; the selected day is highlighted.
   Used in the hero sequence and in the "What happens next?" tour preview. */
(function () {
  UI.DAYS = [
    { key: "Mon", name: "Monday" },
    { key: "Tue", name: "Tuesday" },
    { key: "Wed", name: "Wednesday", today: true },
    { key: "Thu", name: "Thursday" },
    { key: "Fri", name: "Friday" }
  ];

  UI.calendar = function (root, opts) {
    const days = opts.days || UI.DAYS;
    root.classList.add("cal");
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", opts.label || "Week calendar");
    root.innerHTML = days.map((d) =>
      `<button type="button" class="cal__day" data-day="${d.key}" aria-pressed="false">
         <span class="dn">${d.key}</span>${d.today ? '<span class="today">Today</span>' : ""}
         <span class="cell"></span></button>`).join("");
    const btns = UI.$$(".cal__day", root);
    let sel = null;
    const cell = (k) => UI.$(`[data-day="${k}"] .cell`, root);

    function refresh() {
      if (!opts.renderCell) return;
      days.forEach((d) => { cell(d.key).innerHTML = opts.renderCell(d); });
      btns.forEach((b) => {
        const d = days.find((x) => x.key === b.dataset.day);
        if (opts.aria) b.setAttribute("aria-label", opts.aria(d));
      });
    }
    function select(k, silent) {
      sel = k;
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.day === k)));
      if (!silent && opts.onSelect) opts.onSelect(days.find((d) => d.key === k));
    }
    btns.forEach((b) => b.addEventListener("click", () => select(b.dataset.day)));
    refresh();
    if (opts.selected) select(opts.selected, true);
    return { select, refresh, cell, get selected() { return sel; } };
  };
})();

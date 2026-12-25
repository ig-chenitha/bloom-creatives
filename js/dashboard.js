/* Search, status folders and the "At a glance" panel. Reads only what the page already shows. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dash = $(".dash");
  if (!dash) return;
  if (new URLSearchParams(location.search).get("embedded") === "admin") {
    document.body.classList.add("is-embedded");
    const heading = $(".projects-heading", dash);
    if (heading) { $(".eyebrow", heading).textContent = "ALL CLIENT WORK"; $("h2", heading).textContent = "All projects"; }
  }
  const search = $(".dash-search", dash);
  let status = "";
  const groups = { active: ["pending", "in progress", "on hold"], review: ["review"], completed: ["completed"] };

  function filter() {
    const q = search.value.trim().toLowerCase();
    $$(".admin-feedback-card, .project-card", dash).forEach(card => {
      const state = $(".status", card)?.textContent.trim().toLowerCase();
      const show = card.textContent.toLowerCase().includes(q) && (!status || groups[status].includes(state));
      card.classList.toggle("dash-off", !show);
    });
  }
  function meter(id, value, max) {
    const node = $("#" + id);
    if (!node) return;
    const percent = max > 0 ? Math.round((value / max) * 100) : null;
    const text = percent === null ? "—" : percent + "%";
    if ($("strong", node).textContent !== text) $("strong", node).textContent = text;
    $("b", node).style.width = (percent || 0) + "%";
  }
  const num = id => Number($("#" + id)?.textContent) || 0;

  function update() {
    if ($("#m-read")) {
      meter("m-read", num("stat-enquiries") - num("stat-unread"), num("stat-enquiries"));
      meter("m-approved", num("stat-feedback") - num("stat-pending"), num("stat-feedback"));
      meter("m-active", num("stat-active-projects"), num("stat-projects"));
    } else {
      const cards = $$(".project-card", dash);
      const progress = cards.map(c => parseInt($(".progress-label span:last-child", c)?.textContent, 10) || 0);
      meter("m-progress", progress.reduce((a, b) => a + b, 0), cards.length * 100);
      meter("m-done", num("complete-count"), cards.length);
      const due = cards.filter(c => $(".status", c)?.textContent.trim() !== "Completed")
        .map(c => c.textContent.match(/Due: (\d{4}-\d{2}-\d{2})/)?.[1]).filter(Boolean).sort()[0] || "—";
      if ($("#i-due").textContent !== due) $("#i-due").textContent = due;
      const files = String($$(".project-file", dash).length);
      if ($("#i-files").textContent !== files) $("#i-files").textContent = files;
    }
    filter();
  }
  search.addEventListener("input", filter);
  $$(".dash-folder[data-status]", dash).forEach(button => button.addEventListener("click", () => {
    status = status === button.dataset.status ? "" : button.dataset.status;
    $$(".dash-folder[data-status]", dash).forEach(b => b.classList.toggle("active", b.dataset.status === status));
    filter();
  }));
  new MutationObserver(update).observe($(".dash-main", dash), { childList: true, subtree: true, characterData: true });
  update();
})();

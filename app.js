// All work: redesigned around "what needs me first?"
const WEEK = 7;          // "soon" window in days
const CAP = 20;          // rows shown per group before "Show more"
const DAY = 86400000;

const STATUS = { todo: "To do", in_progress: "In progress", client_review: "Client review", blocked: "Blocked", done: "Done" };
const PRIORITY = { low: 0, normal: 1, high: 2, urgent: 3 };

const GROUPS = [
  { key: "overdue", title: "Overdue", hint: "Past the due date, most late first" },
  { key: "blocked", title: "Blocked", hint: "Stuck and not yet late, highest priority first" },
  { key: "week", title: "Due in the next 7 days", hint: "Soonest first" },
  { key: "later", title: "Later", hint: "Due after next week" },
  { key: "done", title: "Done", hint: "Finished work" },
];
// 
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const S = {
  raw: null, people: {}, clients: [],
  state: "normal",            // normal | empty | heavy
  focus: null,                // overdue | blocked | week | review
  f: { q: "", client: "", owner: "", type: "", status: "" },
  open: { done: false },      // group open/closed overrides
  expanded: {},               // groups showing every row
  today: 0,
};

// ---------- dates ----------
const toTime = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Date.UTC(y, m - 1, d); };
const fromTime = (t) => new Date(t).toISOString().slice(0, 10);
const fmtDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtLong = (t) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

// ---------- data ----------
async function load() {
  const [w, p] = await Promise.all([
    fetch("data/work-items.json").then((r) => r.json()),
    fetch("data/people-and-clients.json").then((r) => r.json()).catch(() => ({})),
  ]);
  S.raw = w;
  S.today = toTime(w.today);
  normalisePeople(p);
}

// The people/clients file shape isn't assumed: handle arrays or objects.
function normalisePeople(p) {
  const people = {};
  const pv = p.people || p.owners || p.team || {};
  if (Array.isArray(pv)) pv.forEach((x) => { const k = x.initials || x.id; if (k) people[k] = x.name || x.fullName || k; });
  else Object.entries(pv).forEach(([k, v]) => { people[k] = typeof v === "string" ? v : v?.name || k; });
  S.people = people;
}

function itemsForState() {
  const base = S.raw.items;
  if (S.state === "empty") return [];
  if (S.state === "heavy") {
    const out = [...base];
    for (let n = 1; n < 5; n++) base.forEach((it) => out.push({ ...it, id: `${it.id}-${n + 1}`, due: fromTime(toTime(it.due) + ((n * 3) % 11 - 4) * DAY) }));
    return out;
  }
  return base;
}

function category(it) {
  if (it.status === "done") return "done";
  const d = toTime(it.due) - S.today;
  if (d < 0) return "overdue";
  if (it.status === "blocked") return "blocked";
  if (d <= WEEK * DAY) return "week";
  return "later";
}
const daysLate = (it) => Math.round((S.today - toTime(it.due)) / DAY);
const daysLeft = (it) => Math.round((toTime(it.due) - S.today) / DAY);

function sorter(cat) {
  const due = (a, b) => toTime(a.due) - toTime(b.due);
  const prio = (a, b) => PRIORITY[b.priority] - PRIORITY[a.priority];
  if (cat === "overdue") return (a, b) => due(a, b) || prio(a, b);
  if (cat === "blocked") return (a, b) => prio(a, b) || due(a, b);
  if (cat === "done") return (a, b) => -due(a, b);
  return (a, b) => due(a, b) || prio(a, b);
}

// ---------- filtering ----------
function matches(it, skipFocus) {
  const f = S.f;
  if (f.client && it.client !== f.client) return false;
  if (f.owner && !(it.owners || []).includes(f.owner)) return false;
  if (f.type && it.type !== f.type) return false;
  if (f.status && it.status !== f.status) return false;
  if (f.q) { const q = f.q.toLowerCase(); if (!`${it.title} ${it.id} ${it.brand}`.toLowerCase().includes(q)) return false; }
  if (!skipFocus && S.focus) {
    const c = category(it);
    if (S.focus === "overdue" && c !== "overdue") return false;
    if (S.focus === "blocked" && it.status !== "blocked") return false;
    if (S.focus === "week" && c !== "week") return false;
    if (S.focus === "review" && it.status !== "client_review") return false;
  }
  return true;
}

// ---------- render ----------
function render() {
  const all = itemsForState();
  renderControls(all);
  const scoped = all.filter((it) => matches(it, true));
  renderSummary(scoped);
  const shown = all.filter((it) => matches(it, false));

  const clients = new Set(all.map((i) => i.client));
  $("subtitle").textContent = all.length
    ? `As of ${fmtLong(S.today)}. ${plural(all.length, "job")} across ${plural(clients.size, "client")}.`
    : `As of ${fmtLong(S.today)}.`;
  const filtered = S.focus || Object.values(S.f).some(Boolean);
  $("f-clear").hidden = !filtered;
  $("result-count").textContent = all.length ? `Showing ${shown.length} of ${all.length} jobs` : "";

  const host = $("groups");
  if (!all.length) {
    host.innerHTML = `<div class="empty"><h2>No work yet</h2><p>When jobs are added to the tracker, the late and blocked ones will show up here first.</p></div>`;
    return;
  }
  if (!shown.length) {
    host.innerHTML = `<div class="empty"><h2>No jobs match these filters</h2><p>Try removing a filter to see more work.</p><button class="more" id="empty-clear" type="button">Clear filters</button></div>`;
    $("empty-clear").onclick = clearFilters;
    return;
  }

  const buckets = Object.fromEntries(GROUPS.map((g) => [g.key, []]));
  shown.forEach((it) => buckets[category(it)].push(it));
  host.innerHTML = GROUPS.map((g) => {
    const list = buckets[g.key].sort(sorter(g.key));
    if (!list.length) return "";
    const isOpen = S.open[g.key] ?? g.key !== "done";
    const cap = S.expanded[g.key] ? list.length : CAP;
    const rows = isOpen ? list.slice(0, cap).map(rowHTML).join("") : "";
    const more = isOpen && list.length > cap
      ? `<button class="more" type="button" data-more="${g.key}">Show ${list.length - cap} more</button>` : "";
    return `<section class="group ${g.key}">
      <button class="group-head" type="button" data-toggle="${g.key}" aria-expanded="${isOpen}">
        <span class="chev" aria-hidden="true">${isOpen ? "▾" : "▸"}</span>
        <h2>${g.title}</h2><span class="count">${list.length}</span><span class="hint">${g.hint}</span>
      </button>
      <ul class="rows">${rows}</ul>${more}
    </section>`;
  }).join("");
}

function dueText(it, cat) {
  if (cat === "done") return { big: "Done", small: `Was due ${fmtDate(toTime(it.due))}` };
  if (cat === "overdue") { const n = daysLate(it); return { big: `${plural(n, "day")} late`, small: `Due ${fmtDate(toTime(it.due))}` }; }
  const n = daysLeft(it);
  const big = n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : `In ${n} days`;
  return { big, small: fmtDate(toTime(it.due)) };
}

function rowHTML(it) {
  const cat = category(it);
  const due = dueText(it, cat);
  const owners = (it.owners || []).length
    ? it.owners.map((o) => `<span class="av" title="${esc(S.people[o] || o)}">${esc(o)}</span>`).join("")
    : `<span class="av none" title="No owner">–</span>`;
  const prio = it.priority === "urgent" || it.priority === "high"
    ? `<span class="chip ${it.priority}">${it.priority === "urgent" ? "Urgent" : "High"}</span>`
    : `<span class="prio-quiet">${it.priority === "low" ? "Low" : "Normal"}</span>`;
  return `<li class="row ${cat}">
    <div class="due"><strong>${due.big}</strong><span>${due.small}</span></div>
    <div><p class="title">${esc(it.title)}</p>
      <p class="meta"><span>${esc(it.client)}</span><span>${esc(it.brand)}</span><span>${esc(it.type)}</span><span class="id">${esc(it.id)}</span></p></div>
    <div class="tags"><span class="chip ${it.status}">${STATUS[it.status] || esc(it.status)}</span>${prio}</div>
    <div class="owners" aria-label="Owners">${owners}</div>
  </li>`;
}

function renderSummary(scoped) {
  const cnt = { overdue: 0, blocked: 0, week: 0, review: 0 };
  let oldest = 0;
  scoped.forEach((it) => {
    const c = category(it);
    if (c === "overdue") { cnt.overdue++; oldest = Math.max(oldest, daysLate(it)); }
    if (it.status === "blocked") cnt.blocked++;
    if (c === "week") cnt.week++;
    if (it.status === "client_review") cnt.review++;
  });
  const cards = [
    ["overdue", "late", "Overdue", cnt.overdue ? `Oldest is ${plural(oldest, "day")} late` : "Nothing late"],
    ["blocked", "block", "Blocked", "Waiting on something"],
    ["week", "week", "Due in 7 days", "Coming up"],
    ["review", "review", "In client review", "Waiting on the client"],
  ];
  $("summary").innerHTML = cards.map(([k, cls, lbl, sub]) =>
    `<button type="button" class="stat ${cls} ${cnt[k] ? "" : "zero"}" data-focus="${k}" aria-pressed="${S.focus === k}">
      <span class="num">${cnt[k]}</span><span class="lbl">${lbl}</span><span class="sub">${sub}</span></button>`).join("");
}

function fillSelect(el, label, values, current, labeler = (v) => v) {
  const opts = [...new Set(values)].sort();
  el.innerHTML = `<option value="">${label}</option>` + opts.map((v) => `<option value="${esc(v)}">${esc(labeler(v))}</option>`).join("");
  el.value = opts.includes(current) ? current : "";
}

let lastSig = "";
function renderControls(all) {
  const sig = S.state;
  if (sig === lastSig) { syncSeg(); return; }
  lastSig = sig;
  fillSelect($("f-client"), "All clients", all.map((i) => i.client), S.f.client);
  fillSelect($("f-owner"), "All owners", all.flatMap((i) => i.owners || []), S.f.owner, (o) => S.people[o] ? `${o} · ${S.people[o]}` : o);
  fillSelect($("f-type"), "All types", all.map((i) => i.type), S.f.type);
  fillSelect($("f-status"), "All statuses", all.map((i) => i.status), S.f.status, (s) => STATUS[s] || s);
  const counts = {};
  all.forEach((i) => { if (i.status !== "done") counts[i.client] = (counts[i.client] || 0) + 1; });
  $("client-links").innerHTML = [...new Set(all.map((i) => i.client))].sort().map((c) =>
    `<button class="nav-link ${S.f.client === c ? "is-active" : ""}" type="button" data-client="${esc(c)}">${esc(c)}<span class="n">${counts[c] || 0}</span></button>`).join("");
  syncSeg();
}
function syncSeg() {
  document.querySelectorAll(".seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.state === S.state)));
  document.querySelectorAll("[data-client]").forEach((b) => b.classList.toggle("is-active", b.dataset.client === S.f.client));
}

function clearFilters() {
  S.f = { q: "", client: "", owner: "", type: "", status: "" };
  S.focus = null;
  $("f-search").value = "";
  ["client", "owner", "type", "status"].forEach((k) => ($("f-" + k).value = ""));
  render();
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.focus) { S.focus = S.focus === t.dataset.focus ? null : t.dataset.focus; render(); }
  else if (t.dataset.toggle) { const k = t.dataset.toggle; const cur = S.open[k] ?? k !== "done"; S.open[k] = !cur; render(); }
  else if (t.dataset.more) { S.expanded[t.dataset.more] = true; render(); }
  else if (t.dataset.state) { S.state = t.dataset.state; S.expanded = {}; render(); }
  else if (t.dataset.client) { S.f.client = S.f.client === t.dataset.client ? "" : t.dataset.client; $("f-client").value = S.f.client; render(); }
  else if (t.id === "f-clear") clearFilters();
});
$("f-search").addEventListener("input", (e) => { S.f.q = e.target.value.trim(); render(); });
["client", "owner", "type", "status"].forEach((k) => $("f-" + k).addEventListener("change", (e) => { S.f[k] = e.target.value; render(); }));

// ---------- theme ----------
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $("theme-btn").textContent = t === "dark" ? "Light" : "Dark";
  $("theme-btn").setAttribute("aria-label", `Switch to ${t === "dark" ? "light" : "dark"} theme`);
  try { localStorage.setItem("theme", t); } catch {}
}
let saved = null;
try { saved = localStorage.getItem("theme"); } catch {}
setTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
$("theme-btn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

// ---------- start ----------
load().then(render).catch((err) => {
  $("groups").innerHTML = `<div class="empty"><h2>Couldn't load the work data</h2><p>Run the page from a local server (python3 -m http.server 8000) so it can read data/work-items.json.</p></div>`;
  console.error(err);
});
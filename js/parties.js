/* The page of the party groups: the list of all parties, by group, for all elections or for one.
   The address can name an election: parties.html#na_pr_2024 */
(function () {
  "use strict";
  const { elections: E, parties: P } = window.PARTIES;
  const $ = id => document.getElementById(id);
  const el = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) if (attrs[k] != null) k.startsWith("on") ? e.addEventListener(k.slice(2), attrs[k]) : e.setAttribute(k, attrs[k]);
    kids.flat(3).forEach(c => { if (c != null) e.append(c); });
    return e;
  };
  const GROUPS = { cons: "Conservative parties", lib: "Liberal parties", prog: "Labor-left parties", third: "Third parties", other: "Other parties" };
  const TYPES = { na_pr: "National Assembly", pres: "President", local_pr: "Local" };
  const nb = (...t) => el("span", { class: "nb" }, ...t);
  const pct = v => v == null ? "withdrew" : v < .005 ? "under 0.01%" : v.toFixed(2) + "%";
  const person = w => w[0] + " (" + w[1] + ")";
  const norm = s => s.toLowerCase().replace(/[\s\-'’·.!,]/g, "");

  /* ---------- the choice ---------- */
  let at = -1, shut = new Set(["other"]);                      /* the election (-1: all), and the groups that are folded */
  const pick = $("e"), find = $("find");
  pick.append(el("option", { value: -1 }, "All 17 elections, 2002 to 2026"));
  Object.entries(TYPES).forEach(([k, name]) => pick.append(el("optgroup", { label: name },
    E.map((e, i) => [e, i]).filter(([e]) => e.type === k).reverse().map(([e, i]) => el("option", { value: i }, name + " " + e.year)))));

  /* ---------- the list ---------- */
  const cell = p => el("td", null, el("b", null, p.en), " ", nb("(" + p.ko + ")"), p.note ? el("small", null, p.note) : null);
  const top = p => Math.max(-1, ...p.runs.map(r => r.pct == null ? -1 : r.pct));
  function table(list) {
    if (at < 0) return el("table", { class: "all" }, el("thead", null, el("tr", null, el("th", null, "Party"), el("th", null, "Votes in the whole country"))),
      el("tbody", null, list.map(p => el("tr", null, cell(p), el("td", null, Object.entries(TYPES).map(([k, name]) => {
        const r = p.runs.filter(r => E[r.e].type === k); if (!r.length) return null;
        return el("div", { class: "runs" }, el("span", null, name), el("span", null, r.map((x, i) => [i ? " " : null, nb(E[x.e].year + " ", x.who ? person(x.who) + " " : null, el("b", null, pct(x.pct)), i < r.length - 1 ? "," : null)])));
      }))))));
    const pres = E[at].type === "pres";
    return el("table", null, el("thead", null, el("tr", null, el("th", null, "Party"), pres ? el("th", null, "Candidate") : null, el("th", { class: "n" }, "Votes"))),
      el("tbody", null, list.flatMap(p => p.runs.filter(r => r.e === at).map(r => [p, r])).sort((a, b) => (b[1].pct ?? -1) - (a[1].pct ?? -1))
        .map(([p, r]) => el("tr", null, cell(p), pres ? el("td", null, person(r.who)) : null, el("td", { class: "n" }, pct(r.pct))))));
  }
  function draw() {
    const s = norm(find.value), has = p => (at < 0 || p.runs.some(r => r.e === at)) &&
      (!s || norm(p.ko + "|" + p.en).includes(s) || p.runs.some(r => r.who && (at < 0 || r.e === at) && norm(r.who.join("|")).includes(s)));
    const shown = P.filter(has);
    $("groups").replaceChildren(...Object.keys(GROUPS).map(g => {
      const list = shown.filter(p => p.g === g).sort((a, b) => top(b) - top(a));
      if (!list.length && s) return null;
      const sum = P.flatMap(p => p.g === g ? p.runs : []).filter(r => r.e === at).reduce((t, r) => t + (r.pct || 0), 0);
      const n = list.flatMap(p => p.runs).filter(r => r.e === at).length, what = at >= 0 && E[at].type === "pres" ? ["candidate", "candidates"] : ["party", "parties"];
      return el("details", { class: "card group", "data-g": g, open: shut.has(g) && !s ? null : "", ontoggle: e => { if (!find.value) e.target.open ? shut.delete(g) : shut.add(g); } },
        el("summary", null, el("i", { "data-g": g }), el("span", { class: "t" }, GROUPS[g]), el("span", { class: "s" }, at < 0 || s ? "" : n + " " + what[n === 1 ? 0 : 1] + ", " + (sum ? pct(sum) : "0%") + " of the votes")),
        list.length ? table(list) : el("p", { class: "none" }, "No party of this group ran in this election."));
    }).filter(Boolean));
    $("count").textContent = !shown.length ? "We found no party or candidate with this name" + (at < 0 ? "." : " in this election.")
      : at < 0 ? "Click a group to open or fold it. The largest parties come first." : "Click a group to open or fold it.";
  }

  /* ---------- the address ---------- */
  const load = () => { at = E.findIndex(e => e.k === location.hash.slice(1)); pick.value = at; shut = new Set(at < 0 ? ["other"] : []); draw(); };
  pick.onchange = () => {
    at = +pick.value; shut = new Set(at < 0 ? ["other"] : []);
    try { history.replaceState(null, "", at < 0 ? location.pathname : "#" + E[at].k); } catch (e) { /* some browsers forbid this for files on disk */ }
    draw();
  };
  find.addEventListener("input", draw);
  window.addEventListener("hashchange", load);
  load();
  if (at >= 0) $("list").scrollIntoView();

  /* the map opens again as the visitor left it */
  let was = ""; try { was = sessionStorage.getItem("map") || ""; } catch (e) { /* no storage */ }
  document.querySelectorAll("a.back").forEach(a => { a.href = "index.html" + was; });
})();

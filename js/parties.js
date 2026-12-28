/* The page of the party groups: the list of all parties, by group, for all elections or for one.
   The address can name an election: parties.html#na_pr_2024 */
(function () {
  "use strict";
  const { elections: E, parties: P } = window.PARTIES, T = window.TEXT, W = T.parties;      /* W: the words of this page, from text_en.js or text_ko.js */
  const $ = id => document.getElementById(id);
  const el = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs || {}) if (attrs[k] != null) k.startsWith("on") ? e.addEventListener(k.slice(2), attrs[k]) : e.setAttribute(k, attrs[k]);
    kids.flat(3).forEach(c => { if (c != null) e.append(c); });
    return e;
  };
  const GROUPS = W.groups, TYPES = T.types;
  const nb = (...t) => el("span", { class: "nb" }, ...t);
  const pct = v => v == null ? W.withdrew : v < .005 ? W.tiny : v.toFixed(2) + "%";
  const person = W.person;
  const norm = s => s.toLowerCase().replace(/[\s\-'’·.!,]/g, "");

  /* ---------- the choice ---------- */
  let at = -1, shut = new Set(["other"]);                      /* the election (-1: all), and the groups that are folded */
  const pick = $("e"), find = $("find");
  pick.append(el("option", { value: -1 }, W.all));
  Object.entries(TYPES).forEach(([k, name]) => pick.append(el("optgroup", { label: name },
    E.map((e, i) => [e, i]).filter(([e]) => e.type === k).reverse().map(([e, i]) => el("option", { value: i }, T.election(name, T.year(e.year)))))));

  /* ---------- the list ---------- */
  const cell = p => el("td", null, T.brackets ? [el("b", null, p.en), " ", nb("(" + p.ko + ")")] : el("b", null, p.ko), p.note ? el("small", null, p.note) : null);
  const top = p => Math.max(-1, ...p.runs.map(r => r.pct == null ? -1 : r.pct));
  function table(list) {
    if (at < 0) return el("table", { class: "all" }, el("thead", null, el("tr", null, el("th", null, W.party), el("th", null, W.votesNation))),
      el("tbody", null, list.map(p => el("tr", null, cell(p), el("td", null, Object.entries(TYPES).map(([k, name]) => {
        const r = p.runs.filter(r => E[r.e].type === k); if (!r.length) return null;
        return el("div", { class: "runs" }, el("span", null, name), el("span", null, r.map((x, i) => [i ? " " : null, nb(T.year(E[x.e].year) + " ", x.who ? person(x.who) + " " : null, el("b", null, pct(x.pct)), i < r.length - 1 ? "," : null)])));
      }))))));
    const pres = E[at].type === "pres";
    return el("table", null, el("thead", null, el("tr", null, el("th", null, W.party), pres ? el("th", null, W.candidate) : null, el("th", { class: "n" }, W.votes))),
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
      const n = list.flatMap(p => p.runs).filter(r => r.e === at).length;
      return el("details", { class: "card group", "data-g": g, open: shut.has(g) && !s ? null : "", ontoggle: e => { if (!find.value) e.target.open ? shut.delete(g) : shut.add(g); } },
        el("summary", null, el("i", { "data-g": g }), el("span", { class: "t" }, GROUPS[g]), el("span", { class: "s" }, at < 0 || s ? "" : W.sum(n, E[at].type === "pres", sum ? pct(sum) : "0%"))),
        list.length ? table(list) : el("p", { class: "none" }, W.nobody));
    }).filter(Boolean));
    $("count").textContent = !shown.length ? W.notFound(at >= 0) : W.hint(at >= 0);
    $("lang").href = $("lang").getAttribute("href").split("#")[0] + (at < 0 ? "" : "#" + E[at].k);         /* the button for the other language opens the same election there */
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

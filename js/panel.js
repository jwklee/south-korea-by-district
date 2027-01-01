/* The panel on the right: the name of the place, and five tabs. The summary has six numbers and the chart of the chosen measure.
   The three topics (votes, work, people) have their cards and the list of their measures, and the last tab lists all measures.
   A topic also shows the chart when the chosen measure belongs to it.
   Everything in it is about the chosen place, or about the whole country until someone chooses one.
   A visitor can choose a second place, whose numbers then stand next to those of the first one. */
(function () {
  "use strict";
  const { el, $, S, M, U } = App, T = window.TEXT;
  /* the employment rate has no number for the whole country, and none for 세종 since 2017: there, we show the jobs */
  const latest = m => App.lastIndex(m, S.u) === M[m].t.k.length - 1;
  const TILES = () => [latest("emp_rate") ? "emp_rate" : "jobs", "p_mfg", "wage_avg", "pop", "p_65"];
  const link = (text, u) => el("button", { type: "button", class: "link", onclick: () => { App.setPlace(u); App.reveal(u); } }, text);
  /* a title that names the chosen place, such as "Votes in 거제시 (Geoje-si) by party group" */
  const title = ([before, after]) => el("h2", null, before, S.u === "00" ? App.inText("00") : App.name(S.u).split(" ").flatMap((w, i) => [i ? " " : null, el("span", { class: "nb" }, w)]), after);
  const beside = c => c ? el("small", null, el("span", { class: S.v ? null : "nb" }, c.name), " ", el("span", { class: "nb" }, c.text)) : null;
  /* a click in a lower card changes the chart, which may be out of sight above it */
  const showChart = (m, i, from) => {
    App.wide(null); App.setMeasure(m, i, from);
    $("p-chart").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  /* a link to the page that lists the parties of each group, opened at the election that the visitor looks at */
  const partyLink = i => el("p", null, el("a", { href: "parties.html#" + M.pct_cons.t.k[i], class: "to-parties" }, T.partyLink));
  document.addEventListener("click", e => {                                   /* so that "Back to the map" on that page brings the visitor back to the same view */
    if (e.target.closest('a[href^="parties.html"]')) try { sessionStorage.setItem("map", location.hash); } catch (x) { /* no storage */ }
  });

  const file = u => u === "00" ? "whole-country" : U[u].en.replace(/[^A-Za-z]+/g, "-") + "-" + u;          /* a place in the name of a file: Geoje-si-48310 */
  const files = () => file(S.u) + (S.v ? "_" + file(S.v) : "");
  const source = (m, get) => el("p", { class: "get" }, T.source(App.source(m)), App.download(get));

  /* ---------- name, and the second place ---------- */
  let asking = false;                                                       /* the search box for the second place is open */
  function versus() {
    if (S.u === "00") return null;
    const ask = on => { asking = on; head(); const b = $(on ? "q2" : "vs"); if (b) b.focus(); };
    if (asking) {
      const q = el("input", { id: "q2", type: "search", placeholder: T.comparePlaceholder, autocomplete: "off", spellcheck: "false", role: "combobox", "aria-expanded": "false", "aria-controls": "hits2", "aria-autocomplete": "list" });
      const hits = el("ul", { id: "hits2", class: "hits", role: "listbox", "aria-label": T.comparePlaces, hidden: true });
      App.finder(q, hits, u => { asking = false; App.setSecond(u); head(); $("vs").focus(); }, () => S.u);
      return el("div", { class: "versus" }, el("label", { for: "q2" }, T.compareWith), el("div", { class: "search" }, q, hits), el("button", { type: "button", class: "link", onclick: () => ask(false) }, T.cancel));
    }
    if (!S.v) return el("div", { class: "versus" }, el("button", { type: "button", id: "vs", class: "pill small", onclick: () => ask(true) }, T.compare));
    return el("div", { class: "versus" }, el("span", null, T.comparedWith), el("span", { class: "second" }, App.key(App.SECOND), App.long(S.v)),
      el("button", { type: "button", id: "vs", class: "link", onclick: () => ask(true) }, T.change), el("button", { type: "button", class: "link", onclick: () => { App.setSecond(null); $("vs").focus(); } }, T.remove));
  }
  function head() {
    const p = U[S.u], crumb = el("nav", { class: "crumb", "aria-label": T.whereIs });
    if (p.level !== "nation") {
      crumb.append(link(App.name("00"), "00"), el("span", { "aria-hidden": "true" }, "/"));
      if (p.level === "sigungu" && p.id !== "36110") crumb.append(link(App.name(p.p), p.p), el("span", { "aria-hidden": "true" }, "/"));
      crumb.append(el("span", null, p.level === "province" ? (p.id === "36" ? T.province : T.provinceOf(App.districts.filter(d => d.p === p.id).length)) : p.kind));
    }
    $("p-head").replaceChildren(...[p.level === "nation" ? null : crumb,
      el("h2", { class: "place" }, p.level === "nation" ? App.name("00") : T.brackets ? [p.ko, " ", el("small", null, "(" + p.en + ")")] : p.ko),
      p.level === "nation" ? el("p", { class: "hint" }, T.hint) : versus()].filter(Boolean));
  }

  /* number and unit apart, so that the unit can be small */
  const big = (m, v) => {
    const q = M[m]; if (v == null) return [T.noNumber];
    return q.suffix && q.suffix !== "%" ? [App.num(v, q.dec), T.gap, el("small", null, q.suffix)] : [App.fmt(m, v)];
  };
  const signed = (v, dec) => (v > 0 ? "+" : "") + App.num(v, dec);

  /* ---------- the tabs ---------- */
  const CARDS_OF = { sum: ["tiles", "chart"], votes: ["votes", "win", "browse"], work: ["browse", "occ"], people: ["browse", "age"], all: ["browse"] };
  const shown = () => (S.tab === App.topic(S.m) ? ["chart"] : []).concat(CARDS_OF[S.tab]);
  /* when a visitor has scrolled down, a new tab starts at its top, just below the name of the place */
  const toTop = () => {
    const panel = $("panel"), inside = getComputedStyle(panel).overflowY === "auto", box = inside ? panel : document.scrollingElement;
    const y = $("p-tabs").previousElementSibling.getBoundingClientRect().bottom - (inside ? panel.getBoundingClientRect().top : 0);
    if (y < 0) box.scrollTop += y;
  };
  function tabs() {
    const box = $("p-tabs"), keep = box.contains(document.activeElement);
    box.replaceChildren(...App.TABS.map(t => el("button", { type: "button", "aria-pressed": String(t === S.tab), onclick: () => { App.setTab(t); toTop(); } }, T.tabs[t][0], T.tabs[t][1] ? el("span", { class: "rest" }, T.tabs[t][1]) : null)));
    if (keep) box.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }

  /* ---------- six numbers ---------- */
  /* the party group with the most votes in the last election, and the votes for all five groups as one bar */
  function lastElection() {
    const m = "first_vote", t = M[m].t, i = t.k.length - 1, f = App.first(m, S.u, i), g = S.v && App.first(m, S.v, i);
    return el("button", { type: "button", class: "tile", "aria-pressed": String(S.m === m), onclick: () => App.setMeasure(m, i, null, true) },
      el("span", { class: "l" }, T.firstTile(t.l[i])), el("span", { class: "v words" }, App.group(f.m)),
      el("span", { class: "s" }, App.fmt(f.m, f.v) + (g ? ", " + App.called(S.v) + " " + T.shortGroup(M[g.m].tile) + " " + App.fmt(g.m, g.v) : "")),
      el("span", { class: "split", "aria-hidden": "true" }, App.BLOCS.map(b => el("i", { style: `flex-grow:${App.value(b, S.u, i)};background:${App.LINE[b]}` }))));
  }
  function tiles() {
    $("p-tiles").replaceChildren(lastElection(), ...TILES().map(m => {
      const q = M[m], i = App.lastIndex(m, S.u), v = i < 0 ? null : App.value(m, S.u, i);
      let sub = "";
      if (v != null && S.v) sub = App.compare(m, i);
      else if (v != null && q.suffix === "" && q.dec === 0) {                     /* counts: change over ten years */
        const j = q.t.x.indexOf(q.t.x[i] - 10), w = j < 0 ? null : App.value(m, S.u, j);
        if (w) sub = T.since(signed(100 * (v / w - 1), 1) + "%", q.t.l[j]);
      } else if (v != null && S.u !== "00") sub = App.compare(m, i);
      else if (v != null) sub = (q.t.l[0]) + ": " + App.num(App.value(m, "00", 0), q.dec) + (q.suffix === "%" ? "%" : "");
      return el("button", { type: "button", class: "tile", "aria-pressed": String(S.m === m), onclick: () => App.setMeasure(m, undefined, undefined, true) },
        el("span", { class: "l" }, q.tile + (i < 0 ? "" : ", " + q.t.l[i])), el("span", { class: "v" }, big(m, v)), el("span", { class: "s" }, sub ? sub.name ? sub.name + " " + sub.text : sub : "\u00a0"), App.spark(m, S.u));
    }));
  }

  /* ---------- table of a chart ---------- */
  const table = (labels, cols, fmt) => el("div", { class: "scroll" }, el("table", null,
    el("thead", null, el("tr", null, el("th", null, ""), cols.map(c => el("th", { class: "n" }, c.name.split(" ").flatMap((w, i) => [i ? " " : null, el("span", { class: "nb" }, w)]))))),
    el("tbody", null, labels.map((l, i) => el("tr", null, el("td", null, T.rowName(l)), cols.map(c => el("td", { class: "n" }, c.y[i] == null ? "\u2013" : fmt(c.y[i]) + (c.note && c.note(i) ? " *" : ""))))).reverse())));
  const toggle = id => el("button", { type: "button", class: "pill small", onclick: () => { S.table[id] = !S.table[id]; ({ chart, votes, win, age, occ })[id](); const b = $("p-" + id).querySelector(".chead .pill"); if (b) b.focus({ preventScroll: true }); } }, S.table[id] ? T.asChart : T.asTable);
  /* the button that enlarges a card, and in the large view the button back to the map. It has an icon, because the titles need the space. */
  const arrows = () => el("svg", { viewBox: "0 0 16 16", width: 14, height: 14, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, el("path", { d: "M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" }));
  let scrolled = 0;                                                         /* how far down the panel was before a card was enlarged */
  const enlarge = id => S.large === id ? el("button", { type: "button", class: "pill small enlarge", onclick: () => App.wide(null) }, T.ask.narrow)
    : el("button", { type: "button", class: "pill small enlarge icon", title: T.ask.enlarge, "aria-label": T.ask.enlarge, onclick: () => { scrolled = $("panel").scrollTop; App.wide(id); $("panel").scrollTop = 0; } }, arrows());
  const buttons = (id, table) => el("div", { class: "tools" }, table ? toggle(id) : null, enlarge(id));
  /* the height of a chart in the large view: what the window has left below the title and above the notes */
  const tall = (id, h) => S.large === id ? Math.max(260, Math.min(640, innerHeight - 440)) : h;
  /* two places: below each other, and next to each other in the large view */
  const sides = l => el("div", { class: l.length > 1 ? "sides" : null }, l.map(x => el("div", null, x)));

  const typeTabs = () => el("div", { class: "tabs", role: "group", "aria-label": T.kindOfElection }, Object.entries(App.TYPES).map(([k, n]) =>
    el("button", { type: "button", "aria-pressed": String(S.vote === k), onclick: () => App.setVote(k) }, n)));

  const partial = (m, u) => m === "apt_index" ? "" : U[u].level === "province" ? T.partialProvince : T.partialDistrict;

  /* what we say about place u above the chart: its number, how much it changed, and its rank */
  function sentence(m, u, i, from) {
    const v = App.value(m, u, i), bits = [el("b", null, big(m, v)), el("span", null, T.at(App.when(m, i)))];
    const d = from == null ? null : App.change(m, u, from, i);
    if (d != null) bits.push(el("span", { class: "nb" }, T.since(App.fmtChange(m, d), App.short(m, from))));
    if (U[u].level === "sigungu" && v != null && m !== "apt_index") {
      const all = App.districts.map(d => App.value(m, d.id, i)).filter(x => x != null), r = 1 + all.filter(x => x > v).length;
      bits.push(el("span", null, T.rank(r, all.length, App.isCount(m))));
    }
    return bits;
  }
  const secondLine = bits => el("p", { class: "big two" }, el("span", { class: "who" }, App.key(App.SECOND), App.called(S.v)), bits);
  const showMap = (text, m, i) => S.mm === m ? null : el("p", null, el("button", { type: "button", class: "link", onclick: () => showChart(m, i) }, text));

  /* ---------- the chart of the chosen measure ---------- */
  function chart() {
    if (App.isLead(S.m)) return first();
    const m = S.m, q = M[m], t = q.t, vote = App.isVote(m), among = vote ? App.elections(m, S.vote) : t.k.map((_, i) => i);
    const i = App.panelIndex(m), from = m === S.mm ? S.from : null, at = among.indexOf(i), take = u => { const a = App.series(m, u); return a && among.map(j => a[j]); };
    const u = U[S.u], own = take(S.u), color = App.lineColor(m), lines = [];
    const same = u.id === "36110";                                           /* 세종 is its own province */
    const line = (p, color) => ({ id: p, name: App.called(p), color, y: take(p), main: true, dots: among.length <= 7,
      hollow: k => App.flag(m, p, among[k]) === 1, note: k => App.FLAGS[App.flag(m, p, among[k])] });
    if (own) lines.push(line(S.u, color));
    if (S.v && take(S.v)) lines.push(line(S.v, App.SECOND));
    const counts = App.isCount(m);
    if (!counts) {                                                           /* a district's count next to a national count says nothing */
      if (u.level === "sigungu" && !same && q.prov && !S.v) lines.push({ id: u.p, name: App.name(u.p), color: "#a8a29e", width: 1.5, y: take(u.p) });
      if (q.cmp === "median") lines.push({ id: "median", name: T.median, color: "#6b645f", width: 1.5, dash: "5 4", y: take("median") });
      else if (S.u !== "00") lines.push({ id: "00", name: App.name("00"), color: "#6b645f", width: 1.5, dash: "5 4", y: take("00") });
    }

    const fmt = x => App.fmt(m, x), shown = lines.filter(l => l.y && l.y.some(x => x != null));
    const plot = el("div", { class: "chart" });
    const lack = p => { const a = take(p); return a && a.some(x => x != null) ? null : (S.v ? App.called(p) + ": " : "") + T.lack[U[p].level]; };
    const missing = [S.u, S.v].filter(Boolean).map(lack).filter(Boolean);
    const both = [S.u, S.v].filter(p => p && take(p)), flags = new Set(both.flatMap(p => among.map(j => App.flag(m, p, j))));
    const part = [...new Set(both.filter(p => among.some(j => App.flag(m, p, j) === 2)).map(p => partial(m, p)).filter(Boolean))];
    const text = [el("p", { class: "d" }, q.desc),
      q.note ? el("p", null, q.note) : null, App.BLOCS.includes(m) ? partyLink(i) : null,
      from != null && q.suffix === "%" ? el("p", null, T.inPoints) : null,
      flags.has(1) ? el("p", null, T.hollow) : null, flags.has(3) ? el("p", null, T.divided) : null, part.map(x => el("p", null, x)),
      q.cmp === "median" && m !== "apt_index" ? el("p", null, T.middle(q.family === "LALFS")) : null,
      m === "apt_index" ? el("p", null, T.middleApt) : null,
      !q.map ? el("p", null, T.mapStill(M[S.mm].label, counts)) : null,
      T.counted(q.where) ? el("p", null, T.counted(q.where)) : null,
      source(m, () => App.save(`${m}_${vote ? S.vote + "_" : ""}${files()}`, shown.flatMap(l => among.map(j => App.number(m, l.id, j)).filter(r => r.value != null))))];

    $("p-chart").replaceChildren(...[
      el("div", { class: "chead" }, el("h2", null, q.label), buttons("chart", shown.length)),
      vote ? el("div", { style: "margin-top:10px" }, typeTabs()) : null,
      own ? el("p", { class: "big" }, sentence(m, S.u, i, from)) : null,
      S.v && take(S.v) ? secondLine(sentence(m, S.v, i, from)) : null,
      ...missing.map(x => el("p", { class: "none", style: "padding:10px 0 4px" }, x)),
      S.table.chart || shown.length < 1 ? null : el("ul", { class: "keys" }, shown.map(l => el("li", null, App.key(l.color, l.dash), l.name))),
      shown.length ? (S.table.chart ? table(among.map(j => t.l[j]), shown, fmt) : plot) : null,
      el("div", { class: "txt" }, text.flat().filter(Boolean))].filter(Boolean));
    if (shown.length && !S.table.chart) App.lineChart(plot, {
      x: among.map(j => t.x[j]), labels: among.map(j => t.l[j]), lines: shown, suffix: q.suffix, fmt, at, from: from == null ? null : among.indexOf(from), zero: q.ramp === "diverge", ticks: vote || among.length <= 7 ? "each" : null, height: tall("chart"), big: S.large === "chart",
      label: T.chartLabel(q.label, t.l[among[0]], t.l[among[among.length - 1]], App.called(S.u), S.v ? App.called(S.v) : null),
      pick: k => App.setPeriod(m === S.mm ? among[k] : App.nearest(S.mm, t.x[among[k]], App.isVote(S.mm) ? App.elections(S.mm, S.vote) : null)) });
  }

  /* ---------- the group that came first, in place of the chart ---------- */
  function first() {
    const m = S.m, q = M[m], t = q.t, vote = App.isVote(m), among = vote ? App.elections(m, S.vote) : t.k.map((_, i) => i), i = S.i, nation = S.u === "00";
    const say = u => {
      const f = App.first(m, u, i), next = App.groupIn(f.next);
      return [el("b", null, App.group(f.m)), el("span", null, T.firstSay(App.fmt(f.m, f.v), App.when(m, i), App.ahead(f), next))];
    };
    const cell = (u, j) => { const f = App.first(m, u, j); return [el("i", { class: "dot", style: "background:" + App.lineOf(f.m) }), App.group(f.m), " ", el("small", null, "+" + (f.by < .05 ? "<0.1" : App.num(f.by, 1)))]; };
    /* for the whole country: in how many districts each group came first */
    const count = j => { const n = {}; App.districts.forEach(d => { const f = App.first(m, d.id, j); if (f) n[f.m] = (n[f.m] || 0) + 1; }); return q.of.filter(g => n[g]).map(g => T.shortGroup(M[g].tile) + " " + n[g]).join(", "); };
    const places = [S.u].concat(S.v || (nation ? [] : "00"));
    $("p-chart").replaceChildren(...[
      el("div", { class: "chead" }, el("h2", null, q.label), buttons("chart")), vote ? el("div", { style: "margin-top:10px" }, typeTabs()) : null,
      el("p", { class: "big words" }, say(S.u)), S.v ? secondLine(say(S.v)) : null,
      el("div", { class: "scroll whole firsts" }, el("table", null,
        el("thead", null, el("tr", null, el("th", null, ""), places.map(u => el("th", null, App.called(u))), nation ? el("th", null, T.firstHead) : null)),
        el("tbody", null, among.slice().reverse().map(j => el("tr", { class: j === i ? "on" : null },
          el("td", null, el("button", { type: "button", class: "link", onclick: () => App.setPeriod(j) }, App.short(m, j))), places.map(u => el("td", null, cell(u, j))), nation ? el("td", null, count(j)) : null))))),
      el("div", { class: "txt" }, [
        el("p", { class: "d" }, T.firstDesc(vote)),
        el("p", null, T.firstNote(vote)),
        vote ? partyLink(i) : null, ...(vote ? [] : App.cuts("p_prod", 0, t.k.length - 1).map(x => el("p", null, x))),
        source(m, () => App.save(`${m}_${vote ? S.vote + "_" : ""}${files()}`, places.flatMap(u => among.map(j => App.firstRow(m, u, j)))))].filter(Boolean))].filter(Boolean));
  }

  /* ---------- votes by party group ---------- */
  function votes() {
    const t = M.pct_cons.t, among = App.elections("pct_cons", S.vote), fmt = x => App.num(x, 1) + "%", places = [S.u].concat(S.v || []);
    const last = among[among.length - 1], here = App.isVote(S.mm), at = here ? among.indexOf(S.i) : -1, from = here && S.from != null ? among.indexOf(S.from) : null;
    const lines = u => App.BLOCS.map(m => { const a = App.series(m, u), y = among.map(j => a[j]); return { name: M[m].tile, color: App.LINE[m], y, dots: true, main: true, end: M[m].tile + " " + fmt(y[y.length - 1]) }; });
    const all = places.flatMap(u => lines(u).flatMap(l => l.y)), range = [Math.min(...all), Math.max(...all)];        /* two places, one scale */
    const plots = places.map(() => el("div", { class: "chart" }));
    $("p-votes").replaceChildren(el("div", { class: "chead" }, S.v ? el("h2", null, T.votesTitle) : title(T.votesIn), buttons("votes", true)),
      el("div", { style: "margin-top:10px" }, typeTabs()),
      sides(places.map((u, k) => [S.v ? el("h3", { class: "of" }, App.called(u)) : null, S.table.votes ? table(among.map(j => t.l[j]), lines(u), fmt) : plots[k]])),
      el("div", { class: "txt" }, ...[el("p", null, T.votesText[S.vote]),
        partyLink(at >= 0 ? among[at] : last),
        showMap(T.votesOnMap, "first_vote", at >= 0 ? among[at] : last),
        source("pct_cons", () => App.save(`votes_${S.vote}_${files()}`, places.flatMap(u => among.flatMap(j => App.BLOCS.map(m => App.number(m, u, j))))))].filter(Boolean)));
    if (!S.table.votes) places.forEach((u, k) => App.lineChart(plots[k], { x: among.map(j => t.x[j]), labels: among.map(j => t.l[j]), lines: lines(u), suffix: "%", fmt, at, from, range, ticks: "each", height: tall("votes", S.v ? 210 : 240), big: S.large === "votes", endWidth: 148,
      label: T.votesLabel(App.called(u), App.TYPES[S.vote]),
      pick: k => { if (App.isVote(S.mm)) App.setPeriod(among[k]); } }));
  }

  /* ---------- who came first and second ----------
     Presidents and party lists: the first two in the place. National Assembly: also the first two in every constituency that covers
     the district. Local elections: also the first two for mayor or county head. For a province or the country: the number of
     constituencies or mayors that each party won. We call both a race (T.race), and W.seats has both. */
  const W = window.WINNERS, votesOf = M.pct_cons, KEY = i => W.elections.indexOf(votesOf.t.k[i]);
  const raceOf = i => T.race[votesOf.t.type[i]], partyOf = n => T.party(n.ko, n.en), colorOf = n => App.LINE["pct_" + n.g], pc = v => App.num(v, 1) + "%";
  const district = u => u === "36" ? "36110" : U[u].level === "sigungu" ? u : null;                /* 세종 is a province with one district */
  /* the first two in place u: [{n, pct}, {n, pct}] */
  const firstTwo = (u, i) => { const r = W.lists[u][KEY(i)]; return [0, 2].map(k => ({ n: W.names[r[k]], pct: r[k + 1] })); };
  const seatsOf = (u, i) => { const d = district(u); return W.seats[votesOf.t.k[i]].filter(x => d ? x.u.includes(d) : u === "00" || x.p === u); };
  /* in how many races each party won: [{n, seats}, ...] */
  const tally = (u, i, list) => {                              /* list: these races instead of those of place u */
    const c = new Map(); (list || seatsOf(u, i)).forEach(x => { const k = x.r[0][1]; c.set(k, (c.get(k) || 0) + 1); });
    return [...c].map(([k, seats]) => ({ n: W.names[k], seats })).sort((a, b) => b.seats - a.seats);
  };

  /* one line: the rank, the name with the party below it, a bar, and the number */
  const line = (k, name, small, width, color, text) => el("div", { class: "win" }, el("span", { class: "k" }, k), el("span", null, name, small ? el("small", null, small) : null),
    el("span", { class: "bar", "aria-hidden": "true" }, width == null ? null : el("i", { style: `width:${width.toFixed(2)}%;background:${color}` })), el("span", { class: "v" }, text));
  const two = l => el("div", { class: "rows" }, l.map((x, k) => line(k + 1, x.n.who ? T.person(x.n.who) : partyOf(x.n), x.n.who ? partyOf(x.n) : null, x.pct, colorOf(x.n), pc(x.pct))));
  const seat = (x, u, race) => {
    const more = x.u.filter(d => d !== district(u));
    return [el("h4", null, race.name(x.ko, x.en), more.length ? el("small", null, T.alsoCovers(more.map(App.name))) : null),
      el("div", { class: "rows" }, x.r.map(([name, k, v], j) => line(j + 1, name, partyOf(W.names[k]), v, colorOf(W.names[k]), v == null ? T.uncontested : pc(v))))];
  };
  const won = (u, i, list) => { const n = (list || seatsOf(u, i)).length; return [el("div", { class: "rows" }, tally(u, i, list).map(x => line("", partyOf(x.n), null, 100 * x.seats / n, colorOf(x.n), T.seats(x.seats))))]; };
  /* what we show about place u in election i: the races, and the first two on the party lists or among the candidates for president */
  const results = (u, i) => {
    const race = raceOf(i), l = race ? seatsOf(u, i) : [], head = x => el("h3", { class: "ballot" }, x);
    return [...(!race ? [] : [head(district(u) || !l.length ? race.head(l.length) : race.won(l.length)),
      ...(!l.length ? [el("p", { class: "none" }, race.none(district(u) === "36110"))] : district(u) ? l.flatMap(x => seat(x, u, race)) : won(u, i)), head(race.list)]), two(firstTwo(u, i))];
  };
  /* the borders of the district were different in election i */
  const moved = (u, i) => { const race = raceOf(i), l = race && race.several && district(u) ? seatsOf(u, i) : []; return l.length > 1 || l.some(x => x.u.length > 1) ? race.several : null; };
  /* the same as rows of a download */
  const rowsOf = (u, j, only) => {                             /* only: one race of place u */
    const t = votesOf.t, race = raceOf(j);
    const row = (vote, covers, rank, candidate, n, value, unit, note) => ({ ...App.place(u), period: T.inTable(t.l[j]), vote, covers, rank, candidate, party: partyOf(n), value: value == null ? null : Math.round(100 * value) / 100, unit, note: note || "", source: App.source("pct_cons") });
    const runs = x => x.r.map(([name, k, v], r) => row(race.one + ": " + race.name(x.ko, x.en), x.u.map(App.name).join("; "), r + 1, name, W.names[k], v, v == null ? "" : "%", v == null ? T.uncontested : ""));
    if (only) return runs(only);
    return (!race ? [] : district(u) ? seatsOf(u, j).flatMap(runs)
      : tally(u, j).map((x, r) => row(race.short, "", r + 1, "", x.n, x.seats, race.unit)))
      .concat(firstTwo(u, j).map((x, r) => row(x.n.who ? T.candidates : T.listShort, "", r + 1, x.n.who ? T.person(x.n.who) : "", x.n, x.pct, "%", App.FLAGS[App.flag("pct_cons", u, j)])));
  };
  App.votes = { district, firstTwo, seatsOf, tally, partyOf, colorOf, line, results, rowsOf, raceOf, won, moved };                /* ask.js uses these too */

  function win() {
    const t = votesOf.t, among = App.elections("pct_cons", S.vote), i = S.win, race = T.race[S.vote], tab = S.table.win, box = $("p-win"), places = [S.u].concat(S.v || []);
    const keep = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const place = u => [S.v ? el("h3", { class: "of" }, App.called(u)) : null, ...results(u, i)].filter(Boolean);
    /* the table has every election of this kind */
    const cell = (n, v, name) => [el("i", { class: "dot", style: "background:" + colorOf(n) }), name || partyOf(n), el("small", null, name ? partyOf(n) + ", " : null, el("span", { class: "nb" }, v))];
    const lines = (u, j) => {
      const l = firstTwo(u, j).map(x => cell(x.n, pc(x.pct), x.n.who && T.person(x.n.who)));
      return (!race ? [] : district(u) ? seatsOf(u, j).map(x => [race.name(x.ko, x.en), ...x.r.map(([name, k, v]) => cell(W.names[k], v == null ? T.uncontested : pc(v), name))])
        : seatsOf(u, j).length ? [[race.short, ...tally(u, j).slice(0, 2).map(x => cell(x.n, T.seats(x.seats)))]] : []).concat([[T.listShort, ...l]]);
    };
    const grid = u => el("div", { class: "scroll whole firsts winners" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, S.v ? App.called(u) : ""), race ? el("th", null, T.ballot) : null, el("th", null, T.first), el("th", null, T.second))),
      el("tbody", null, among.slice().reverse().flatMap(j => lines(u, j).map(([what, a, b], k, all) => el("tr", { class: k < all.length - 1 ? "more" : null },
        el("td", null, k ? "" : App.short("pct_cons", j)), race ? el("td", null, what) : null, el("td", null, a), el("td", null, b || "\u2013")))))));
    const part = [...new Set(places.filter(u => (tab ? among : [i]).some(j => App.flag("pct_cons", u, j) === 2)).map(u => partial("pct_cons", u)))];
    const none = race && race.none ? places.filter(u => !seatsOf(u, tab ? among[among.length - 1] : i).length) : [];
    const text = [T.winText[S.vote], race && places.some(district) ? race.text : null, ...new Set(places.flatMap(u => (tab ? among : [i]).map(j => moved(u, j)))), ...(tab ? none.map(u => race.none(district(u) === "36110")) : []),
      race && places.some(u => U[u].level === "province" && !district(u) && !none.includes(u)) ? race.count : null, T.winColors[S.vote], ...part];
    const rows = () => places.flatMap(u => among.flatMap(j => rowsOf(u, j)));
    box.replaceChildren(el("div", { class: "chead" }, S.v ? el("h2", null, T.winTitle) : title(T.winIn), buttons("win", true)),
      el("div", { style: "margin-top:10px" }, typeTabs()),
      ...(tab ? [sides(places.map(grid))] : [el("div", { class: "tabs", role: "group", "aria-label": T.years }, among.map(j =>
        el("button", { type: "button", "data-k": "y:" + j, "aria-pressed": String(j === i), onclick: () => App.setCard("win", j) }, App.short("pct_cons", j)))), sides(places.map(place))]),
      el("div", { class: "txt" }, text.filter(Boolean).map(x => el("p", null, x)), partyLink(i), source("pct_cons", () => App.save(`first-and-second_${S.vote}_${files()}`, rows()))));
    if (keep) { const b = [...box.querySelectorAll("[data-k]")].find(x => x.dataset.k === keep); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- two cards with one bar per group, and a mark for the whole country or for the second place:
     residents by age (with two more rows: men per 100 women), and residents by occupation ---------- */
  const CARDS = {
    age: { of: App.AGES, more: App.SEXES, name: m => M[m].tile, title: T.ageIn, tabs: T.years, text: (tab, rest, later) => T.ageText(tab, later), file: "age-and-sex" },
    occ: { of: App.OCCS, more: [], name: m => M[m].label, title: T.occIn, tabs: T.censusYear, text: T.occText, map: [T.occOnMap, "first_occ"], file: "occupations" }
  };
  function card(id) {
    const c = CARDS[id], one = c.of[0], box = $("p-" + id), keep = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const t = M[one].t, i = S[id], end = t.k.length - 1, other = S.v || (S.u !== "00" ? "00" : null), places = [S.u].concat(S.v || []);
    const years = t.k.map((_, j) => j).filter(j => !j || j === end || j === i || t.k[j] % 5 === 0);                 /* the first and the last year, and every fifth: 2008, 2010, 2015 ... */
    const top = Math.max(...c.of.flatMap(m => [S.u, "00"].concat(S.v || []).flatMap(u => App.series(m, u))));       /* one scale for all years, so that the bars can be compared between the tabs */
    const at = v => (100 * v / top).toFixed(2) + "%";
    /* the change since the first year: "+5.1 points since 2005", and for the whole country also in how many districts */
    const since = m => {
      if (!i) return null;
      const up = App.districts.filter(d => App.change(m, d.id, 0, i) > 0).length;
      return [el("small", null, T.since(App.fmtChange(m, App.change(m, S.u, 0, i)), t.l[0])), S.u === "00" ? el("small", null, T.upIn(up)) : null];
    };
    const number = m => el("span", { class: "v" }, App.fmt(m, App.value(m, S.u, i)), other ? beside(App.compare(m, i)) : null);
    const rows = c.of.map(m => el("button", { type: "button", class: "occ", "data-k": m, "aria-pressed": String(S.m === m), onclick: () => showChart(m, i, i ? 0 : null) },
      el("span", null, c.name(m), since(m)),
      el("span", { class: "bar", "aria-hidden": "true" }, el("i", { style: "width:" + at(App.value(m, S.u, i)) }), other ? el("b", { class: S.v ? "v2" : null, style: "left:" + at(App.value(m, other, i)) }) : null),
      number(m)));
    const more = c.more.map(m => el("button", { type: "button", class: "row", "data-k": m, "aria-pressed": String(S.m === m), onclick: () => showChart(m, i, null) },
      el("span", null, c.name(m), since(m)), App.spark(m, S.u), number(m)));
    /* groups down, years across, so that the table fits on a phone */
    const grid = u => el("div", { class: "scroll whole" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, S.v ? App.called(u) : ""), years.map(j => el("th", { class: "n" }, t.l[j])))),
      el("tbody", null, c.of.concat(c.more).map(m => el("tr", null, el("td", { class: "wrap" }, c.name(m)), years.map(j => el("td", { class: "n" }, App.fmt(m, App.value(m, u, j)))))))));
    const rest = Math.max(0, 100 - c.of.reduce((s, m) => s + App.value(m, S.u, i), 0)), tab = S.table[id];
    const part = [...new Set(places.filter(u => App.flag(one, u, tab || i ? 0 : i) === 2).map(u => partial(one, u)))];
    const text = [el("p", null, c.text(tab, App.num(rest, 1), i > 0)),
      c.map ? showMap(...c.map, i) : null,
      ...App.cuts(one, 0, tab ? end : i).map(x => el("p", null, x)), ...part.map(x => el("p", null, x)),
      source(one, () => App.save(`${c.file}_${files()}`, places.concat(S.v || S.u === "00" ? [] : "00").flatMap(u => t.k.flatMap((_, j) => c.of.concat(c.more).map(m => App.number(m, u, j))))))];
    box.replaceChildren(...[el("div", { class: "chead" }, title(c.title), buttons(id, true)),
      tab ? null : el("div", { class: "tabs", style: "margin-top:10px", role: "group", "aria-label": c.tabs }, years.map(j =>
        el("button", { type: "button", "data-k": "y:" + j, "aria-pressed": String(j === i), onclick: () => App.setCard(id, j) }, t.l[j]))),
      tab || !other ? null : el("ul", { class: "keys" }, el("li", null, el("i", { class: "kbar" }), App.called(S.u)), el("li", null, el("i", { class: "kmark" + (S.v ? " v2" : "") }), App.called(other))),
      ...(tab ? [sides(places.map(grid))] : [el("div", { class: "rows" }, rows), more.length ? el("div", { class: "rows more" }, more) : null]),
      el("div", { class: "txt" }, text.filter(Boolean))].filter(Boolean));
    if (keep) { const b = [...box.querySelectorAll("[data-k]")].find(x => x.dataset.k === keep); if (b) b.focus({ preventScroll: true }); }
  }
  const age = () => card("age"), occ = () => card("occ");

  /* ---------- all measures, by theme ---------- */
  function browse() {
    const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null, themes = App.themesOf(S.tab);
    const rows = App.measures.filter(q => q.theme === S.theme).map(q => {
      const among = q.t.type ? App.elections(q.id, S.vote) : null, i = App.lastIndex(q.id, S.u, among), v = i < 0 ? null : App.value(q.id, S.u, i);
      return el("button", { type: "button", class: "row", "data-k": q.id, "aria-pressed": String(S.m === q.id), onclick: () => showChart(q.id) },
        el("span", null, q.label, el("small", null, i < 0 ? "" : q.t.l[i] + (App.flag(q.id, S.u, i) === 1 ? T.impreciseAfter : ""))), App.spark(q.id, S.u, among),
        el("span", { class: "v" }, App.fmt(q.id, v), i < 0 || S.u === "00" ? null : beside(App.compare(q.id, i))));
    });
    $("p-browse").replaceChildren(el("div", { class: "chead" }, title(T.listFor[S.tab]), buttons("browse")),
      el("p", { class: "hint" }, T.browseHint(S.u === "00", S.v ? App.called(S.v) : null)),
      themes.length < 2 ? "" : el("div", { class: "tabs", role: "group", "aria-label": T.themes }, themes.map(t => el("button", { type: "button", "data-k": "t:" + t, "aria-pressed": String(t === S.theme), onclick: () => App.setTheme(t) }, t))),
      el("div", { class: "rows" }, rows));
    if (keep) { const b = [...$("p-browse").querySelectorAll("[data-k]")].find(x => x.dataset.k === keep); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- about ---------- */
  const d = $("about"), show = () => { d.showModal(); d.scrollTop = 0; };
  $("about-open").onclick = show; $("about-open2").onclick = show;
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  const by = {}; App.sources.forEach(s => { const a = s.agency.replace(/ \([A-Z]+\)$/, ""); (by[a] = by[a] || []).push(s); });
  Object.entries(by).forEach(([a, l]) => $("src").append(el("h4", null, a), el("ul", null, l.map(s => {
    const [name, rest] = T.table(s); return el("li", null, s.url ? el("a", { href: s.url, rel: "noopener" }, name) : name, rest);
  }))));

  /* the address for a citation, once the site has one */
  if (/^http/.test(location.protocol)) $("cite").append(T.cited(location.origin + location.pathname.replace(/index\.html$/, ""), new Date()));

  /* ---------- keep in step ---------- */
  const DRAW = { tiles, chart, votes, win, browse, occ, age };
  /* draw the cards of the tab that is open: those in the list, and those that were hidden before */
  function draw(list) {
    const on = shown();
    for (const k in DRAW) {
      const box = $("p-" + k), was = !box.hidden && box.firstChild; box.hidden = !on.includes(k);
      if (!box.hidden && (!was || !list || list.includes(k))) DRAW[k]();
    }
  }
  const large = () => S.large === "ask" ? null : S.large;
  let tab = S.tab, was = null;                                              /* the card that was large before */
  /* after a card was enlarged or became small again */
  function resize() {
    const id = large() || was, back = was && !S.large; was = large();
    if (back) $("panel").scrollTop = scrolled;
    if (id && document.activeElement === document.body) { const b = $("p-" + id).querySelector(".enlarge"); if (b) b.focus({ preventScroll: true }); }
  }
  App.on(what => {
    const moved = tab !== S.tab; tab = S.tab;
    if (["place", "second", "all"].includes(what)) { if (what !== "second") asking = false; head(); tabs(); draw(); if (what === "place") $("panel").scrollTop = 0; }
    else if (what === "tab" || moved) { tabs(); draw(); toTop(); }
    else if (what === "measure" || what === "wide") draw();
    else if (what === "period") draw(["chart", "browse", "age", "occ", "votes", "win"]);
    else if (what === "vote") draw(["chart", "browse", "votes", "win"]);
    else if (what === "theme") draw(["browse"]);
    else draw([what]);                                                      /* the year of one card: win, age or occ */
    if (large() !== was) resize();
    if (large() && !shown().includes(large())) App.wide(null);               /* an address that somebody changed by hand */
  });
  head(); tabs(); draw(); was = large();
  if (was && !shown().includes(was)) App.wide(null);
  /* the charts are as wide as the panel, and a large one is also as high as the window allows */
  let size = ""; new ResizeObserver(() => { const n = $("panel").clientWidth + (large() ? " " + innerHeight : ""); if (n !== size) { size = n; draw(["chart", "votes"]); } }).observe($("panel"));
  if (document.fonts) document.fonts.ready.then(() => draw(["chart", "votes"]));
})();

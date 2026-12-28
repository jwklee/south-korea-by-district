/* The panel on the right: name, six numbers, the chart, the votes, the occupations, and all measures by theme.
   Everything in it is about the chosen place, or about the whole country until someone chooses one.
   A visitor can choose a second place, whose numbers then stand next to those of the first one. */
(function () {
  "use strict";
  const { el, $, S, M, U } = App;
  const TILES = () => ["pop", "p_65", S.u === "00" ? "births" : "mig_net_rate", "jobs", "p_mfg", "wage_avg"];   /* moves within the country add up to 0 */
  const link = (text, u) => el("button", { type: "button", class: "link", onclick: () => { App.setPlace(u); App.reveal(u); } }, text);
  /* a title that names the chosen place, such as "Votes in 거제시 (Geoje-si) by party group" */
  const title = (before, after) => el("h2", null, before + " ", S.u === "00" ? App.inText("00") : App.name(S.u).split(" ").flatMap((w, i) => [i ? " " : null, el("span", { class: "nb" }, w)]), after ? " " + after : null);
  const beside = c => c ? el("small", null, el("span", { class: S.v ? null : "nb" }, c.name), " ", el("span", { class: "nb" }, c.text)) : null;
  /* a click in a lower card changes the chart, which may be out of sight above it */
  const showChart = (m, i, from) => {
    App.setMeasure(m, i, from);
    $("p-chart").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  /* a link to the page that lists the parties of each group, opened at the election that the visitor looks at */
  const partyLink = i => el("p", null, el("a", { href: "parties.html#" + M.pct_cons.t.k[i], class: "to-parties" }, "See which parties are in each group"));
  document.addEventListener("click", e => {                                   /* so that "Back to the map" on that page brings the visitor back to the same view */
    if (e.target.closest('a[href^="parties.html"]')) try { sessionStorage.setItem("map", location.hash); } catch (x) { /* no storage */ }
  });

  const file = u => u === "00" ? "whole-country" : U[u].en.replace(/[^A-Za-z]+/g, "-") + "-" + u;          /* a place in the name of a file: Geoje-si-48310 */
  const files = () => file(S.u) + (S.v ? "_" + file(S.v) : "");
  const source = (m, get) => el("p", { class: "get" }, `Source: ${App.source(m)}. `, App.download(get));

  /* ---------- name, and the second place ---------- */
  let asking = false;                                                       /* the search box for the second place is open */
  function versus() {
    if (S.u === "00") return null;
    const ask = on => { asking = on; head(); const b = $(on ? "q2" : "vs"); if (b) b.focus(); };
    if (asking) {
      const q = el("input", { id: "q2", type: "search", placeholder: "Search: 울산 동구 or Ulsan", autocomplete: "off", spellcheck: "false", role: "combobox", "aria-expanded": "false", "aria-controls": "hits2", "aria-autocomplete": "list" });
      const hits = el("ul", { id: "hits2", class: "hits", role: "listbox", "aria-label": "Places to compare", hidden: true });
      App.finder(q, hits, u => { asking = false; App.setSecond(u); head(); $("vs").focus(); }, () => S.u);
      return el("div", { class: "versus" }, el("label", { for: "q2" }, "Compare with"), el("div", { class: "search" }, q, hits), el("button", { type: "button", class: "link", onclick: () => ask(false) }, "Cancel"));
    }
    if (!S.v) return el("div", { class: "versus" }, el("button", { type: "button", id: "vs", class: "pill small", onclick: () => ask(true) }, "Compare with another place"));
    return el("div", { class: "versus" }, el("span", null, "Compared with"), el("span", { class: "second" }, App.key(App.SECOND), App.long(S.v)),
      el("button", { type: "button", id: "vs", class: "link", onclick: () => ask(true) }, "Change"), el("button", { type: "button", class: "link", onclick: () => { App.setSecond(null); $("vs").focus(); } }, "Remove"));
  }
  function head() {
    const p = U[S.u], crumb = el("nav", { class: "crumb", "aria-label": "Where this place is" });
    if (p.level !== "nation") {
      crumb.append(link(App.name("00"), "00"), el("span", { "aria-hidden": "true" }, "/"));
      if (p.level === "sigungu" && p.id !== "36110") crumb.append(link(App.name(p.p), p.p), el("span", { "aria-hidden": "true" }, "/"));
      crumb.append(el("span", null, p.level === "province" ? (p.id === "36" ? "province" : "province of " + App.districts.filter(d => d.p === p.id).length + " districts") : p.kind));
    }
    $("p-head").replaceChildren(...[p.level === "nation" ? null : crumb,
      el("h2", { class: "place" }, p.level === "nation" ? App.name("00") : [p.ko, " ", el("small", null, "(" + p.en + ")")]),
      p.level === "nation" ? el("p", { class: "hint" }, "Click a district on the map, or search for one, to see its numbers.") : versus()].filter(Boolean));
  }

  /* number and unit apart, so that the unit can be small */
  const big = (m, v) => {
    const q = M[m]; if (v == null) return ["no number"];
    return q.suffix && q.suffix !== "%" ? [App.num(v, q.dec), " ", el("small", null, q.suffix)] : [App.fmt(m, v)];
  };
  const signed = (v, dec) => (v > 0 ? "+" : "") + App.num(v, dec);

  /* ---------- six numbers ---------- */
  function tiles() {
    $("p-tiles").replaceChildren(...TILES().map(m => {
      const q = M[m], i = App.lastIndex(m, S.u), v = i < 0 ? null : App.value(m, S.u, i);
      let sub = "";
      if (v != null && S.v) sub = App.compare(m, i);
      else if (v != null && q.suffix === "" && q.dec === 0) {                     /* counts: change over ten years */
        const j = q.t.x.indexOf(q.t.x[i] - 10), w = j < 0 ? null : App.value(m, S.u, j);
        if (w) sub = signed(100 * (v / w - 1), 1) + "% since " + q.t.l[j];
      } else if (v != null && S.u !== "00") sub = App.compare(m, i);
      else if (v != null) sub = (q.t.l[0]) + ": " + App.num(App.value(m, "00", 0), q.dec) + (q.suffix === "%" ? "%" : "");
      return el("button", { type: "button", class: "tile", "aria-pressed": String(S.m === m), onclick: () => App.setMeasure(m) },
        el("span", { class: "l" }, q.tile + (i < 0 ? "" : ", " + q.t.l[i])), el("span", { class: "v" }, big(m, v)), el("span", { class: "s" }, sub ? sub.name ? sub.name + " " + sub.text : sub : "\u00a0"), App.spark(m, S.u));
    }));
  }

  /* ---------- table of a chart ---------- */
  const rowName = l => l.replace(/^\D+ (?=\d{4}$)/, m => m === "April " || m === "October " ? m : "");   /* the tabs name the kind of election */
  const table = (labels, cols, fmt) => el("div", { class: "scroll" }, el("table", null,
    el("thead", null, el("tr", null, el("th", null, ""), cols.map(c => el("th", { class: "n" }, c.name.split(" ").flatMap((w, i) => [i ? " " : null, el("span", { class: "nb" }, w)]))))),
    el("tbody", null, labels.map((l, i) => el("tr", null, el("td", null, rowName(l)), cols.map(c => el("td", { class: "n" }, c.y[i] == null ? "\u2013" : fmt(c.y[i]) + (c.note && c.note(i) ? " *" : ""))))).reverse())));
  const toggle = id => el("button", { type: "button", class: "pill small", onclick: () => { S.table[id] = !S.table[id]; ({ chart, occ, votes })[id](); const b = $("p-" + id).querySelector(".chead .pill"); if (b) b.focus({ preventScroll: true }); } }, S.table[id] ? "Show as chart" : "Show as table");
  const typeTabs = () => el("div", { class: "tabs", role: "group", "aria-label": "Kind of election" }, Object.entries(App.TYPES).map(([k, n]) =>
    el("button", { type: "button", "aria-pressed": String(S.vote === k), onclick: () => App.setVote(k) }, n)));

  const FLAGTEXT = {
    1: "Hollow dots (marked * in the table) are imprecise estimates: the relative standard error is 25% or more.",
    3: "The commission counted some votes only for a constituency that covers parts of two or more districts. We divided these votes in proportion to the votes counted in each district's own neighborhoods (marked * in the table)."
  };
  const partial = (m, u) => m === "apt_index" ? "" : U[u].level === "province"
    ? "Before July 2012, the numbers do not match the area that this province has today, because the government moved land between 공주시 (Gongju-si), 청주시 (Cheongju-si) and 세종 (Sejong)."
    : "Before July 2012, the numbers cover only part of this district, because the government moved land between 공주시 (Gongju-si), 청주시 (Cheongju-si) and 세종 (Sejong) when it created 세종 (Sejong).";

  /* what we say about place u above the chart: its number, how much it changed, and its rank */
  function sentence(m, u, i, from) {
    const v = App.value(m, u, i), bits = [el("b", null, big(m, v)), el("span", null, "in " + App.when(m, i))];
    const d = from == null ? null : App.change(m, u, from, i);
    if (d != null) bits.push(el("span", { class: "nb" }, App.fmtChange(m, d) + " since " + App.short(m, from)));
    if (U[u].level === "sigungu" && v != null && m !== "apt_index") {
      const all = App.districts.map(d => App.value(m, d.id, i)).filter(x => x != null), r = 1 + all.filter(x => x > v).length;
      bits.push(el("span", null, (r === 1 ? "highest" : App.ordinal(r) + " highest") + " of " + all.length + " districts"));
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
      if (q.cmp === "median") lines.push({ id: "median", name: "Middle district", color: "#6b645f", width: 1.5, dash: "5 4", y: take("median") });
      else if (S.u !== "00") lines.push({ id: "00", name: App.name("00"), color: "#6b645f", width: 1.5, dash: "5 4", y: take("00") });
    }

    const fmt = x => App.fmt(m, x), shown = lines.filter(l => l.y && l.y.some(x => x != null));
    const plot = el("div", { class: "chart" });
    const lack = p => { const a = take(p); return a && a.some(x => x != null) ? null : (S.v ? App.called(p) + ": " : "") + (U[p].level === "sigungu" ? "We have no number for this district." : U[p].level === "province" ? "This measure has no number for provinces." : "This measure has no number for the whole country."); };
    const missing = [S.u, S.v].filter(Boolean).map(lack).filter(Boolean);
    const both = [S.u, S.v].filter(p => p && take(p)), flags = new Set(both.flatMap(p => among.map(j => App.flag(m, p, j))));
    const part = [...new Set(both.filter(p => among.some(j => App.flag(m, p, j) === 2)).map(p => partial(m, p)).filter(Boolean))];
    const text = [el("p", { class: "d" }, q.desc),
      q.note ? el("p", null, q.note) : null, App.BLOCS.includes(m) ? partyLink(i) : null,
      from != null && q.suffix === "%" ? el("p", null, "We give the change of a percentage in points. A change from 20% to 25%, for example, is 5 points.") : null,
      flags.has(1) ? el("p", null, FLAGTEXT[1]) : null, flags.has(3) ? el("p", null, FLAGTEXT[3]) : null, part.map(x => el("p", null, x)),
      q.cmp === "median" && m !== "apt_index" ? el("p", null, "We have no number for the whole country, so we show the middle district: half of the districts have a higher value and half a lower one." + (q.family === "LALFS" ? " Before 2021, it is the middle one of the cities and counties in the nine provinces (도) only." : "")) : null,
      m === "apt_index" ? el("p", null, "The dashed line is the middle one of the 95 districts.") : null,
      !q.map ? el("p", null, `The map still shows “${M[S.mm].label}”, because ${counts ? "counts mostly show which districts are big" : "this index does not say which district is more expensive"}.`) : null,
      /^where/.test(q.where) ? el("p", null, "Counted " + q.where + ".") : null,
      source(m, () => App.save(`${m}_${vote ? S.vote + "_" : ""}${files()}`, shown.flatMap(l => among.map(j => App.number(m, l.id, j)).filter(r => r.value != null))))];

    $("p-chart").replaceChildren(...[
      el("div", { class: "chead" }, el("h2", null, q.label), shown.length ? toggle("chart") : null),
      vote ? el("div", { style: "margin-top:10px" }, typeTabs()) : null,
      own ? el("p", { class: "big" }, sentence(m, S.u, i, from)) : null,
      S.v && take(S.v) ? secondLine(sentence(m, S.v, i, from)) : null,
      ...missing.map(x => el("p", { class: "none", style: "padding:10px 0 4px" }, x)),
      S.table.chart || shown.length < 1 ? null : el("ul", { class: "keys" }, shown.map(l => el("li", null, App.key(l.color, l.dash), l.name))),
      shown.length ? (S.table.chart ? table(among.map(j => t.l[j]), shown, fmt) : plot) : null,
      el("div", { class: "txt" }, text.flat().filter(Boolean))].filter(Boolean));
    if (shown.length && !S.table.chart) App.lineChart(plot, {
      x: among.map(j => t.x[j]), labels: among.map(j => t.l[j]), lines: shown, suffix: q.suffix, fmt, at, from: from == null ? null : among.indexOf(from), zero: q.ramp === "diverge", ticks: vote || among.length <= 7 ? "each" : null,
      label: `${q.label}, ${t.l[among[0]]} to ${t.l[among[among.length - 1]]}, ${App.called(S.u)}${S.v ? " and " + App.called(S.v) : ""}. Use the arrow keys to move through the years, or show the table.`,
      pick: k => App.setPeriod(m === S.mm ? among[k] : App.nearest(S.mm, t.x[among[k]], App.isVote(S.mm) ? App.elections(S.mm, S.vote) : null)) });
  }

  /* ---------- the group that came first, in place of the chart ---------- */
  function first() {
    const m = S.m, q = M[m], t = q.t, vote = App.isVote(m), among = vote ? App.elections(m, S.vote) : t.k.map((_, i) => i), i = S.i, nation = S.u === "00";
    const say = u => {
      const f = App.first(m, u, i), next = App.groupIn(f.next);
      return [el("b", null, App.group(f.m)), el("span", null, `${App.fmt(f.m, f.v)} in ${App.when(m, i)}, ${App.ahead(f)} more than ${next}`)];
    };
    const cell = (u, j) => { const f = App.first(m, u, j); return [el("i", { class: "dot", style: "background:" + App.lineOf(f.m) }), App.group(f.m), " ", el("small", null, "+" + App.ahead(f, true).replace("under ", "<"))]; };
    /* for the whole country: in how many districts each group came first */
    const count = j => { const n = {}; App.districts.forEach(d => { const f = App.first(m, d.id, j); if (f) n[f.m] = (n[f.m] || 0) + 1; }); return q.of.filter(g => n[g]).map(g => M[g].tile.replace(/ workers$/, "").replace("Office and professional", "Office") + " " + n[g]).join(", "); };
    const places = [S.u].concat(S.v || (nation ? [] : "00"));
    $("p-chart").replaceChildren(...[
      el("div", { class: "chead" }, el("h2", null, q.label)), vote ? el("div", { style: "margin-top:10px" }, typeTabs()) : null,
      el("p", { class: "big words" }, say(S.u)), S.v ? secondLine(say(S.v)) : null,
      el("div", { class: "scroll whole firsts" }, el("table", null,
        el("thead", null, el("tr", null, el("th", null, ""), places.map(u => el("th", null, App.called(u))), nation ? el("th", null, "Districts where each group came first") : null)),
        el("tbody", null, among.slice().reverse().map(j => el("tr", { class: j === i ? "on" : null },
          el("td", null, el("button", { type: "button", class: "link", onclick: () => App.setPeriod(j) }, App.short(m, j))), places.map(u => el("td", null, cell(u, j))), nation ? el("td", null, count(j)) : null))))),
      el("div", { class: "txt" }, [
        el("p", { class: "d" }, vote ? "The party group that got the most votes. We sorted the parties into five groups ourselves." : "The largest of the six occupation groups among the employed residents, counted where they live."),
        el("p", null, `The small number is the lead over the next group, in points. Click ${vote ? "an election" : "a year"} to see it on the map.`),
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
    $("p-votes").replaceChildren(el("div", { class: "chead" }, S.v ? el("h2", null, "Votes by party group") : title("Votes in", "by party group"), toggle("votes")),
      el("div", { style: "margin-top:10px" }, typeTabs()),
      ...places.flatMap((u, k) => [S.v ? el("h3", { class: "of" }, App.called(u)) : null, S.table.votes ? table(among.map(j => t.l[j]), lines(u), fmt) : plots[k]]).filter(Boolean),
      el("div", { class: "txt" }, ...[el("p", null, "Percent of the valid votes. " + { na_pr: "National Assembly: the votes for party lists.", pres: "President: the votes for candidates, by the party group of the candidate.", local_pr: "Local elections: the votes for party lists for the provincial council." }[S.vote] + " We sorted the parties into the five groups ourselves."),
        partyLink(at >= 0 ? among[at] : last),
        showMap("Show on the map which group came first in each district", "first_vote", at >= 0 ? among[at] : last),
        source("pct_cons", () => App.save(`votes_${S.vote}_${files()}`, places.flatMap(u => among.flatMap(j => App.BLOCS.map(m => App.number(m, u, j))))))].filter(Boolean)));
    if (!S.table.votes) places.forEach((u, k) => App.lineChart(plots[k], { x: among.map(j => t.x[j]), labels: among.map(j => t.l[j]), lines: lines(u), suffix: "%", fmt, at, from, range, ticks: "each", height: S.v ? 210 : 240, endWidth: 148,
      label: `Votes by party group in ${App.called(u)}, ${App.TYPES[S.vote]} elections. Use the arrow keys to move through the elections, or show the table.`,
      pick: k => { if (App.isVote(S.mm)) App.setPeriod(among[k]); } }));
  }

  /* ---------- residents by occupation: one bar per group, with a mark for the whole country or for the second place ---------- */
  function occ() {
    const box = $("p-occ"), keep = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    const t = M.p_prod.t, i = S.occ, other = S.v || (S.u !== "00" ? "00" : null), places = [S.u].concat(S.v || []);
    const top = Math.max(...App.OCCS.flatMap(m => [S.u, "00"].concat(S.v || []).flatMap(u => App.series(m, u))));   /* one scale for all years, so that the bars can be compared between the tabs */
    const at = v => (100 * v / top).toFixed(2) + "%";
    /* the change since the first census: "+5.1 points since 2005", and for the whole country also in how many districts */
    const since = m => {
      if (!i) return null;
      const up = App.districts.filter(d => App.change(m, d.id, 0, i) > 0).length;
      return [el("small", null, App.fmtChange(m, App.change(m, S.u, 0, i)) + " since " + t.l[0]), S.u === "00" ? el("small", null, "up in " + up + " of 229 districts") : null];
    };
    const rows = App.OCCS.map(m => el("button", { type: "button", class: "occ", "data-k": m, "aria-pressed": String(S.m === m), onclick: () => showChart(m, S.occ, S.occ ? 0 : null) },
      el("span", null, M[m].label, since(m)),
      el("span", { class: "bar", "aria-hidden": "true" }, el("i", { style: "width:" + at(App.value(m, S.u, i)) }), other ? el("b", { class: S.v ? "v2" : null, style: "left:" + at(App.value(m, other, i)) }) : null),
      el("span", { class: "v" }, App.fmt(m, App.value(m, S.u, i)), other ? beside(App.compare(m, i)) : null)));
    /* groups down, years across, so that the table fits on a phone */
    const grid = u => el("div", { class: "scroll whole" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, S.v ? App.called(u) : ""), t.l.map(l => el("th", { class: "n" }, l)))),
      el("tbody", null, App.OCCS.map(m => el("tr", null, el("td", { class: "wrap" }, M[m].label), App.series(m, u).map(v => el("td", { class: "n" }, App.fmt(m, v))))))));
    const rest = Math.max(0, 100 - App.OCCS.reduce((s, m) => s + App.value(m, S.u, i), 0)), tab = S.table.occ;
    const part = [...new Set(places.filter(u => App.flag("p_prod", u, tab || i ? 0 : i) === 2).map(u => partial("p_prod", u)))];
    const text = [el("p", null, "Percent of the employed residents, counted where they live. We leave out a group of others" + (tab ? ", who are probably mostly soldiers."
        : ` (${App.num(rest, 1)}% here), who are probably mostly soldiers. Click a group to see its trend and ${i ? "to see on the map where it grew and where it shrank" : "to put it on the map"}.`)),
      showMap("Show on the map which group is the most common in each district", "first_occ", i),
      ...App.cuts("p_prod", 0, tab ? t.k.length - 1 : i).map(x => el("p", null, x)), ...part.map(x => el("p", null, x)),
      source("p_prod", () => App.save(`occupations_${files()}`, places.concat(S.v || S.u === "00" ? [] : "00").flatMap(u => t.k.flatMap((_, j) => App.OCCS.map(m => App.number(m, u, j))))))];
    box.replaceChildren(...[el("div", { class: "chead" }, title("Occupations of residents in"), toggle("occ")),
      tab ? null : el("div", { class: "tabs", style: "margin-top:10px", role: "group", "aria-label": "Census year" }, t.l.map((l, k) =>
        el("button", { type: "button", "data-k": "y:" + k, "aria-pressed": String(k === i), onclick: () => App.setOcc(k) }, l))),
      tab || !other ? null : el("ul", { class: "keys" }, el("li", null, el("i", { class: "kbar" }), App.called(S.u)), el("li", null, el("i", { class: "kmark" + (S.v ? " v2" : "") }), App.called(other))),
      ...(tab ? places.map(grid) : [el("div", { class: "rows" }, rows)]),
      el("div", { class: "txt" }, text.filter(Boolean))].filter(Boolean));
    if (keep) { const b = [...box.querySelectorAll("[data-k]")].find(x => x.dataset.k === keep); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- all measures, by theme ---------- */
  function browse() {
    const keep = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    const rows = App.measures.filter(q => q.theme === S.theme).map(q => {
      const among = q.t.type ? App.elections(q.id, S.vote) : null, i = App.lastIndex(q.id, S.u, among), v = i < 0 ? null : App.value(q.id, S.u, i);
      return el("button", { type: "button", class: "row", "data-k": q.id, "aria-pressed": String(S.m === q.id), onclick: () => showChart(q.id) },
        el("span", null, q.label, el("small", null, i < 0 ? "" : q.t.l[i] + (App.flag(q.id, S.u, i) === 1 ? ", imprecise" : ""))), App.spark(q.id, S.u, among),
        el("span", { class: "v" }, App.fmt(q.id, v), i < 0 || S.u === "00" ? null : beside(App.compare(q.id, i))));
    });
    $("p-browse").replaceChildren(el("div", { class: "chead" }, title("All measures for")),
      el("p", { class: "hint" }, "The latest number of each measure" + (S.u === "00" ? "" : " and, for comparison, that of " + (S.v ? App.called(S.v) : "the whole country or of the middle district")) + ". Click a measure to see how it changed."),
      el("div", { class: "tabs", role: "group", "aria-label": "Themes" }, App.themes.map(t => el("button", { type: "button", "data-k": "t:" + t, "aria-pressed": String(t === S.theme), onclick: () => App.setTheme(t) }, t))),
      el("div", { class: "rows" }, rows));
    if (keep) { const b = [...$("p-browse").querySelectorAll("[data-k]")].find(x => x.dataset.k === keep); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---------- about ---------- */
  const d = $("about"), show = () => { d.showModal(); d.scrollTop = 0; };
  $("about-open").onclick = show; $("about-open2").onclick = show;
  d.addEventListener("click", e => { if (e.target === d) d.close(); });
  const by = {}; App.sources.forEach(s => { const a = s.agency.replace(/ \([A-Z]+\)$/, ""); (by[a] = by[a] || []).push(s); });
  Object.entries(by).forEach(([a, l]) => $("src").append(el("h4", null, a), el("ul", null, l.map(s => el("li", null,
    s.url ? el("a", { href: s.url, rel: "noopener" }, s.en) : s.en, " (" + s.ko + ")", [s.survey && "From " + s.survey_en + " (" + s.survey + ")", s.periods && s.periods[0].toUpperCase() + s.periods.slice(1), s.got && "Downloaded " + s.got].filter(Boolean).map(x => ". " + x.replace(/\.$/, "")).join("") + ".")))));

  /* the address for a citation, once the site has one */
  if (/^http/.test(location.protocol)) $("cite").append(` ${location.origin}${location.pathname.replace(/index\.html$/, "")} (accessed ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}).`);

  /* ---------- keep in step ---------- */
  const all = () => { head(); tiles(); chart(); votes(); occ(); browse(); };
  App.on(what => {
    if (["place", "second", "all"].includes(what)) { if (what !== "second") asking = false; all(); if (what === "place") $("panel").scrollTop = 0; }
    else if (what === "measure") { tiles(); chart(); browse(); occ(); votes(); }
    else if (what === "period") { chart(); browse(); occ(); votes(); }
    else if (what === "vote") { chart(); browse(); votes(); }
    else if (what === "occ") occ();
    else if (what === "theme") browse();
  });
  all();
  let w = 0; new ResizeObserver(() => { const n = $("panel").clientWidth; if (n !== w) { w = n; chart(); votes(); } }).observe($("panel"));
  if (document.fonts) document.fonts.ready.then(() => { chart(); votes(); });
})();

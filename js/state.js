/* What the visitor has chosen, how we look up and write numbers, and small helpers.
   All scripts are plain scripts that share the object `App`, so the page also opens from disk. */
(function () {
  "use strict";
  const P = window.PANEL, T = window.TEXT;                      /* the numbers, and the words of the page: text_en.js or text_ko.js */
  const App = window.App = {};

  /* ---------- lookups ---------- */
  App.measures = P.measures;
  App.M = Object.fromEntries(P.measures.map(m => [m.id, m]));
  App.themes = [...new Set(P.measures.map(m => m.theme))];
  App.U = Object.fromEntries(P.places.map(u => [u.id, u]));
  App.districts = P.places.filter(u => u.level === "sigungu");
  App.provinces = P.places.filter(u => u.level === "province");
  App.sources = P.sources;
  App.BLOCS = ["pct_cons", "pct_lib", "pct_prog", "pct_third", "pct_other"];
  App.OCCS = ["p_office", "p_serv", "p_sales", "p_prod", "p_elem", "p_farm"];
  App.AGES = ["p_0019", "p_2029", "p_3039", "p_4049", "p_5059", "p_6069", "p_70"];
  App.SEXES = ["sex_ratio", "sex_ratio_2039"];
  App.TYPES = T.types;
  App.FLAGS = T.flags;

  /* two more maps, which color a district by the group that came first there. They have no numbers of their own:
     we find the first group in the numbers of the measures in `of`. */
  const first = (id, theme, label, of) => { App.M[id] = { id, theme, label, of, lead: true, map: true, suffix: "%", dec: 1, t: App.M[of[0]].t, agency: App.M[of[0]].agency, family: App.M[of[0]].family }; };
  first("first_vote", App.M.pct_cons.theme, T.firstVote, App.BLOCS);
  first("first_occ", App.M.p_prod.theme, T.firstOcc, App.OCCS);
  App.isLead = m => !!App.M[m].lead;

  /* the tabs of the panel: a summary, three topics and all measures. Each theme of the menu belongs to one topic. */
  App.TABS = ["sum", "votes", "work", "people", "all"];
  const themeOf = m => App.M[m].theme, topics = { [themeOf("turnout")]: "votes" };
  ["emp_rate", "p_prod", "jobs", "wage_avg"].forEach(m => { topics[themeOf(m)] = "work"; });
  App.topic = m => topics[themeOf(m)] || "people";
  App.themesOf = tab => tab === "all" || tab === "sum" ? App.themes : App.themes.filter(t => (topics[t] || "people") === tab);
  const OPENS = { votes: themeOf("turnout"), work: themeOf("emp_rate"), people: themeOf("pop") };       /* the theme that a topic opens with */

  App.value = (m, u, i) => { const a = P.values[m] && P.values[m][u]; return a && a[i] != null ? a[i] : null; };
  App.series = (m, u) => P.values[m] && P.values[m][u] || null;
  /* the group that came first in place u, and by how many points: {m, v, next, w, by} */
  App.first = (m, u, i) => {
    const a = App.M[m].of.map(g => ({ m: g, v: App.value(g, u, i) })).filter(g => g.v != null).sort((x, y) => y.v - x.v);
    return a.length ? { m: a[0].m, v: a[0].v, next: a[1].m, w: a[1].v, by: a[0].v - a[1].v } : null;
  };
  App.ahead = (f, bare) => T.ahead(f.by < .05 ? null : App.num(f.by, 1), bare);
  App.group = g => T.group(App.M[g].label);                    /* "Conservative parties", "Service workers" */
  App.groupIn = g => T.inside(App.group(g));
  App.flag = (m, u, i) => { const f = P.flags[m] && P.flags[m][u]; return f ? +f[i] : 0; };
  App.lastIndex = (m, u, among) => {
    const a = App.series(m, u); if (!a) return -1;
    for (let i = a.length - 1; i >= 0; i--) if (a[i] != null && (!among || among.includes(i))) return i;
    return -1;
  };
  App.elections = (m, type) => App.M[m].t.k.map((_, i) => i).filter(i => App.M[m].t.type[i] === type);
  App.isVote = m => App.M[m].t.type != null;
  /* the cards with buttons for the years, and the measures on the map that set their year */
  App.inCard = { win: m => App.isVote(m), age: m => App.AGES.includes(m) || App.SEXES.includes(m), occ: m => App.OCCS.includes(m) || m === "first_occ" };

  /* the period of measure m closest to position x on the time axis */
  App.nearest = (m, x, among) => {
    const t = App.M[m].t, whole = a => Number.isInteger(a); let best = -1;
    /* a yearly number goes with the last round or quarter of its year, and the other way round */
    if (!t.type) { if (t.x.every(whole)) x = Math.floor(x); else if (whole(x)) x += .8; }
    (among || t.x.map((_, i) => i)).forEach(i => {
      if (best < 0 || Math.abs(t.x[i] - x) <= Math.abs(t.x[best] - x)) best = i;
    });
    return best;
  };

  /* ---------- the change between two periods ---------- */
  /* the periods before i that we can compare with it: elections of the same kind, and April with April */
  App.before = (m, i) => {
    const t = App.M[m].t, month = j => (/H[12]$/.exec(t.k[j]) || [""])[0];
    return t.k.map((_, j) => j).filter(j => j < i && (!t.type || t.type[j] === t.type[i]) && month(j) === month(i));
  };
  App.change = (m, u, a, b) => { const x = App.value(m, u, a), y = App.value(m, u, b); return x == null || y == null ? null : Math.round((y - x) * 1000) / 1000; };
  /* cautions: how the agency changed its way of counting between the periods a and b */
  App.cuts = (m, a, b) => {
    const t = App.M[m].t, year = i => Math.floor(t.x[i] + .001);
    return (App.M[m].cuts || []).filter(c => c.y == null || (!c.type || c.type === t.type[b]) && year(a) < c.y && c.y <= year(b)).map(c => c.text);
  };
  /* the three steps of the colors on a map of change, such as 1, 5 and 10 points. Of a few sets of round numbers,
     we take the one that spreads the districts most evenly over the colors. */
  const STEPS = [[.1, .5, 1], [.2, 1, 2], [.5, 1.5, 3], [.5, 2, 5], [.2, .8, 1.5], [.1, 1, 1.5]];
  App.steps = (m, a, b) => {
    const d = App.districts.map(u => App.change(m, u.id, a, b)).filter(x => x != null).map(Math.abs);
    const all = [-3, -2, -1, 0, 1].flatMap(p => STEPS.map(s => s.map(x => +(x * 10 ** p * (App.M[m].times || 1)).toPrecision(3)))).filter(s => s[0] >= .5 * 10 ** -App.M[m].dec);
    const even = s => {
      const n = [0, 0, 0, 0]; d.forEach(x => n[s.filter(y => x >= y).length]++);
      return n.reduce((h, k) => h - (k ? k / d.length * Math.log(k / d.length) : 0), 0);                       /* highest when a quarter of the districts has each color */
    };
    return all.map(s => [even(s), s]).reduce((k, s) => s[0] > k[0] + 1e-9 ? s : k)[1];
  };

  /* ---------- writing numbers ---------- */
  const nf = {};
  App.num = (v, dec) => {
    const f = nf[dec] || (nf[dec] = new Intl.NumberFormat("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }));
    const s = f.format(v).replace("-", "\u2212");
    return /^\u2212[0.,]*$/.test(s) ? s.slice(1) : s;
  };
  App.fmt = (m, v) => {
    if (v == null) return T.noNumber;
    const q = App.M[m], n = App.num(v, q.dec);
    return q.suffix === "%" ? n + "%" : q.suffix ? n + T.gap + q.suffix : n;
  };
  App.unit = m => App.M[m].suffix === "%" ? T.points : App.M[m].suffix;                         /* the unit of a difference */
  App.fmtChange = (m, d, bare) => {
    if (d == null) return T.noNumber;
    const n = App.num(d, App.M[m].dec), u = App.unit(m);
    return (/^[0.]*$/.test(n) || d < 0 ? "" : "+") + n + (bare || !u ? "" : T.gap + u);
  };
  /* The rule for names on the English pages: a place or a person has the Korean name first and the English one in brackets,
     거제시 (Geoje-si). Everything else is in English, with the Korean term in brackets where it helps: city (시).
     The Korean pages have only the Korean name. */
  App.name = u => u === "median" ? T.median : u === "00" ? T.nation : T.place(App.U[u]);
  App.inText = u => u === "00" ? T.nationIn : App.name(u);
  /* with its province where several districts share a name: 동구 (Dong-gu), 울산광역시 (Ulsan) */
  const often = {}; App.districts.forEach(d => { often[d.ko] = (often[d.ko] || 0) + 1; });
  App.long = u => App.U[u] && App.U[u].level === "sigungu" && often[App.U[u].ko] > 1 ? T.withProvince(App.name(u), App.name(App.U[u].p)) : App.name(u);
  /* in a comparison: with the province when the two places have the same name */
  App.called = u => S.v && App.U[u] && App.U[S.u].ko === App.U[S.v].ko ? App.long(u) : App.name(u);
  App.where = u => { const p = App.U[u].p; return p && p !== "00" ? App.name(p) : ""; };
  /* the number that we compare a place with: the second place, if the visitor chose one; otherwise the whole country, or the middle district where the country has none.
     The hiring, separation and vacancy rates have numbers for the country only from 2011 to 2017, so we find their middle district here. */
  const middle = (m, i) => {
    const a = App.districts.map(d => App.value(m, d.id, i)).filter(x => x != null).sort((x, y) => x - y), h = a.length / 2;
    return a.length ? (a[Math.ceil(h) - 1] + a[Math.floor(h)]) / 2 : null;
  };
  App.isCount = m => { const q = App.M[m]; return q.dec === 0 && !q.suffix && m !== "apt_index"; };
  App.compare = (m, i) => {
    if (S.v) { const v = App.value(m, S.v, i); return { name: App.called(S.v), text: v == null ? T.noNumber : App.num(v, App.M[m].dec) + (App.M[m].suffix === "%" ? "%" : "") }; }
    if (App.isCount(m)) return null;
    const q = App.M[m], nation = App.value(m, "00", i), v = nation != null ? nation : middle(m, i);
    return v == null ? null : { name: App.name(nation != null ? "00" : "median"), text: App.num(v, q.dec) + (q.suffix === "%" ? "%" : "") };
  };

  /* ---------- colors ---------- */
  App.RAMP = {
    blue:    ["#e9f4fd", "#c1e1f7", "#88c6f3", "#3ba6f1", "#1f78bd", "#134c79"],
    lib:     ["#e9f4fd", "#c1e1f7", "#88c6f3", "#3ba6f1", "#1f78bd", "#134c79"],
    cons:    ["#fcefee", "#f6d0cc", "#eaa19b", "#db6f68", "#b8403a", "#7a2521"],
    prog:    ["#fdf4e0", "#f8dfa8", "#eebf5c", "#d99a00", "#a57200", "#6b4900"],
    neutral: ["#f3f1ef", "#dedad7", "#bdb7b2", "#968e88", "#6b645f", "#3f3a37"],
    teal:    ["#e4f3ef", "#b9ddd4", "#83c1b3", "#43a08e", "#1f7466", "#123f38"],
    diverge: ["#5f5751", "#a39a93", "#dfdad6", "#d3e9fa", "#6fbaf2", "#1f78bd"]                /* around 0: gray below, blue above */
  };
  App.RAMP.split = App.RAMP.diverge;                                                           /* the same colors around 100: gray for more women, blue for more men */
  App.LINE = { turnout: "#2a8c7b", pct_cons: "#cf4a43", pct_lib: "#3398e1", pct_prog: "#d99a00", pct_third: "#78716c", pct_other: "#b5aea9" };
  App.lineColor = m => App.LINE[m] || "#3398e1";
  App.lineOf = g => App.LINE[g] || App.OCC[g];
  App.SECOND = "#6a2cc4";                                                                      /* the second place in a comparison */
  App.OCC = { p_office: "#3398e1", p_serv: "#e6659b", p_sales: "#8f8710", p_prod: "#ef9e60", p_elem: "#753da6", p_farm: "#296602" };
  App.CHANGE = ["#6f3a8c", "#a782bf", "#ddcfe6", "#efedeb", "#cfe5c9", "#7db877", "#2b7a3b"];     /* fell a lot ... about the same ... rose a lot */
  App.changeColor = (d, st) => d == null ? null : App.CHANGE[3 + Math.sign(d) * st.filter(s => Math.abs(d) >= s).length];
  App.LEAD = [10, 30];                                                                         /* a lead of 10 and of 30 points: darker colors */
  App.shades = g => App.isVote(g) ? App.RAMP[App.M[g].ramp].slice(2, 5) : [App.OCC[g]];
  App.leadColor = f => f == null ? null : App.isVote(f.m) ? App.shades(f.m)[App.LEAD.filter(s => f.by >= s).length] : App.OCC[f.m];
  App.colorOf = (m, v) => {
    if (v == null) return null;
    const q = App.M[m]; let i = 0;
    while (i < q.breaks.length && v >= q.breaks[i]) i++;
    return App.RAMP[q.ramp][i];
  };

  /* ---------- the choice: place u and a second place v to compare it with, measure m (panel), measure mm and period i (map),
     and the earlier period `from` when the map shows a change ---------- */
  const START = "turnout";                                     /* the measure on the map when the page opens */
  const S = App.S = { u: "00", v: null, m: START, mm: START, i: 0, from: null, tab: "sum", theme: App.M[START].theme, vote: "na_pr", age: App.M.p_70.t.k.length - 1, occ: App.M.p_prod.t.k.length - 1, win: 0, table: {}, large: null };   /* vote, win, age and occ: the tabs of the lower cards; large: see App.wide */
  const listeners = [];
  App.on = f => listeners.push(f);
  const emit = what => listeners.forEach(f => f(what));

  App.defaultPeriod = m => {
    if (!App.isVote(m)) return App.M[m].t.k.length - 1;
    const e = App.elections(m, S.vote); return e[e.length - 1];
  };
  /* index of the period that the panel shows for measure m */
  App.panelIndex = m => {
    if (m === S.mm) return S.i;
    const x = App.M[S.mm].t.x[S.i];
    return App.nearest(m, x, App.isVote(m) ? App.elections(m, S.vote) : null);
  };

  /* the tabs of the lower cards follow the map */
  function follow() {
    if (App.isVote(S.mm)) S.vote = App.M[S.mm].t.type[S.i];
    for (const card in App.inCard) if (App.inCard[card](S.mm)) S[card] = S.i;
  }

  /* a map of change needs an earlier period that we can compare with S.i. Without one, the map goes back to one period. */
  function settle(x) {
    if (S.from == null) return;
    const c = App.isLead(S.mm) ? [] : App.before(S.mm, S.i);
    S.from = !c.length ? null : x == null && c.includes(S.from) ? S.from : App.nearest(S.mm, x != null ? x : App.M[S.mm].t.x[S.from], c);
  }

  App.setPlace = u => {
    if (!App.U[u] || u === S.u) return;
    S.v = u === "00" ? null : u === S.v ? (S.u === "00" ? null : S.u) : S.v;                    /* a click on the second place: the two change roles */
    S.u = u; save(true); emit("place");
  };
  App.setSecond = v => { if (v === S.v || v === S.u || S.u === "00" || v === "00") return; S.v = v; save(true); emit("second"); };
  /* the panel opens the topic of the measure; `stay` keeps the tab (the numbers of the summary have the chart below them) */
  App.setMeasure = (m, i, from, stay) => {
    const old = S.from == null ? null : App.M[S.mm].t.x[S.from];
    const was = { m: S.mm, x: App.M[S.mm].t.x[S.i], last: S.i === App.M[S.mm].t.k.length - 1 };
    S.m = m; S.theme = App.M[m].theme; if (!stay) S.tab = App.topic(m);
    if (App.M[m].map) {
      S.mm = m;
      if (i != null) S.i = i;
      else if (was.m !== m) {
        const same = App.isVote(m) && App.isVote(was.m);
        S.i = same ? S.i : (was.last || App.isVote(m) || App.isVote(was.m)) ? App.defaultPeriod(m) : App.nearest(m, was.x);
      }
      if (from !== undefined) { S.from = from; settle(); } else settle(old);
      follow();
    }
    save(); emit("measure");
  };
  App.setPeriod = i => {
    if (i === S.i) return;
    S.i = i; settle(); follow();
    save(); emit("period");
  };
  /* a map of change from period j, or null for a map of one period */
  App.setFrom = j => { S.from = j; settle(); save(); emit("period"); };
  App.showChange = on => {
    if (!on) return App.setFrom(null);
    if (!App.before(S.mm, S.i).length) { S.i = App.defaultPeriod(S.mm); follow(); }
    App.setFrom(App.before(S.mm, S.i)[0]);
  };
  App.setVote = type => {
    if (type === S.vote) return;
    S.vote = type; S.win = App.defaultPeriod("pct_cons");
    if (App.isVote(S.mm)) { S.i = App.defaultPeriod(S.mm); settle(); save(); emit("period"); } else emit("vote");
  };
  App.setCard = (card, i) => {
    if (i === S[card]) return;
    if (App.inCard[card](S.mm)) App.setPeriod(i); else { S[card] = i; emit(card); }
  };
  App.setTheme = t => { S.theme = t; emit("theme"); };
  App.setTab = (tab, theme) => {
    S.tab = tab;
    if (theme) S.theme = theme;
    else if (!App.themesOf(tab).includes(S.theme)) S.theme = App.topic(S.m) === tab ? App.M[S.m].theme : OPENS[tab];
    save(); emit("tab");
  };

  /* ---------- the address: #u=48310&m=p_65&y=2025 (v=... for a second place, map=... when the map shows another measure,
     from=... when it shows a change, tab=... for a tab of the panel other than the summary, large=... for an enlarged card). The question in the box comes last: ask.js writes it into S.ask. ---------- */
  function hash() {
    const o = ["u=" + S.u]; if (S.v) o.push("v=" + S.v); o.push("m=" + S.m); if (S.mm !== S.m) o.push("map=" + S.mm);
    if (S.from != null) o.push("from=" + App.M[S.mm].t.k[S.from]);
    if (S.tab !== "sum") o.push("tab=" + S.tab);
    if (S.large && S.large !== "ask") o.push("large=" + S.large);
    return "#" + o.concat("y=" + App.M[S.mm].t.k[S.i], S.ask || []).join("&");
  }
  /* the button for the other language opens the same view there */
  const lang = document.getElementById("lang"), other = lang.getAttribute("href").replace(/index\.html$/, m => /^http/.test(location.protocol) ? "" : m);
  const follows = h => { lang.href = other + h; };
  const CARDS = ["chart", "votes", "win", "browse", "occ", "age"];                             /* the cards of the panel that a visitor can enlarge */
  let busy = false;
  function save(push) {
    if (busy) return; const h = hash(); follows(h); if (h === location.hash) return;
    try { history[push ? "pushState" : "replaceState"](null, "", h); } catch (e) { /* some browsers forbid this for files on disk */ }
  }
  function load() {
    const q = new URLSearchParams(location.hash.slice(1));
    const u = q.get("u"), m = q.get("m"), mm = q.get("map"), v = q.get("v");
    S.u = App.U[u] ? u : "00";
    S.v = App.U[v] && v !== "00" && v !== S.u && S.u !== "00" ? v : null;
    S.m = App.M[m] ? m : START;
    S.mm = App.M[S.m].map ? S.m : App.M[mm] && App.M[mm].map ? mm : START;
    const k = App.M[S.mm].t.k.indexOf(q.get("y"));
    S.i = k >= 0 ? k : App.defaultPeriod(S.mm);
    const f = App.M[S.mm].t.k.indexOf(q.get("from")); S.from = f >= 0 && !App.isLead(S.mm) && App.before(S.mm, S.i).includes(f) ? f : null;
    if (App.M.pct_cons.t.type[S.win] !== S.vote) S.win = App.defaultPeriod("pct_cons");
    follow();
    S.tab = App.TABS.includes(q.get("tab")) ? q.get("tab") : "sum";
    S.theme = App.themesOf(S.tab).includes(App.M[S.m].theme) ? App.M[S.m].theme : OPENS[S.tab];
    if (CARDS.includes(q.get("large"))) S.large = q.get("large"); else if (S.large !== "ask") S.large = null;
    follows(location.hash);
  }
  /* site.css hides everything else when a part is large. Above a card, the name of the place stays. */
  function fill() {
    const on = !S.large ? [] : S.large === "ask" ? ["ask"] : ["p-head", "p-" + S.large];
    document.body.classList.toggle("wide", on.length > 0);
    ["ask", "p-head"].concat(CARDS.map(c => "p-" + c)).forEach(id => document.getElementById(id).classList.toggle("large", on.includes(id)));
  }
  load(); fill();
  const reload = () => { load(); fill(); emit("all"); };
  window.addEventListener("popstate", reload);
  /* An answer of the question box changes the place, the measure and the year at once: the address changes only when all is done.
     App.step: the visitor asked something, so the button "back" of the browser leads to the view before.
     App.replay: the question came with the address. If the address has a view too, we go back to that view after the answer. */
  const together = f => { busy = true; try { f(); } finally { busy = false; } };
  App.step = f => { together(f); save(true); };
  App.replay = f => { together(f); if (/[#&][um]=/.test(location.hash)) reload(); save(); };
  App.link = () => location.href.replace(/[?#].*$/, "") + hash();
  /* One part of the panel fills the window: a card, such as "chart", or the question box ("ask"). With null, the map is back.
     An enlarged card is in the address, so that a link opens it and the button "back" of the browser closes it. */
  App.wide = part => { if (part !== S.large) { S.large = part; fill(); save(part && part !== "ask"); emit("wide"); } };

  /* ---------- small helpers ---------- */
  App.el = (tag, attrs, ...kids) => {
    const svg = ["svg", "path", "g", "line", "circle", "text", "tspan", "rect", "polyline", "title", "defs", "pattern"].includes(tag);
    const e = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k]; if (v == null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach(c => { if (c != null) e.append(c); });
    return e;
  };
  App.$ = id => document.getElementById(id);

  /* ---------- how we name a period ---------- */
  App.when = (m, i) => App.isVote(m) ? T.when(App.M[m].t.type[i], App.M[m].t.k[i].slice(-4)) : App.M[m].t.l[i];
  App.short = (m, i) => App.isVote(m) ? T.year(App.M[m].t.k[i].slice(-4)) : App.M[m].t.l[i];

  /* ---------- downloads: a table with one row per number, which Excel, R and other programs can open ---------- */
  App.csv = rows => {
    const names = T.columns, cols = Object.keys(rows[0]).filter(c => names[c] !== null), q = v => v == null ? "" : /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    return "\ufeff" + [cols.map(c => names[c] || c).join(",")].concat(rows.map(r => cols.map(c => q(r[c])).join(","))).join("\r\n") + "\r\n";
  };
  App.place = u => {
    if (u === "median") return { place_code: "", place_korean: T.medianKorean, place_english: "Middle district", province_korean: "", province_english: "" };
    const p = App.U[u], v = p.p && p.p !== "00" ? App.U[p.p] : null;
    return { place_code: u, place_korean: u === "00" ? "전국" : p.ko, place_english: u === "00" ? "Whole country" : p.en, province_korean: v ? v.ko : "", province_english: v ? v.en : "" };
  };
  App.source = m => App.M[m].agency.replace(/ \(.*\)/, "") + (App.M[m].family === "Elections" ? "" : ", KOSIS");
  App.number = (m, u, i) => ({ ...App.place(u), measure: App.M[m].label, period: T.inTable(App.M[m].t.l[i]), value: App.value(m, u, i), unit: App.M[m].suffix, note: App.FLAGS[App.flag(m, u, i)] || "", source: App.source(m) });
  App.changeRow = (m, u, a, b) => ({ ...App.place(u), measure: App.M[m].label, from_period: T.inTable(App.M[m].t.l[a]), to_period: T.inTable(App.M[m].t.l[b]), from_value: App.value(m, u, a), to_value: App.value(m, u, b),
    change: App.change(m, u, a, b), unit_of_values: App.M[m].suffix, unit_of_change: App.unit(m),
    note: [a, b].map(i => App.flag(m, u, i) ? App.M[m].t.l[i] + ": " + App.FLAGS[App.flag(m, u, i)] + "." : "").concat(App.cuts(m, a, b)).filter(Boolean).join(" "), source: App.source(m) });
  App.firstRow = (m, u, i) => {
    const f = App.first(m, u, i) || {}, g = x => x ? App.group(x) : "";
    return { ...App.place(u), measure: App.M[m].label, period: T.inTable(App.M[m].t.l[i]), first_group: g(f.m), first_value: f.v, second_group: g(f.next), second_value: f.w, points_ahead: f.m ? Math.round(f.by * 100) / 100 : null,
      unit: App.M[m].suffix, note: f.m && App.FLAGS[App.flag(f.m, u, i)] || "", source: App.source(m) };
  };
  App.save = (name, rows) => {
    const a = App.el("a", { href: URL.createObjectURL(new Blob([App.csv(rows)], { type: "text/csv;charset=utf-8" })), download: "south-korea-by-district_" + name + ".csv" });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  App.download = go => App.el("button", { type: "button", class: "link csv", onclick: go }, T.download);

  App.key = (color, dash) => App.el("svg", { viewBox: "0 0 20 8", "aria-hidden": "true" },
    App.el("line", { x1: 1, x2: 19, y1: 4, y2: 4, stroke: color, "stroke-width": 2.5, "stroke-dasharray": dash, "stroke-linecap": dash ? null : "round" }));

  App.tip = (nodes, x, y) => {
    const t = App.$("tip"); if (!nodes) { t.hidden = true; return; }
    t.replaceChildren(...nodes); t.hidden = false;
    const r = t.getBoundingClientRect();
    t.style.left = Math.max(8, x + 16 + r.width > innerWidth - 8 ? x - r.width - 16 : x + 16) + "px";
    t.style.top = Math.max(8, Math.min(y + 14, innerHeight - r.height - 8)) + "px";
  };
})();

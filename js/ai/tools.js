/* The analyses. AI.run(spec) takes a short description of an analysis and returns the numbers, the sentences and the cautions.
   In the AI mode, the AI writes this description (ai/server/prompt.js). It never calculates: all numbers come from here.

   spec: {type, ...}
     relation    y, x                                  correlation and scatter plot
     regression  y, x, controls, province, weight      x is the main variable; province: compare within provinces; weight: by residents
     groups      y, by                                 by: "kind", "region", "province", "first_vote", "first_occ", or a variable (four groups of equal size)
     ranking     y, n                                  the n highest and lowest districts
     trend       y, places, index                      up to five places over time; index: the first number of each place = 100
   A variable is {id, when, from, log}: id as in the codebook; when: a period such as "2024", "2025H2" or "na_pr_2024" (without it, we choose one);
   from: an earlier period, for a change; number: true for a change in the number of people or jobs, not in percent; log: for numbers of people and jobs.
   among (optional, for all but trend): only the districts of a province ("11"), a region ("honam") or a kind ("gu").
   A wrong description gives {ok: false, code, say}, so the AI can correct it. */
(function () {
  "use strict";
  const C = window.Calc, W = window.AIWORDS, T = window.TEXT;
  const AI = window.AI = {};
  const fail = (code, o) => { throw Object.assign(new Error(code), { code, o: o || {} }); };

  /* ---------- groups of districts ---------- */
  AI.REGIONS = { capital: ["11", "28", "41"], gangwon: ["51"], chungcheong: ["30", "36", "43", "44"], honam: ["29", "46", "52"], daegu: ["27", "47"], busan: ["26", "31", "48"], jeju: ["50"] };
  AI.TYPES = { gu: "구", si: "시", gun: "군" };
  const regionOf = {}; for (const r in AI.REGIONS) AI.REGIONS[r].forEach(p => { regionOf[p] = r; });
  const prov = u => App.U[u].p, region = u => regionOf[prov(u)], kind = u => Object.keys(AI.TYPES).find(k => App.U[u].ko.endsWith(AI.TYPES[k]));
  AI.region = region; AI.kind = kind;
  AI.ALL = App.districts.map(d => d.id);
  const among = a => {
    if (a == null || a === "" || a === "all") return AI.ALL;
    const f = AI.REGIONS[a] ? u => region(u) === a : AI.TYPES[a] ? u => kind(u) === a : App.U[a] && App.U[a].level === "province" ? u => prov(u) === a : fail("among", { a });
    return AI.ALL.filter(f);
  };
  AI.amongName = a => AI.REGIONS[a] ? W.regions[a] : AI.TYPES[a] ? W.kinds[a] : App.name(a);

  /* ---------- variables ---------- */
  const year = (m, i) => Math.floor(App.M[m].t.x[i] + .001);
  /* numbers of people and jobs are very unequal between districts, so we use their logarithm, and percent for their changes */
  AI.canLog = m => App.isCount(m) && AI.ALL.every(u => (App.series(m, u) || []).every(v => v == null || v > 0));
  const byPercent = m => AI.canLog(m) || m === "apt_index";
  function variable(o, y) {
    if (typeof o === "string") o = { id: o };
    if (!o || !App.M[o.id] || App.isLead(o.id)) fail("measure", { id: o && o.id });
    const m = o.id, q = App.M[m], t = q.t; let i, from = null;
    if (o.when != null) { i = t.k.indexOf(String(o.when)); if (i < 0) fail("period", { label: q.label, when: o.when, keys: t.k }); }
    else if (!y) i = App.defaultPeriod(m);
    else if (App.isVote(m) && App.isVote(y.id)) i = y.i;
    else i = App.nearest(m, App.M[y.id].t.x[y.i], App.isVote(m) ? App.elections(m, "na_pr") : null);
    if (o.from != null) { from = t.k.indexOf(String(o.from)); if (!App.before(m, i).includes(from)) fail("from", { label: q.label, from: o.from, keys: App.before(m, i).map(j => t.k[j]) }); }
    const number = from != null && !!o.number && AI.canLog(m), form = from == null ? "level" : byPercent(m) && !number ? "pct" : "diff";
    const log = form === "level" && (o.log == null ? AI.canLog(m) : !!o.log);
    if (log && !AI.canLog(m)) fail("log", { label: q.label });
    const raw = u => form === "level" ? App.value(m, u, i) : form === "diff" ? App.change(m, u, from, i)
      : App.value(m, u, from) == null || App.value(m, u, i) == null ? null : 100 * (App.value(m, u, i) / App.value(m, u, from) - 1);
    return { id: m, i, from, form, log, raw, get: u => { const v = raw(u); return v == null ? null : log ? Math.log(v) : v; },
      dec: form === "pct" ? 1 : q.dec, unit: form === "pct" ? T.points : App.unit(m), suffix: form === "pct" ? "%" : form === "diff" ? App.unit(m) : q.suffix,
      label: q.label, period: form === "level" ? App.when(m, i) : (App.isVote(m) ? T.elections(t.type[i]) + " " : "") + T.span(App.short(m, from), App.short(m, i)),
      title: form === "level" ? T.mapTitle(q.label, App.when(m, i)) : T.changeTitle(q.label, App.isVote(m) ? T.elections(t.type[i]) : null, T.span(App.short(m, from), App.short(m, i))) + (number ? W.inNumber : form === "pct" ? W.inPercent : ""),
      text: W.label(m, form), spec: Object.assign({ id: m, when: t.k[i] }, from != null && { from: t.k[from] }, number && { number }, form === "level" && AI.canLog(m) && { log }) };
  }
  AI.variable = variable;
  const same = (a, b) => a.id === b.id && a.i === b.i && a.from === b.from;

  /* ---------- writing numbers ---------- */
  /* enough digits to show at least two that count: 3.2, 0.32, 0.032 */
  const digits = (v, dec) => { const a = Math.abs(v); return Math.max(dec, a >= 10 || !a ? 0 : a >= 1 ? 1 : Math.min(5, 1 - Math.floor(Math.log10(a)))); };
  AI.val = (x, v) => { const n = App.num(v, x.dec); return x.suffix === "%" ? n + "%" : x.suffix ? n + T.gap + x.suffix : n; };            /* a number of the variable: 44.3% */
  AI.diff = (x, d, dec) => App.num(d, dec == null ? digits(d, x.dec) : dec) + (x.unit ? T.gap + x.unit : "");                           /* a difference: 3.2 points */
  AI.r = v => App.num(v, 2);
  const signed = AI.signed = (v, dec) => { const s = App.num(Math.abs(v), dec); return (/^[0.]*$/.test(s) ? "" : v < 0 ? "\u2212" : "+") + s; };
  /* a round step near the usual distance between districts: 1, 2, 5, 10 ... */
  const round = s => { const p = 10 ** Math.floor(Math.log10(s)); return [1, 2, 5, 10].map(f => f * p).reduce((a, b) => Math.abs(Math.log(b / s)) < Math.abs(Math.log(a / s)) ? b : a); };
  /* what b means: y is so much higher where x is one step higher. With a logarithm, the step is "twice as many" and the effect on y is in percent. */
  function effect(x, y, b, lo, hi, sd) {
    const step = x.log ? Math.LN2 : round(sd), turn = v => y.log ? 100 * (Math.exp(v * step) - 1) : v * step;
    const as = y.log ? { dec: 0, unit: "%" } : y, e = turn(b), zero = (v, d) => /^[−0.]*$/.test(App.num(v, d)); let dec = digits(e, y.log ? 0 : y.dec);
    if (lo !== hi && lo * hi > 0 && (zero(turn(lo), dec) || zero(turn(hi), dec))) dec++;                    /* the end of a range that leaves out 0 should not look like 0 */
    return { step, value: e, dec, lo: turn(lo), hi: turn(hi), size: y.log ? App.num(Math.abs(e), dec) + "%" : AI.diff(y, Math.abs(e), dec),
      range: [turn(lo), turn(hi)].map(v => App.num(v, dec)), unit: as.unit, stepSize: x.log ? null : AI.diff(x, step, App.places(step)) };
  }

  /* ---------- cautions ---------- */
  /* measures that are parts of the same whole, or where one contains the other */
  const WHOLE = [App.BLOCS, App.OCCS, App.AGES.concat("p_65", "p_2039", "extinction"), ["emp_rate", "emp_rate_f", "emp_rate_m", "emp_rate_1529", "emp_rate_65"], ["emp_gap", "emp_rate_f", "emp_rate_m"],
    ["p_regular", "p_temp", "p_self_cen"], ["p_own", "p_rent"], ["p_mfg", "p_ship", "p_auto", "p_elec", "p_metal", "p_chem"], ["p_mfg", "p_constr", "p_hotel", "p_info", "p_health"],
    ["pop", "jobs", "births"], ["mig_net", "mig_net_rate", "mig_net_2039_rate"], ["births", "tfr"], ["p_frn", "p_frn_worker"], ["p_frn", "p_frn_marriage"], ["p_mfg_res", "p_prod"], ["wage_avg", "inc_avg"], ["sex_ratio", "sex_ratio_2039"]];
  const overlap = (a, b) => a.id === b.id || WHOLE.some(g => g.includes(a.id) && g.includes(b.id));
  function cautions(vars, used, all, more, alone) {
    const out = [], add = (code, text) => { if (text) out.push({ code, text }); }, y = vars[0], xs = vars.slice(1);
    (more || []).forEach(c => add(c[0], c[1]));
    xs.forEach(x => { if (overlap(x, y)) add("overlap", W.overlap(x, y, x.id === y.id)); });
    xs.forEach(x => {
      const a = year(x.id, x.i), b = year(y.id, y.i);
      if (a > b || b - a > 1) add("years", W.years(x, App.when(x.id, x.i), App.when(y.id, y.i), a > b));
    });
    vars.forEach(v => {
      if (v.from != null) App.cuts(v.id, v.from, v.i).forEach(t => add("cuts", W.cuts(v, t)));
      if (v.id === "apt_index" && v.form === "level") add("index", W.aptIndex);
      const f = k => used.filter(u => App.flag(v.id, u, v.i) === k || v.from != null && App.flag(v.id, u, v.from) === k).length;
      if (f(1)) add("imprecise", W.imprecise(v, f(1))); if (f(2)) add("partial", W.partial(v, f(2)));
    });
    const gone = all.filter(u => !used.includes(u) && !(alone || []).includes(u));
    if (alone && alone.length) add("alone", W.alone(alone.map(App.long)));
    if (gone.length) add("missing", W.missing(all.length - gone.length, all.length, gone.length <= 6 ? gone.map(App.long) : null));
    if (used.length < 30) add("few", W.few(used.length));
    return out.filter((c, i) => out.findIndex(d => d.text === c.text) === i);
  }

  /* ---------- the second look: does the result stay when we calculate it in another way? ----------
     rows: [{key, v, lo, hi, n, ...}], the first one is the main result. */
  function verdict(rows, isR) {
    /* control variables are there to change the result, so the row without them does not count here */
    const a = rows[0], sure = r => r.lo > 0 || r.hi < 0, away = r => Math.abs(r.v - a.v), other = rows.slice(1).filter(r => r.v != null && r.key !== "bare");
    if (!other.length) return null;
    const most = l => l.reduce((x, y) => away(y) > away(x) ? y : x), flips = other.filter(r => r.v * a.v < 0);
    if (isR) {
      const f = flips.filter(r => Math.abs(r.v) >= .1 && Math.abs(a.v) >= .1), c = other.filter(r => away(r) >= .2);
      return f.length ? { code: "sign", row: most(f) } : c.length ? { code: "size", row: most(c) } : { code: "same", row: most(other) };
    }
    if ([a, ...other].every(r => !sure(r))) return { code: "unclear", row: most(other) };
    const f = flips.filter(sure); if (f.length) return { code: "sign", row: most(f) };
    const g = other.filter(r => r.lo != null && sure(a) && !sure(r)); if (g.length) return { code: "gone", row: most(g) };
    const c = other.filter(r => away(r) > .5 * Math.abs(a.v) || r.lo != null && !sure(a) && sure(r));
    return c.length ? { code: "size", row: most(c) } : { code: "same", row: most(other) };
  }
  const look = (rows, isR, say) => { const v = verdict(rows, isR); return { rows, isR, verdict: v && v.code, row: v && v.row.key, say: v && say(v) }; };
  const counts = a => { const n = {}; a.forEach(k => { n[k] = (n[k] || 0) + 1; }); return n; };
  /* provinces with one district, such as 세종, say nothing about differences within a province */
  const grouped = d => { const n = counts(d.map(r => prov(r.u))); return d.filter(r => n[prov(r.u)] > 1); };
  const names = list => list.slice(0, 5).map(r => App.long(r.u));
  /* the numbers of residents closest in time, for the weights */
  const weigh = y => { const i = App.nearest("pop", App.M[y.id].t.x[y.i]); return { i, get: u => App.value("pop", u, i) }; };

  const rowsOf = (vars, us) => us.map(u => ({ u, v: vars.map(x => x.get(u)) })).filter(r => r.v.every(v => v != null && isFinite(v)));
  const col = (d, j) => d.map(r => r.v[j]);
  const enough = (d, least, all) => { if (d.length < least) fail("few", { n: d.length, all: all.length, least }); };
  const flat = (d, vars) => vars.forEach((x, j) => { if (!(C.sd(col(d, j)) > 1e-9)) fail("flat", { label: x.text }); });

  /* ---------- 1. how two measures go together ---------- */
  function relation(s) {
    const y = variable(s.y), x = variable(s.x, y), us = among(s.among); if (same(x, y)) fail("same");
    const d = rowsOf([y, x], us); enough(d, 10, us); flat(d, [y, x]);
    const X = l => [l.map(() => 1), col(l, 1)], m = C.ols(X(d), col(d, 0)), r = l => C.cor(col(l, 1), col(l, 0));
    const rho = C.spearman(col(d, 1), col(d, 0)), main = { key: "all", v: r(d), n: d.length }, rows = [main];
    const g = grouped(d), ps = g.map(a => prov(a.u));
    if (new Set(d.map(a => prov(a.u))).size > 1 && g.length >= 20) rows.push({ key: "within", v: C.cor(C.within(col(g, 1), ps), C.within(col(g, 0), ps)), n: g.length });
    const odd = d.map((a, i) => ({ u: a.u, c: m.cook[i] })).filter(a => a.c > 4 / d.length).sort((a, b) => b.c - a.c), isOdd = new Set(odd.map(a => a.u)), calm = d.filter(a => !isOdd.has(a.u));
    if (odd.length) rows.push({ key: "odd", v: r(calm), n: calm.length, names: names(odd), out: odd.length });
    const w = weigh(y); if (d.every(a => w.get(a.u))) rows.push({ key: "weight", v: C.cor(col(d, 1), col(d, 0), d.map(a => w.get(a.u))), n: d.length });
    const R = leaveOut(d, l => ({ v: r(l) }), main); if (R) rows.push(R);
    const e = effect(x, y, m.b[1], m.lo[1], m.hi[1], C.sd(col(d, 1)));
    const more = []; if (Math.abs(main.v - rho) >= .15) more.push(["shape", W.shape(AI.r(rho), AI.r(main.v))]);
    /* we color the region in the chart when the result depends on it */
    const mark = R && Math.abs(R.v - main.v) >= .1 ? R.region : null, without = mark && C.ols(X(d.filter(a => region(a.u) !== mark)), col(d.filter(a => region(a.u) !== mark), 0));
    return { vars: { y, x }, title: W.title.relation(x, y), n: d.length, of: us.length,
      say: [W.say.relation(x, y, main.v, AI.r(main.v)), Math.abs(main.v) >= .1 ? W.say.effect(x, y, e) : ""],
      stats: { r: main.v, rho, r2: main.v ** 2, slope: m.b[1], intercept: m.b[0], effect: e },
      line: [m.b[0], m.b[1]], mark, line2: without && [without.b[0], without.b[1]],
      rows: d.map((a, i) => ({ u: a.u, y: a.v[0], x: a.v[1], fit: m.fitted[i], res: m.resid[i] })), spread: Math.sqrt(C.mean(m.resid.map(v => v * v))),
      second: look(rows, true, v => W.verdict(v.code, rows, v.row, AI.r, true)),
      cautions: cautions([y, x], d.map(a => a.u), us, [["places", W.places]].concat(more)),
      spec: clean({ type: "relation", y: y.spec, x: x.spec, among: s.among }), weightYear: w.i };
  }
  /* the region whose districts change the result most when we leave them out */
  function leaveOut(d, f, main, k) {
    const rs = [...new Set(d.map(a => region(a.u)))]; if (rs.length < 2) return null;
    return rs.map(r => { const l = d.filter(a => region(a.u) !== r); if (l.length < Math.max(20, (k || 2) + 10)) return null; const a = f(l); return a && a.v != null ? Object.assign({ key: "region", region: r, n: l.length, out: d.length - l.length }, a) : null; })
      .filter(Boolean).reduce((a, b) => !a || Math.abs(b.v - main.v) > Math.abs(a.v - main.v) ? b : a, null);
  }

  /* ---------- 2. regression ---------- */
  function regression(s) {
    const y = variable(s.y), x = variable(s.x, y), us = among(s.among), cs = (s.controls || []).map(c => variable(c, y)), vars = [y, x, ...cs];
    if (cs.length > 6) fail("controls");
    vars.forEach((a, i) => vars.slice(i + 1).forEach(b => { if (same(a, b)) fail("same", { label: a.text }); }));
    const w = weigh(y), full = rowsOf(vars, us).filter(a => w.get(a.u)), k = 2 + cs.length;
    /* one regression: which of the districts d, which control variables, with province effects or not, with weights or not */
    const fit = (d, o) => {
      if (o.province) d = grouped(d);
      const ps = o.province ? [...new Set(d.map(a => prov(a.u)))] : [], cols = o.bare ? [1] : vars.slice(1).map((_, j) => j + 1);
      const dummies = ps.slice(1).map(p => d.map(a => prov(a.u) === p ? 1 : 0)), X = [d.map(() => 1), ...cols.map(j => col(d, j)), ...dummies];
      if (d.length < X.length + 8) return { few: X.length + 8, n: d.length };
      const ws = o.weight ? d.map(a => w.get(a.u)) : null, m = C.ols(X, col(d, 0), ws); if (m.bad != null) return { bad: m.bad };
      return Object.assign(m, { d, ws, provinces: ps.length, others: [X[0], ...X.slice(2)], v: m.b[1], l: m.lo[1], h1: m.hi[1] });
    };
    const o = { province: !!s.province, weight: !!s.weight };
    enough(full, 10 + k, us); flat(full, vars);
    if (o.province && new Set(grouped(full).map(a => prov(a.u))).size < 2) fail("province");
    const m = fit(full, o); if (m.few) fail("few", { n: m.n, all: us.length, least: m.few }); if (m.bad != null) fail("collinear", { label: m.bad > 0 && m.bad <= cs.length + 1 ? vars[m.bad].text : x.text });
    const d = m.d, row = (key, r, more) => r.b ? Object.assign({ key, v: r.b[1], lo: r.lo[1], hi: r.hi[1], n: r.n }, more) : null, main = row("all", m), rows = [main];
    if (cs.length) rows.push(row("bare", fit(full, { ...o, bare: true })));
    if (new Set(full.map(a => prov(a.u))).size > 1 && grouped(full).length >= 20) rows.push(row(o.province ? "without" : "within", fit(full, { ...o, province: !o.province })));
    const odd = d.map((a, i) => ({ u: a.u, c: m.cook[i] })).filter(a => a.c > 4 / d.length).sort((a, b) => b.c - a.c), isOdd = new Set(odd.map(a => a.u));
    if (odd.length) rows.push(row("odd", fit(d.filter(a => !isOdd.has(a.u)), o), { names: names(odd), out: odd.length }));
    rows.push(row(o.weight ? "unweighted" : "weight", fit(full, { ...o, weight: !o.weight })));
    const R = leaveOut(d, l => { const r = fit(l, o); return r.b ? { v: r.b[1], lo: r.lo[1], hi: r.hi[1], n: r.n } : null; }, main, m.k); if (R) rows.push(R);
    const ok = rows.filter(Boolean);

    /* the chart: y and x after we took out what the other variables explain; the slope of the line is the result */
    const rest = j => m.others.length > 1 ? C.ols(m.others, col(d, j), m.ws).resid.map(v => v + C.mean(col(d, j), m.ws)) : col(d, j), ay = rest(0), ax = rest(1);
    const sd = vars.map((_, j) => C.sd(col(d, j))), e = effect(x, y, m.b[1], m.lo[1], m.hi[1], sd[1]), clear = m.lo[1] > 0 || m.hi[1] < 0;
    /* how much of x the control variables already explain: above 5, we can hardly tell their effects apart */
    const vif = vars.slice(1).map((v, j) => { if (!cs.length) return 1; const r = C.ols([m.others[0], ...vars.slice(1).map((_, i) => i).filter(i => i !== j).map(i => col(d, i + 1))], col(d, j + 1)); return 1 / (1 - r.r2); });
    const more = vif.some(v => v > 5) ? [["strong", W.strong(vars.slice(1).filter((_, j) => vif[j] > 5), vif[0] > 5)]] : [], alone = o.province ? full.filter(a => !d.some(b => b.u === a.u)).map(a => a.u) : [];
    if (o.weight) more.push(["weight", W.weighted(App.when("pop", w.i))]);
    const at = (d2, v) => C.mean(v, m.ws);
    return { vars: { y, x, controls: cs }, title: W.title.regression(x, y), n: d.length, of: us.length, province: o.province, weight: o.weight, provinces: m.provinces,
      say: [W.say.regression(x, y, e, clear, cs, o), clear ? "" : W.say.unclear, W.say.fit(App.num(100 * m.r2, 0))],
      stats: { b: m.b[1], se: m.se[1], lo: m.lo[1], hi: m.hi[1], p: m.p[1], r2: m.r2, adj: m.adj, df: m.df, effect: e, clear },
      table: vars.slice(1).map((v, j) => ({ v, b: m.b[j + 1], se: m.se[j + 1], lo: m.lo[j + 1], hi: m.hi[j + 1], p: m.p[j + 1], beta: m.b[j + 1] * sd[j + 1] / sd[0], blo: m.lo[j + 1] * sd[j + 1] / sd[0], bhi: m.hi[j + 1] * sd[j + 1] / sd[0], vif: vif[j] }))
        .concat({ v: null, b: m.b[0], se: m.se[0], lo: m.lo[0], hi: m.hi[0], p: m.p[0] }),
      line: [at(d, ay) - m.b[1] * at(d, ax), m.b[1]], mark: R && verdict([main, R], false) && verdict([main, R], false).code !== "same" && verdict([main, R], false).code !== "unclear" ? R.region : null, adjusted: m.others.length > 1,
      rows: d.map((a, i) => ({ u: a.u, y: ay[i], x: ax[i], raw: a.v, fit: m.fitted[i], res: m.resid[i] })), spread: Math.sqrt(C.mean(m.resid.map(v => v * v))),
      second: look(ok, false, v => W.verdict(v.code, ok, v.row, b => signed(effect(x, y, b, b, b, sd[1]).value, e.dec) + (y.log ? "%" : y.unit ? T.gap + y.unit : ""), false)), perStep: b => effect(x, y, b, b, b, sd[1]).value,
      cautions: cautions(vars, d.map(a => a.u), us, [["places", W.places]].concat(more), alone),
      spec: clean({ type: "regression", y: y.spec, x: x.spec, controls: cs.length ? cs.map(c => c.spec) : null, province: o.province || null, weight: o.weight || null, among: s.among }), weightYear: w.i };
  }

  /* ---------- 3. groups of districts ---------- */
  function groups(s) {
    const y = variable(Object.assign({}, typeof s.y === "string" ? { id: s.y } : s.y, { log: false })), us = among(s.among), by = s.by;
    let list, of, x = null, cuts = null, when = null;
    if (by === "kind") { list = ["gu", "si", "gun"].map(k => [k, W.kinds[k]]); of = kind; }
    else if (by === "region") { list = Object.keys(AI.REGIONS).map(k => [k, W.regions[k]]); of = region; }
    else if (by === "province") { list = App.provinces.map(p => [p.id, App.name(p.id)]); of = prov; }
    else if (by === "first_vote" || by === "first_occ") {
      const q = App.M[by], yr = App.M[y.id].t.x[y.i], i = s.when != null ? q.t.k.indexOf(String(s.when)) : App.isVote(by) && App.isVote(y.id) ? y.i : App.nearest(by, yr, App.isVote(by) ? App.elections(by, "na_pr") : null);
      if (i < 0) fail("period", { label: q.label, when: s.when, keys: q.t.k });
      when = i; list = q.of.map(m => [m, App.group(m)]); of = u => { const f = App.first(by, u, i); return f && f.m; };
    } else if (by && (typeof by === "object" || App.M[by])) {
      x = variable(Object.assign({}, typeof by === "string" ? { id: by } : by, { log: false }), y); if (same(x, y)) fail("same");
      const v = us.filter(u => y.get(u) != null).map(x.get).filter(a => a != null); if (v.length < 20) fail("few", { n: v.length, all: us.length, least: 20 });
      cuts = [.25, .5, .75].map(p => C.quantile(v, p)); of = u => { const a = x.get(u); return a == null ? null : "q" + (1 + cuts.filter(c => a > c).length); };
      list = [1, 2, 3, 4].map(k => ["q" + k, W.quarter(k, x, AI.val(x, k === 1 ? Math.min(...v) : cuts[k - 2]), AI.val(x, k === 4 ? Math.max(...v) : cuts[k - 1]))]);
    } else fail("by", { by });
    const d = us.map(u => ({ u, v: [y.get(u)], g: of(u) })).filter(a => a.v[0] != null && a.g != null); enough(d, 10, us); flat(d, [y]);
    const gs = list.map(([key, name]) => { const v = d.filter(a => a.g === key).map(a => a.v[0]); return v.length ? { key, name, n: v.length, mean: C.mean(v), median: C.median(v), min: Math.min(...v), max: Math.max(...v), q1: C.quantile(v, .25), q3: C.quantile(v, .75) } : null; }).filter(Boolean);
    if (gs.length < 2) fail("onegroup");
    const mean = C.mean(col(d, 0)), total = d.reduce((t, a) => t + (a.v[0] - mean) ** 2, 0), between = gs.reduce((t, g) => t + g.n * (g.mean - mean) ** 2, 0);
    /* the two groups that we compare: the lowest and the highest quarter, or the groups with the lowest and the highest average */
    const big = gs.filter(g => g.n >= 5), c = x ? [gs[0], gs[gs.length - 1]] : big.length > 1 ? [big.reduce((a, b) => b.mean < a.mean ? b : a), big.reduce((a, b) => b.mean > a.mean ? b : a)] : null;
    let second = null, w = weigh(y);
    if (c && c[0] !== c[1]) {
      const [lo, hi] = c, two = d.filter(a => a.g === lo.key || a.g === hi.key), D = l => l.map(a => a.g === hi.key ? 1 : 0), row = (key, m, n) => m.bad != null ? null : { key, v: m.b[1], lo: m.lo[1], hi: m.hi[1], n };
      const m = C.ols([two.map(() => 1), D(two)], col(two, 0)), rows = [row("all", m, two.length), { key: "median", v: hi.median - lo.median, n: two.length }];
      /* a province helps only if it has districts of both groups */
      const both = two.filter(a => two.some(b => prov(b.u) === prov(a.u) && b.g !== a.g)), ps = [...new Set(both.map(a => prov(a.u)))];
      if (!["region", "province"].includes(by) && !(s.among && App.U[s.among]) && ps.length > 1 && both.length >= ps.length + 10 && new Set(both.map(a => a.g)).size === 2)
        rows.push(row("within", C.ols([both.map(() => 1), D(both), ...ps.slice(1).map(p => both.map(a => prov(a.u) === p ? 1 : 0))], col(both, 0)), both.length));
      if (two.every(a => w.get(a.u))) rows.push(row("weight", C.ols([two.map(() => 1), D(two)], col(two, 0), two.map(a => w.get(a.u))), two.length));
      const ok = rows.filter(Boolean); second = Object.assign(look(ok, false, v => W.verdict(v.code, ok, v.row, b => signed(b, digits(ok[0].v, y.dec)) + (y.unit ? T.gap + y.unit : ""), false)), { pair: [lo, hi], dec: digits(ok[0].v, y.dec) });
    }
    return { vars: { y, x }, title: W.title.groups(y, x ? W.byQuarter(x) : W.by[by]), n: d.length, of: us.length, groups: gs, by: x ? "quarter" : by, cuts, when, mean,
      say: [c ? W.say.groups(y, x, c[1].name, c[0].name, AI.val(y, c[1].mean), AI.val(y, c[0].mean), !x && big.length < gs.length) : "", W.say.between(App.num(100 * between / total, 0))],
      stats: { share: between / total, mean }, rows: d.map(a => ({ u: a.u, y: a.v[0], g: a.g })), second,
      cautions: cautions(x ? [y, x] : [y], d.map(a => a.u), us, [["each", W.each]].concat(x ? [["places", W.places]] : [], when != null ? [["first", W.firstWhen(App.when(by, when))]] : [])),
      spec: clean({ type: "groups", y: bareSpec(y), by: x ? bareSpec(x) : by, when: when != null ? App.M[by].t.k[when] : null, among: s.among }), weightYear: w.i };
  }
  const bareSpec = v => { const o = Object.assign({}, v.spec); delete o.log; return o; };

  /* ---------- 4. the highest and the lowest districts ---------- */
  function ranking(s) {
    const y = variable(Object.assign({}, typeof s.y === "string" ? { id: s.y } : s.y, { log: false })), us = among(s.among), n = Math.max(3, Math.min(30, Math.round(s.n || 10)));
    const d = rowsOf([y], us); enough(d, 5, us); flat(d, [y]);
    const v = col(d, 0), rows = d.map(a => ({ u: a.u, y: a.v[0] })).sort((a, b) => b.y - a.y || (a.u < b.u ? -1 : 1)); rows.forEach((r, i) => { r.rank = i && rows[i - 1].y === r.y ? rows[i - 1].rank : i + 1; r.flag = App.flag(y.id, r.u, y.i); });
    const st = { mean: C.mean(v), median: C.median(v), min: Math.min(...v), max: Math.max(...v), sd: C.sd(v) }, top = rows[0], low = rows[rows.length - 1];
    return { vars: { y }, title: y.title, n: d.length, of: us.length, top: n, rows, stats: st, second: null,
      say: [W.say.ranking(y, App.long(top.u), AI.val(y, top.y), App.long(low.u), AI.val(y, low.y)), W.say.middle(AI.val(y, st.median))].concat(y.form === "level" ? "" : W.say.rose(v.filter(a => a > 0).length, v.filter(a => a < 0).length)),
      cautions: cautions([y], d.map(a => a.u), us, []), spec: clean({ type: "ranking", y: bareSpec(y), n, among: s.among }) };
  }

  /* ---------- 5. places over time ---------- */
  AI.middle = (m, i) => { const v = AI.ALL.map(u => App.value(m, u, i)).filter(a => a != null); return v.length ? C.median(v) : null; };
  function trend(s) {
    const o = typeof s.y === "string" ? { id: s.y } : s.y || {}, m = o.id; if (!App.M[m] || App.isLead(m)) fail("measure", { id: m });
    const q = App.M[m], type = App.isVote(m) ? (s.election || "na_pr") : null; if (type && !T.types[type]) fail("election", { type });
    const places = [...new Set(s.places && s.places.length ? s.places : ["00"])]; if (places.length > 5) fail("places");
    places.forEach(u => { if (u !== "median" && !App.U[u]) fail("place", { u }); });
    let idx = type ? App.elections(m, type) : q.t.k.map((_, i) => i);
    const start = o.from != null ? q.t.k.indexOf(String(o.from)) : 0, end = o.when != null ? q.t.k.indexOf(String(o.when)) : q.t.k.length - 1;
    if (start < 0 || end < 0) fail("period", { label: q.label, when: start < 0 ? o.from : o.when, keys: idx.map(i => q.t.k[i]) });
    idx = idx.filter(i => i >= start && i <= end); if (idx.length < 2) fail("span", { label: q.label });
    const index = !!s.index; if (index && !byPercent(m)) fail("index", { label: q.label });
    const lines = places.map(u => {
      const raw = idx.map(i => u === "median" ? AI.middle(m, i) : App.value(m, u, i)), ok = raw.map((v, j) => j).filter(j => raw[j] != null); if (ok.length < 2) fail("noseries", { name: App.name(u), label: q.label });
      const a = ok[0], b = ok[ok.length - 1], y = index ? raw.map(v => v == null ? null : 100 * v / raw[a]) : raw;
      return { u, name: App.long(u), raw, y, a, b, change: byPercent(m) ? 100 * (raw[b] / raw[a] - 1) : Math.round((raw[b] - raw[a]) * 1000) / 1000 };
    });
    const say = (v, d) => App.num(v, d == null ? q.dec : d) + (q.suffix === "%" ? "%" : q.suffix ? T.gap + q.suffix : "");
    const v = { id: m, i: idx[idx.length - 1], from: idx[0], form: "level", dec: q.dec, suffix: q.suffix, unit: App.unit(m), label: q.label, title: q.label, text: W.label(m, "level") };
    const cuts = App.cuts(m, idx[0], idx[idx.length - 1]).map(t => ["cuts", t]), bad = lines.filter(l => l.u !== "median" && idx.some(i => App.flag(m, l.u, i) === 1));
    return { vars: { y: v }, title: W.title.trend(q.label, type ? T.elections(type) : null), n: places.length, of: null, idx, index, lines, election: type, percent: byPercent(m),
      say: lines.map(l => W.say.trend(l.name, App.short(m, idx[l.a]), say(l.raw[l.a]), App.short(m, idx[l.b]), say(l.raw[l.b]), byPercent(m) ? (l.change < 0 ? "\u2212" : "+") + App.num(Math.abs(l.change), 1) + "%" : App.fmtChange(m, l.change))),
      cautions: cuts.concat(bad.length ? [["imprecise", W.impreciseLines(bad.map(l => l.name))]] : [], index ? [["index", W.indexed]] : m === "apt_index" ? [["index", W.aptIndex]] : []).map(([code, text]) => ({ code, text })), second: null,
      spec: clean({ type: "trend", y: Object.assign({ id: m }, o.from != null && { from: o.from }, o.when != null && { when: o.when }), places, election: type, index: index || null }) };
  }

  const clean = o => { const r = {}; for (const k in o) if (o[k] != null && o[k] !== "" && o[k] !== "all") r[k] = o[k]; return r; };
  const RUN = { relation, regression, groups, ranking, trend };
  AI.run = spec => {
    try {
      if (!spec || !RUN[spec.type]) fail("type");
      const a = RUN[spec.type](spec); a.ok = true; a.type = spec.type; a.say = a.say.filter(Boolean); a.amongName = a.spec.among ? AI.amongName(a.spec.among) : null;
      a.r = AI.rcode ? AI.rcode(a) : null; return a;
    } catch (e) {
      if (!e.code) throw e;
      return { ok: false, code: e.code, say: W.errors[e.code](e.o) };
    }
  };
  /* what the AI gets back: the numbers and the sentences without the rows of the chart. Four digits are enough for everything but counts. */
  const short = v => typeof v === "number" ? (Number.isInteger(v) || Math.abs(v) >= 1e4 ? Math.round(v) : +v.toPrecision(4)) : Array.isArray(v) ? v.map(short) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x != null).map(([k, x]) => [k, short(x)])) : v;
  /* every number over time; for a long series, such as quarters, the last one of each year */
  const series = a => { const m = a.vars.y.id, k = a.idx.map((_, j) => j), use = k.length <= 40 ? k : k.filter(j => j === k.length - 1 || year(m, a.idx[j]) !== year(m, a.idx[j + 1])); return a.lines.map(l => ({ place: l.name, change_first_to_last: Object.assign({ [a.vars.y.suffix === "%" ? "points" : "number"]: Math.round((l.raw[l.b] - l.raw[l.a]) * 1000) / 1000 }, a.percent && { percent: l.change }), values: Object.fromEntries(use.filter(j => l.raw[j] != null).map(j => [App.M[m].t.k[a.idx[j]], l.raw[j]])) })); };
  /* the place of each district among all districts in the last period, from the highest number */
  const ranks = a => { const m = a.vars.y.id, i = a.idx[a.idx.length - 1], all = AI.ALL.map(u => App.value(m, u, i)).filter(v => v != null); return a.lines.filter(l => AI.ALL.includes(l.u) && App.value(m, l.u, i) != null).map(l => ({ place: l.name, period: App.M[m].t.k[i], rank_from_highest: 1 + all.filter(v => v > App.value(m, l.u, i)).length, of: all.length })); };
  AI.short = a => !a.ok ? a : short({ ok: true, title: a.title, unit: a.vars.y.suffix || null, spec: a.spec, districts: a.of == null ? null : a.n, of: a.of, sentences: a.say, stats: a.stats,
    table: a.table && a.table.filter(t => t.v).map(t => ({ variable: t.v.title, b: t.b, lo: t.lo, hi: t.hi, p: t.p, standardized: t.beta })), groups: a.groups && a.groups.map(g => ({ name: g.name, n: g.n, mean: g.mean, median: g.median })),
    highest: a.top && a.rows.slice(0, a.top).map(r => [App.long(r.u), r.y]), lowest: a.top && a.rows.slice(-a.top).map(r => [App.long(r.u), r.y]), series: a.lines && series(a), ranks: a.lines && ranks(a),
    second_look: a.second && { say: a.second.say, rows: a.second.rows.map(r => ({ row: W.row(r, a), value: r.v, lo: r.lo, hi: r.hi, n: r.n })) }, cautions: a.cautions.map(c => c.text) });
})();

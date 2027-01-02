/* Draws an answer of AI.run: the charts, the map and the tables. */
(function () {
  "use strict";
  const { el } = App, AI = window.AI, W = window.AIWORDS, U = W.ui, T = window.TEXT, G = window.MAP, C = window.Calc;
  const Show = window.Show = {};
  const DOT = "#3398e1", MARK = "#c2410c", INK = "#1c1917", LINES = ["#3398e1", "#c2410c", "#6a2cc4", "#1f8a5b", "#d6489a"];

  /* ---------- axes ---------- */
  const nice = r => { const p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  const width = s => s.length + .8 * (s.match(/[가-힣]/g) || []).length;
  /* ticks of variable v between lo and hi; with a logarithm, the numbers themselves: 50,000, 100,000, 200,000 */
  function axis(v, lo, hi, n) {
    if (v.log) {
      const t = []; for (let p = Math.floor(lo / Math.LN10); p <= Math.ceil(hi / Math.LN10); p++) [1, 2, 5].forEach(f => { const x = f * 10 ** p; if (Math.log(x) >= lo && Math.log(x) <= hi) t.push(x); });
      const few = t.length > n + 2 ? t.filter(x => /^[15]/.test(x.toExponential())) : t;
      return { lo, hi, t: few.map(x => ({ at: Math.log(x), s: T.big(x, x, x, "") || App.num(x, 0) })) };
    }
    const st = nice((hi - lo) / n), t = [], a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st, max = Math.max(Math.abs(a), Math.abs(b));
    for (let x = a; x <= b + st / 2; x += st) { const y = +x.toPrecision(12), big = T.big(y, st, max, v.suffix); t.push({ at: y, s: big != null ? big : App.num(y, App.places(st)) + (v.suffix === "%" ? "%" : "") }); }
    return { lo: a, hi: b, t };
  }
  const label = (v, more) => v.title + (v.log ? U.logAxis : "") + (v.suffix && v.suffix !== "%" ? " (" + v.suffix + ")" : "") + (more || "");
  const dotKey = c => el("i", { class: "dot", style: "background:" + c });
  const line = (v, name) => el("div", { class: "r two" }, el("b", null, v), el("span", null, name));
  const place = e => [e.clientX, e.clientY];

  /* ---------- scatter plot ---------- */
  Show.scatter = (box, a, state) => {
    const { x, y } = a.vars, rows = a.rows, adj = a.adjusted ? U.adjustedAxis : "", region = a.mark && W.regions[a.mark];
    const w = Math.max(280, box.clientWidth), H = Math.round(Math.min(460, Math.max(300, w * .68)));
    const xs = rows.map(r => r.x), ys = rows.map(r => r.y), pad = (lo, hi, v) => v.log ? [lo - .05 * (hi - lo), hi + .05 * (hi - lo)] : [lo, hi];
    const ax = axis(x, ...pad(Math.min(...xs), Math.max(...xs), x), w < 480 ? 4 : 6), ay = axis(y, ...pad(Math.min(...ys), Math.max(...ys), y), 5);
    const L = Math.max(...ay.t.map(t => width(t.s))) * 6.8 + 12, R = 12, top = 10, B = 24;
    const X = v => L + 8 + (v - ax.lo) / (ax.hi - ax.lo) * (w - L - R - 16), Y = v => top + (ay.hi - v) / (ay.hi - ay.lo) * (H - top - B);
    const svg = el("svg", { viewBox: `0 0 ${w} ${H}`, height: H, role: "img", "aria-label": a.title + ". " + a.say[0] });
    ay.t.forEach(t => svg.append(el("line", { class: "grid", x1: L, x2: w - R, y1: Y(t.at), y2: Y(t.at) }), el("text", { x: L - 6, y: Y(t.at) + 4, "text-anchor": "end" }, t.s)));
    ax.t.forEach(t => svg.append(el("line", { class: "grid", x1: X(t.at), x2: X(t.at), y1: top, y2: H - B }), el("text", { x: X(t.at), y: H - 6, "text-anchor": "middle" }, t.s)));
    const color = r => a.mark && AI.region(r.u) === a.mark ? MARK : DOT;
    rows.slice().sort((p, q) => (color(p) === MARK) - (color(q) === MARK)).forEach(r => svg.append(el("circle", { cx: X(r.x).toFixed(1), cy: Y(r.y).toFixed(1), r: 4.5, fill: color(r), "fill-opacity": .78, stroke: "#fff", "stroke-width": 1 })));
    /* the lines end where the districts end, and stay inside the chart */
    const fit = (l, dash, use) => {
      const v = xs.filter((_, i) => use(rows[i])); let p = Math.min(...v), q = Math.max(...v); const f = z => l[0] + l[1] * z;
      [ay.lo, ay.hi].forEach(b => { if (!l[1]) return; const z = (b - l[0]) / l[1]; if (z > p && z < q) { if ((f(p) - b) * (b === ay.lo ? 1 : -1) < 0) p = z; else q = z; } });
      svg.append(el("line", { class: "fit", x1: X(p), x2: X(q), y1: Y(f(p)), y2: Y(f(q)), stroke: INK, "stroke-width": 2, "stroke-dasharray": dash, "stroke-linecap": dash ? "butt" : "round" }));
    };
    if (a.line2) fit(a.line2, "6 4", r => AI.region(r.u) !== a.mark);
    fit(a.line, null, () => true);
    const over = el("g"), hover = el("circle", { r: 6.5, fill: "none", stroke: INK, "stroke-width": 1.5, visibility: "hidden" }); svg.append(over, hover);
    const mark = () => {
      over.replaceChildren(); const r = rows.find(r => r.u === state.u); if (!r) return;
      const s = App.long(r.u), right = X(r.x) + 12 + width(s) * 6.8 > w - R, px = X(r.x), py = Y(r.y);
      over.append(el("circle", { cx: px, cy: py, r: 6.5, fill: color(r), stroke: INK, "stroke-width": 2 }), el("text", { class: "name", x: px + (right ? -11 : 11), y: Math.max(top + 12, py - 8), "text-anchor": right ? "end" : "start" }, s));
    };
    mark(); state.draw = mark;
    const near = e => {
      const b = svg.getBoundingClientRect(), k = w / b.width, px = (e.clientX - b.left) * k, py = (e.clientY - b.top) * k; let best = null, d = 24 * 24;
      rows.forEach(r => { const q = (X(r.x) - px) ** 2 + (Y(r.y) - py) ** 2; if (q < d) { d = q; best = r; } }); return best;
    };
    const off = () => { hover.setAttribute("visibility", "hidden"); App.tip(null); };
    svg.addEventListener("pointermove", e => {
      const r = near(e); if (!r) return off();
      hover.setAttribute("cx", X(r.x)); hover.setAttribute("cy", Y(r.y)); hover.setAttribute("visibility", "visible"); App.tip(Show.about(a, r), ...place(e));
    });
    svg.addEventListener("pointerleave", off);
    svg.addEventListener("click", e => { const r = near(e); state.pick(r && r.u !== state.u ? r.u : null); });
    const keys = region ? el("ul", { class: "keys" }, el("li", null, dotKey(MARK), region), el("li", null, dotKey(DOT), U.others),
      el("li", null, App.key(INK), U.lineAll), a.line2 ? el("li", null, App.key(INK, "6 4"), U.lineWithout(region)) : null) : null;
    box.append(...[keys, el("p", { class: "axis" }, "↑ " + label(y, adj)), svg, el("p", { class: "axis end" }, label(x, adj) + " →"), a.adjusted ? el("p", { class: "note" }, U.adjustedNote) : null].filter(Boolean));
  };
  /* what the box at the mouse says about a district */
  Show.about = (a, r) => {
    const vs = [a.vars.x, a.vars.y].filter(Boolean), out = [el("div", { class: "t" }, App.long(r.u)), ...vs.map(v => { const n = v.raw(r.u); return line(n == null ? T.noNumber : AI.val(v, n), v.label); })];
    if (r.res != null) out.push(line(gap(a, r), U.heads.res));
    return out;
  };
  /* the number minus what the analysis expects; with a logarithm, in percent */
  const gap = (a, r) => { const y = a.vars.y, d = y.log ? 100 * (Math.exp(r.res) - 1) : r.res, s = y.log ? App.num(Math.abs(d), 1) + "%" : AI.diff(y, Math.abs(d), Math.max(y.dec, 0)); return (d < 0 ? "\u2212" : "+") + s; };
  const expected = (a, r) => AI.val(a.vars.y, a.vars.y.log ? Math.exp(r.fit) : r.fit);

  /* ---------- groups: one strip of dots for each group ---------- */
  Show.strip = (box, a, state) => {
    const y = a.vars.y, v = a.rows.map(r => r.y), w = Math.max(280, box.clientWidth), ax = axis(y, Math.min(...v), Math.max(...v), w < 480 ? 4 : 6), row = 52, H = a.groups.length * row + 26, L = 8, R = 14;
    const X = z => L + 6 + (z - ax.lo) / (ax.hi - ax.lo) * (w - L - R - 12), svg = el("svg", { viewBox: `0 0 ${w} ${H}`, height: H, role: "img", "aria-label": a.title + ". " + a.say[0] }), at = [];
    ax.t.forEach(t => svg.append(el("line", { class: "grid", x1: X(t.at), x2: X(t.at), y1: 0, y2: H - 22 }), el("text", { x: X(t.at), y: H - 5, "text-anchor": "middle" }, t.s)));
    a.groups.forEach((g, i) => {
      const t = i * row, mid = t + 34;
      svg.append(el("rect", { x: X(g.q1), y: mid - 12, width: Math.max(1, X(g.q3) - X(g.q1)), height: 24, rx: 4, fill: "#e8e6e5" }));
      a.rows.filter(r => r.g === g.key).forEach((r, j) => { const py = mid + ((j * .618) % 1 - .5) * 16; at.push({ r, px: X(r.y), py }); svg.append(el("circle", { cx: X(r.y).toFixed(1), cy: py.toFixed(1), r: 4, fill: DOT, "fill-opacity": .7, stroke: "#fff", "stroke-width": .8 })); });
      svg.append(el("line", { x1: X(g.mean), x2: X(g.mean), y1: mid - 14, y2: mid + 14, stroke: "#fff", "stroke-width": 6 }), el("line", { x1: X(g.mean), x2: X(g.mean), y1: mid - 14, y2: mid + 14, stroke: INK, "stroke-width": 3 }),
        el("text", { class: "name", x: L, y: t + 15 }, el("tspan", null, g.name), el("tspan", { class: "dim", dx: 8 }, `${U.heads.mean} ${AI.val(y, g.mean)}, ${U.count(g.n)}`)));
    });
    const over = el("g"); svg.append(over);
    const mark = () => { over.replaceChildren(); const q = at.find(q => q.r.u === state.u); if (q) { const s = App.long(q.r.u), right = q.px + 12 + width(s) * 6.8 > w; over.append(el("circle", { cx: q.px, cy: q.py, r: 6, fill: DOT, stroke: INK, "stroke-width": 2 }), el("text", { class: "name", x: q.px + (right ? -10 : 10), y: q.py + 4, "text-anchor": right ? "end" : "start" }, s)); } };
    mark(); state.draw = mark;
    const near = e => { const b = svg.getBoundingClientRect(), k = w / b.width, px = (e.clientX - b.left) * k, py = (e.clientY - b.top) * k; let best = null, d = 400; at.forEach(q => { const z = (q.px - px) ** 2 + (q.py - py) ** 2; if (z < d) { d = z; best = q; } }); return best; };
    svg.addEventListener("pointermove", e => { const q = near(e); App.tip(q && Show.about(a, q.r), ...place(e)); });
    svg.addEventListener("pointerleave", () => App.tip(null));
    svg.addEventListener("click", e => { const q = near(e); state.pick(q && q.r.u !== state.u ? q.r.u : null); });
    box.append(el("p", { class: "axis" }, label(y)), svg, el("p", { class: "note" }, U.stripNote));
  };

  /* ---------- regression: the standardized result of each variable, with its 95% range ---------- */
  Show.effects = (box, a) => {
    const t = a.table.filter(r => r.v), w = Math.max(280, box.clientWidth), row = 44, H = t.length * row + 26, ax = axis({ suffix: "", log: false }, Math.min(0, ...t.map(r => r.blo)), Math.max(0, ...t.map(r => r.bhi)), w < 480 ? 4 : 6);
    const X = z => 14 + (z - ax.lo) / (ax.hi - ax.lo) * (w - 32), svg = el("svg", { viewBox: `0 0 ${w} ${H}`, height: H, role: "img", "aria-label": U.effects });
    ax.t.forEach(k => svg.append(el("line", { class: k.at === 0 ? "zero" : "grid", x1: X(k.at), x2: X(k.at), y1: 0, y2: H - 22 }), el("text", { x: X(k.at), y: H - 5, "text-anchor": "middle" }, k.s)));
    t.forEach((r, i) => { const mid = i * row + 29, c = i ? "#78716c" : DOT; svg.append(el("text", { class: "name", x: 6, y: i * row + 15 }, r.v.label), el("line", { x1: X(r.blo), x2: X(r.bhi), y1: mid, y2: mid, stroke: c, "stroke-width": 2, "stroke-linecap": "round" }), el("circle", { cx: X(r.beta), cy: mid, r: 5, fill: c, stroke: "#fff", "stroke-width": 2 })); });
    /* one number of digits for each row, from its standard error */
    const dec = r => Math.max(0, Math.min(6, 2 - Math.floor(Math.log10(r.se)))), n = (v, r) => App.num(v, dec(r)), h = U.heads, td = (s, c) => el("td", { class: c || "n" }, s);
    box.append(svg, el("p", { class: "note" }, U.effectsNote), el("div", { class: "scroll whole" }, el("table", null,
      el("thead", null, el("tr", null, el("th", null, h.variable), [h.b, h.se, h.range, h.p, h.beta].map(s => el("th", { class: "n" }, s)))),
      el("tbody", null, a.table.map(r => el("tr", null, td(r.v ? r.v.title + (r.v.log ? U.log : "") : U.constant, "wrap"), td(n(r.b, r)), td(n(r.se, r)), td(U.range(n(r.lo, r), n(r.hi, r))), td(r.p < .001 ? "< 0.001" : App.num(r.p, 3)), td(r.v ? App.num(r.beta, 2) : ""))),
        a.province ? el("tr", null, el("td", { colspan: 6 }, U.fe(a.provinces))) : null))), el("p", { class: "note" }, U.model(a.n, App.num(a.stats.r2, 2), App.num(a.stats.adj, 2))));
  };

  /* ---------- ranking: bars ---------- */
  Show.bars = (box, a) => {
    const y = a.vars.y, lo = Math.min(0, a.stats.min), hi = Math.max(0, a.stats.max), at = v => 100 * (v - lo) / (hi - lo), zero = at(0), change = y.form !== "level";
    const list = (head, rows) => el("div", null, el("h4", null, head), rows.map(r => {
      const p = at(r.y), c = !change ? DOT : r.y < 0 ? App.CHANGE[1] : App.CHANGE[5];
      return el("div", { class: "rank" + (r.y < 0 ? " neg" : "") }, el("span", { class: "k" }, r.rank), el("span", null, App.long(r.u), r.flag === 1 ? el("small", null, T.flags[1]) : null), el("span", { class: "bar" }, el("i", { style: `left:${Math.min(p, zero)}%;width:${Math.abs(p - zero)}%;background:${c}` })), el("span", { class: "v" }, AI.val(y, r.y)));
    }));
    const n = Math.min(a.top, Math.floor(a.rows.length / 2)); box.append(el("div", { class: "halves" }, list(U.highest, a.rows.slice(0, n)), list(U.lowest, a.rows.slice(-n).reverse())));
  };

  /* ---------- lines over time ---------- */
  Show.trend = (box, a) => {
    const m = a.vars.y.id, t = App.M[m].t, wide = box.clientWidth > 560; let c = 0;
    const lines = a.lines.map(l => { const whole = l.u === "00" || l.u === "median"; return { name: l.name, color: whole ? (l.u === "00" ? "#78716c" : "#a8a29e") : LINES[c++], dash: whole ? "5 4" : null, y: l.y, end: wide ? T.place(App.U[l.u] || { ko: l.name, en: "" }).replace(/ \(.*/, "") : null, main: true, dots: !!a.election, width: 2 }; });
    const chart = el("div"); box.append(el("ul", { class: "keys" }, lines.map(l => el("li", null, App.key(l.color, l.dash), l.name))), chart);
    App.lineChart(chart, { x: a.idx.map(i => t.x[i]), labels: a.idx.map(i => App.when(m, i).replace(/^the /, "")), lines, suffix: a.index ? "" : App.M[m].suffix, ticks: a.election ? "each" : null, height: 320, endWidth: 100, label: a.title + ". " + a.say.join(" "), fmt: v => v == null ? T.noNumber : a.index ? App.num(v, 1) : App.fmt(m, v) });
  };

  /* ---------- map ---------- */
  Show.map = (box, a, state) => {
    const y = a.vars.y, by = {}; a.rows.forEach(r => { by[r.u] = r; }); let color, keys, head; const pc = y.suffix === "%" ? " (%)" : "";
    if (a.type === "relation" || a.type === "regression") {
      const c = [0, 1, 3, 5, 6].map(i => App.CHANGE[i]), cls = r => { const z = r.res / a.spread; return z < -1.5 ? 0 : z < -.5 ? 1 : z <= .5 ? 2 : z <= 1.5 ? 3 : 4; };
      head = U.residual(y); color = r => c[cls(r)]; keys = U.classes.map((s, i) => [c[i], s]);
    } else if (y.form === "level") {
      /* the site has no color steps for numbers of people and jobs: there, each color gets about a fifth of the districts */
      const q = App.M[y.id], own = q.breaks && q.breaks.length, two = v => +v.toPrecision(2), b = own ? q.breaks : [...new Set([.2, .4, .6, .8].map(p => two(C.quantile(a.rows.map(r => r.y), p))))];
      const r6 = own ? App.RAMP[q.ramp] : App.RAMP.blue.slice(1), n = v => App.num(v, App.places(v)); head = label(y) + pc; color = r => own ? App.colorOf(y.id, r.y) : r6[b.filter(z => r.y >= z).length];
      keys = r6.slice(0, b.length + 1).map((c, i) => [c, i === 0 ? "< " + n(b[0]) : i === b.length ? n(b[i - 1]) + " +" : n(b[i - 1]) + "–" + n(b[i])]);
    } else {
      const d = a.rows.map(r => Math.abs(r.y)), st = [.25, .5, .75].map(p => { const v = C.quantile(d, p) || 1e-3, k = 10 ** Math.floor(Math.log10(v)); return Math.max(1, Math.round(v / k * 2) / 2) * k; }); for (let i = 1; i < 3; i++) if (st[i] <= st[i - 1]) st[i] = st[i - 1] * 1.5;
      const n = v => App.num(v, Math.min(3, App.places(+v.toPrecision(2)))); head = label(y) + pc; color = r => App.changeColor(r.y, st);
      keys = [[0, "< \u2212" + n(st[2])], [1, `\u2212${n(st[2])}~\u2212${n(st[1])}`], [2, `\u2212${n(st[1])}~\u2212${n(st[0])}`], [3, `\u2212${n(st[0])}~${n(st[0])}`], [4, `${n(st[0])}~${n(st[1])}`], [5, `${n(st[1])}~${n(st[2])}`], [6, "> " + n(st[2])]].map(([i, s]) => [App.CHANGE[i], s]);
    }
    const w = G.w + 400, I = G.inset, bx = w - 1150, yy = 120, svg = el("svg", { class: "ai-map", viewBox: `0 0 ${w} ${G.h}`, role: "img", "aria-label": head }), shapes = {};
    const add = (u, d, t) => { const r = by[u], p = el("path", { class: "d", d, transform: t, fill: r ? color(r) : "#fff" }); if (!r) p.classList.add("empty"); p.dataset.u = u; svg.append(p); (shapes[u] = shapes[u] || []).push([d, t]); };
    G.districts.forEach(o => add(o.id, o.d)); G.provinces.forEach(o => svg.append(el("path", { class: "p", d: o.d })));
    svg.append(el("rect", { class: "frame", x: bx, y: yy, width: 1140, height: 620, rx: 40 }));
    add(I.id, I.ulleung.d, `translate(${bx + 330 - I.ulleung.w / 2},${yy + 110})`); add(I.id, I.dokdo.d, `translate(${bx + 905 - I.dokdo.w / 2},${yy + 110 + (I.ulleung.h - I.dokdo.h) / 2})`);
    const over = el("g"); svg.append(over); const mark = () => over.replaceChildren(...(shapes[state.u] || []).map(([d, t]) => el("path", { class: "sel", d, transform: t }))); mark(); state.draw = mark;
    svg.addEventListener("pointermove", e => { const u = e.target.dataset && e.target.dataset.u; App.tip(u ? by[u] ? Show.about(a, by[u]) : [el("div", { class: "t" }, App.long(u)), line(U.noData, "")] : null, ...place(e)); });
    svg.addEventListener("pointerleave", () => App.tip(null));
    svg.addEventListener("click", e => { const u = e.target.dataset && e.target.dataset.u; state.pick(u && u !== state.u ? u : null); });
    if (a.rows.length < AI.ALL.length) keys.push(["#fff", U.noData]);
    box.append(el("p", { class: "axis" }, head), svg, el("ul", { class: "keys" }, keys.map(([c, s]) => el("li", null, el("i", { class: "sw", style: "background:" + c }), s))));
  };

  /* ---------- tables ---------- */
  const table = (heads, rows, tall) => el("div", { class: "scroll" + (tall ? "" : " whole") }, el("table", null, el("thead", null, el("tr", null, heads.map(([s, n]) => el("th", { class: n ? "n" : null }, s)))), el("tbody", null, rows.map(r => el("tr", null, r.map((c, i) => el("td", { class: heads[i][1] ? "n" : "wrap" }, c)))))));
  Show.table = (box, a) => {
    const h = U.heads, { y, x } = a.vars;
    if (a.type === "groups") box.append(table([[h.group], [h.n, 1], [h.mean, 1], [h.median, 1], [h.low, 1], [h.high, 1]], a.groups.map(g => [g.name, g.n, AI.val(y, g.mean), AI.val(y, g.median), AI.val(y, g.min), AI.val(y, g.max)])));
    else if (a.type === "ranking") box.append(table([[h.rank, 1], [h.district], [y.title, 1]], a.rows.map(r => [r.rank, App.long(r.u), AI.val(y, r.y)]), true));
    else if (a.type === "trend") box.append(table([[U.when]].concat(a.lines.map(l => [l.name, 1])), a.idx.map((i, j) => [App.when(y.id, i).replace(/^the /, ""), ...a.lines.map(l => l.y[j] == null ? T.noNumber : a.index ? App.num(l.y[j], 1) : App.fmt(y.id, l.y[j]))]).reverse(), true));
    else box.append(table([[h.district], [x.label, 1], [y.label, 1], [h.fit, 1], [h.res, 1]], a.rows.slice().sort((p, q) => q.res - p.res).map(r => [App.long(r.u), AI.val(x, x.raw(r.u)), AI.val(y, y.raw(r.u)), expected(a, r), gap(a, r)]), true));
  };
  Show.second = a => {
    const s = a.second, h = U.heads, x = a.vars.x, bare = n => n.replace(/\([^()]*\)$/, "").trim();
    /* the unit stands with the result; the range next to it has the same unit and digits */
    const y = a.vars.y, unit = a.type === "regression" && y.log ? "%" : y.unit ? T.gap + y.unit : "", dec = a.type === "regression" ? a.stats.effect.dec : s.dec;
    const bareN = a.type === "relation" ? AI.r : a.type === "regression" ? v => AI.signed(a.perStep(v), dec) : v => AI.signed(v, dec), f = v => bareN(v) + (a.type === "relation" ? "" : unit);
    const head = a.type === "relation" ? h.value : a.type === "regression" ? U.perStep(x, a.stats.effect) : U.pair(...s.pair.map(g => a.by === "quarter" ? bare(g.name) : g.name)), ranges = a.type !== "relation";
    return el("section", { class: "second" }, el("h4", null, U.second), s.say ? el("p", { class: "say" + (s.verdict === "same" ? "" : " care") }, s.say) : null,
      el("details", null, el("summary", null, U.secondMore), table([[h.row], [head, 1]].concat(ranges ? [[h.range, 1]] : [], [[h.n, 1]]), s.rows.map(r => [el("span", null, W.row(r, a), W.rowNote(r) ? el("small", null, W.rowNote(r)) : null), f(r.v)].concat(ranges ? [r.lo == null ? "" : U.range(bareN(r.lo), bareN(r.hi))] : [], [r.n])))));
  };

  /* ---------- one analysis, with all its parts: {node, paint}; paint() draws the chart again after a change of the width ---------- */
  const copyText = async (text, button) => {
    let ok = true; try { await navigator.clipboard.writeText(text); } catch (e) { const t = el("textarea", { class: "sr" }); t.value = text; document.body.append(t); t.select(); ok = document.execCommand("copy"); t.remove(); }
    if (ok) { const s = button.textContent; button.textContent = U.copied; setTimeout(() => { button.textContent = s; }, 1600); }
  };
  const full = u => T.withProvince(App.name(u), App.name(App.U[u].p));
  let byName = null; const search = s => { if (!byName) { byName = Object.fromEntries(AI.ALL.map(u => [full(u), u])); document.body.append(el("datalist", { id: "ai-districts" }, Object.keys(byName).map(n => el("option", { value: n })))); } const q = s.trim(), hit = AI.ALL.filter(u => App.U[u].ko === q || App.U[u].en.toLowerCase() === q.toLowerCase()); return byName[q] || (hit.length === 1 ? hit[0] : null); };
  Show.card = a => {
    search(""); const state = { u: null, view: "chart", draw: null }, view = el("div", { class: "chart view" }), { y, x, controls } = a.vars, all = a.type === "trend" ? [] : [y, x, ...(controls || [])].filter(Boolean);
    const views = a.type === "regression" ? { chart: U.adjusted, effects: U.effects, map: U.map, table: U.table } : a.type === "trend" ? { chart: U.chart, table: U.table } : { chart: U.chart, map: U.map, table: U.table };
    const draw = { chart: { relation: Show.scatter, regression: Show.scatter, groups: Show.strip, ranking: Show.bars, trend: Show.trend }[a.type], effects: Show.effects, map: Show.map, table: Show.table };
    const find = el("input", { type: "search", class: "find", list: "ai-districts", placeholder: U.find, "aria-label": U.find, autocomplete: "off", oninput: e => { const u = search(e.target.value); if (u || !e.target.value) { state.u = u || null; if (state.draw) state.draw(); } } });
    state.pick = u => { state.u = u; find.value = u ? full(u) : ""; if (state.draw) state.draw(); };
    const paint = () => { if (!view.isConnected || !view.clientWidth) return; view.replaceChildren(); state.draw = null; draw[state.view](view, a, state); find.hidden = !state.draw; };
    const tabs = el("div", { class: "tabs", role: "group" }, Object.keys(views).map(k => el("button", { type: "button", "aria-pressed": String(k === "chart"), onclick: e => { state.view = k; [...tabs.children].forEach(b => b.setAttribute("aria-pressed", String(b === e.currentTarget))); paint(); } }, views[k])));
    const node = el("article", { class: "answer" }, el("h4", { class: "what" }, a.title), el("p", { class: "sub" }, W.sub(all.length > 2 || a.type === "ranking" ? [] : all.map(U.period), a.n, a.of, a.amongName)),
      el("div", { class: "lead" }, a.say.map(s => el("p", null, s))), el("div", { class: "bar2" }, tabs, find), view, a.second ? Show.second(a) : null,
      a.cautions.length ? el("section", { class: "cautions" }, el("h4", null, U.cautions), el("ul", null, a.cautions.map(c => el("li", null, c.text)))) : null,
      el("details", null, el("summary", null, U.how), el("ul", null, all.map(v => el("li", null, v.title + (v.log ? U.log : ""))), U.method[a.type].map(s => el("li", null, s)), all.some(v => v.log) ? el("li", null, U.logNote) : null), el("p", { class: "note" }, U.codeNote),
        el("pre", { tabindex: 0 }, el("code", null, a.r)), el("button", { type: "button", class: "pill small", onclick: e => copyText(a.r, e.currentTarget) }, U.copy)),
      el("p", { class: "save" }, el("button", { type: "button", class: "link", onclick: () => App.save("analysis_" + a.type, Show.rows(a)) }, U.csv)));
    return { node, paint };
  };

  /* ---------- the file with the numbers ---------- */
  Show.rows = a => {
    const { y, x, controls } = a.vars, col = v => '"' + v.title + (v.suffix ? " (" + v.suffix + ")" : "") + '"',      /* in quotes, because a title has commas */
      h = U.heads, round = v => v == null ? null : Math.round(v * 1e4) / 1e4;
    if (a.type === "trend") return a.lines.flatMap(l => a.idx.map((i, j) => ({ ...(l.u === "median" ? App.place("median") : App.place(l.u)), measure: App.M[y.id].label, period: T.inTable(App.M[y.id].t.l[i]), value: l.raw[j], ...(a.index ? { [U.index]: round(l.y[j]) } : {}), unit: App.M[y.id].suffix, source: App.source(y.id) })));
    return a.rows.map(r => {
      const o = { ...App.place(r.u) }; if (r.rank) o[h.rank] = r.rank; [y, x, ...(controls || [])].filter(Boolean).forEach(v => { o[col(v)] = round(v.raw(r.u)); });
      if (r.g) o[h.group] = a.groups.find(g => g.key === r.g).name; if (r.res != null) { o[h.fit] = round(y.log ? Math.exp(r.fit) : r.fit); o[h.res] = round(y.log ? y.raw(r.u) - Math.exp(r.fit) : r.res); } return o;
    });
  };
})();

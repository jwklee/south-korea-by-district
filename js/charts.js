/* Charts: the small trend lines and the line chart. */
(function () {
  "use strict";
  const { el } = App, T = window.TEXT;

  /* pieces of a line without missing values: [[i, i, ...], ...] */
  const runs = y => {
    const out = []; let cur = null;
    y.forEach((v, i) => { if (v == null) cur = null; else { if (!cur) out.push(cur = []); cur.push(i); } });
    return out;
  };

  App.spark = (m, u, among) => {
    const t = App.M[m].t, idx = among || t.x.map((_, i) => i);
    const all = App.series(m, u), W = 84, H = 24, pad = 4;
    const s = el("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", "aria-hidden": "true" });
    if (!all) return s;
    const x = idx.map(i => t.x[i]), y = idx.map(i => all[i]), ok = y.filter(v => v != null);
    if (!ok.length) return s;
    const x0 = x[0], x1 = x[x.length - 1], lo = Math.min(...ok), hi = Math.max(...ok);
    const X = v => pad + (x1 > x0 ? (v - x0) / (x1 - x0) : 1) * (W - 2 * pad);
    const Y = v => hi > lo ? H - pad - (v - lo) / (hi - lo) * (H - 2 * pad) : H / 2;
    runs(y).forEach(r => s.append(el("path", {
      d: "M" + r.map(i => X(x[i]).toFixed(1) + " " + Y(y[i]).toFixed(1)).join("L") + (r.length === 1 ? "h0" : ""),
      fill: "none", stroke: "#a8a29e", "stroke-width": r.length === 1 ? 3 : 1.5, "stroke-linejoin": "round", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" })));
    let last = y.length - 1; while (y[last] == null) last--;
    s.append(el("path", { d: `M${X(x[last])} ${Y(y[last])}h0`, stroke: App.lineColor(m), "stroke-width": 6, "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }));
    return s;
  };

  /* how many digits after the decimal point a step on an axis needs */
  App.places = st => { let d = 0; while (d < 4 && Math.abs(st * 10 ** d - Math.round(st * 10 ** d)) > 1e-9) d++; return d; };
  const niceStep = r => { const p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
  function scaleY(lo, hi, n) {
    if (hi === lo) { const d = Math.abs(hi) * .1 || 1; lo -= d; hi += d; if (lo < 0 && hi - d >= 0) lo = 0; }
    const st = niceStep((hi - lo) / n), a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st, t = [];
    for (let v = a; v <= b + st / 2; v += st) t.push(+v.toPrecision(12));
    return { lo: a, hi: b, t, st };
  }
  const tick = (v, st, max, suffix) => {
    const s = suffix === "%" ? "%" : "", big = T.big(v, st, Math.abs(max), suffix);
    if (big != null) return big;
    return App.num(v, App.places(st)) + s;
  };

  /* o: {x, labels, lines: [{name, color, dash, width, y, hollow, dots, end}], suffix, fmt, at, from, range, pick(i), height, label}
     at and from: the periods that the map shows, marked with a vertical line; range: [lowest, highest], to give two charts the same scale; big: the large view, with larger letters */
  App.lineChart = (box, o) => {
    const W = Math.max(280, box.clientWidth || 480), H = o.height || 220, k = o.big ? 1.25 : 1;                                       /* k: the size of the letters, see .large .chart text in site.css */
    const ends = o.lines.some(l => l.end);
    const vals = o.lines.flatMap(l => l.y).filter(v => v != null);
    box.replaceChildren();
    if (!vals.length) return;
    let [lo, hi] = o.range || [Math.min(...vals), Math.max(...vals)];
    if (o.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (lo > 0 && lo < .35 * hi) lo = 0;
    const sy = scaleY(lo, hi, o.big ? 6 : 4), txt = sy.t.map(v => tick(v, sy.st, Math.max(Math.abs(sy.lo), Math.abs(sy.hi)), o.suffix));
    const L = Math.max(...txt.map(s => s.length + .8 * (s.match(/[가-힣]/g) || []).length)) * 6.8 * k + 10, R = ends ? (o.endWidth || 130) * k : 12, T = 10, B = 24 * k;
    const x0 = o.x[0], x1 = o.x[o.x.length - 1], single = x1 === x0;
    const X = v => L + 6 + (single ? .5 : (v - x0) / (x1 - x0)) * (W - L - R - 12);
    const Y = v => T + (sy.hi - v) / (sy.hi - sy.lo) * (H - T - B);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img", tabindex: 0, "aria-label": o.label });

    sy.t.forEach((v, i) => {
      const zero = v === 0 && sy.lo < 0;
      svg.append(el("line", { class: zero ? "zero" : "grid", x1: L, x2: W - R, y1: Y(v), y2: Y(v) }),
                 el("text", { x: L - 6, y: Y(v) + 4 * k, "text-anchor": "end" }, txt[i]));
    });
    /* years on the horizontal axis, or the elections themselves */
    if (o.ticks === "each") {
      let right = -99;
      o.x.map((v, i) => i).reverse().forEach(i => {
        const px = X(o.x[i]); if (Math.abs(right - px) < 34 * k && right !== -99) return; right = px;
        svg.append(el("text", { x: px, y: H - 5, "text-anchor": "middle" }, String(Math.floor(o.x[i] + .001))));
      });
    } else {
      const span = x1 - x0, step = [1, 2, 5, 10].find(s => span / s * 38 * k < W - L - R) || 20;
      for (let y = Math.ceil(x0 / step) * step; y <= x1 + .001; y += step)
        svg.append(el("text", { x: X(y), y: H - 5, "text-anchor": "middle" }, String(y)));
    }

    const cross = el("line", { class: "cross", y1: T, y2: H - B, visibility: "hidden" });
    const marked = [o.at, o.from].filter(i => i != null && i >= 0);
    marked.forEach(i => svg.append(el("line", { class: "cross", y1: T, y2: H - B, x1: X(o.x[i]), x2: X(o.x[i]) })));
    svg.append(cross);

    o.lines.slice().reverse().forEach(l => {
      runs(l.y).forEach(r => svg.append(el("path", {
        d: "M" + r.map(i => X(o.x[i]).toFixed(1) + " " + Y(l.y[i]).toFixed(1)).join("L") + (r.length === 1 ? "h.01" : ""),
        fill: "none", stroke: l.color, "stroke-width": r.length === 1 ? 5 : (l.width || 2) * k, "stroke-dasharray": r.length === 1 ? null : l.dash,
        "stroke-linejoin": "round", "stroke-linecap": l.dash && r.length > 1 ? "butt" : "round" })));
    });
    o.lines.slice().reverse().forEach(l => l.y.forEach((v, i) => {
      if (v == null) return;
      const hollow = l.hollow && l.hollow(i), here = marked.includes(i) && !l.dash && l.main;
      if (!hollow && !l.dots && !here) return;
      svg.append(el("circle", { cx: X(o.x[i]), cy: Y(v), r: (here ? 4.5 : hollow ? 3 : 3.5) * k, fill: hollow ? "#fff" : l.color, stroke: hollow ? l.color : "#fff", "stroke-width": hollow ? 1.5 : 2 }));
    }));

    /* names at the line ends, moved apart where they would overlap */
    if (ends) {
      const lab = o.lines.filter(l => l.end).map(l => { let i = l.y.length - 1; while (i >= 0 && l.y[i] == null) i--; return i < 0 ? null : { l, px: X(o.x[i]), py: Y(l.y[i]), y: Y(l.y[i]) }; })
        .filter(Boolean).sort((a, b) => a.py - b.py);
      const gap = 16 * k;
      for (let n = 0; n < 60; n++) lab.forEach((b, i) => { const a = lab[i - 1]; if (a && b.y - a.y < gap) { const d = (gap - (b.y - a.y)) / 2; a.y -= d; b.y += d; } });
      const over = lab.length ? Math.max(0, lab[lab.length - 1].y - (H - B)) : 0; lab.forEach(b => { b.y -= over; });
      lab.forEach(b => svg.append(
        el("path", { d: `M${b.px + 6} ${b.py}L${W - R + 8} ${b.y}h6`, fill: "none", stroke: b.l.color, "stroke-width": 1, opacity: .7 }),
        el("text", { class: "endlab", x: W - R + 18, y: b.y + 4 * k }, b.l.end)));
    }

    /* crosshair, tooltip, click and arrow keys */
    let cur = null;
    const show = (i, cx, cy) => {
      cur = i; const px = X(o.x[i]);
      cross.setAttribute("x1", px); cross.setAttribute("x2", px); cross.setAttribute("visibility", "visible");
      const b = svg.getBoundingClientRect();
      const rows = o.lines.map(l => el("div", { class: "r" }, App.key(l.color, l.dash), el("b", null, o.fmt(l.y[i])),
        el("span", null, l.name + (l.note && l.note(i) ? " (" + l.note(i) + ")" : ""))));
      App.tip([el("div", { class: "t" }, o.labels[i]), ...rows], cx != null ? cx : b.left + px * b.width / W, cy != null ? cy : b.top + 30);
    };
    const hide = () => { cur = null; cross.setAttribute("visibility", "hidden"); App.tip(null); };
    const near = e => {
      const b = svg.getBoundingClientRect(), px = (e.clientX - b.left) * W / b.width;
      return o.x.reduce((k, v, i) => Math.abs(X(v) - px) < Math.abs(X(o.x[k]) - px) ? i : k, 0);
    };
    svg.addEventListener("pointermove", e => show(near(e), e.clientX, e.clientY));
    svg.addEventListener("pointerleave", hide);
    svg.addEventListener("blur", hide);
    if (o.pick) { svg.style.cursor = "pointer"; svg.addEventListener("click", e => { hide(); o.pick(near(e)); }); }
    svg.addEventListener("keydown", e => {
      const n = o.x.length, c = cur == null ? (o.at >= 0 ? o.at : n - 1) : cur;
      if (e.key === "ArrowLeft") show(Math.max(0, cur == null ? c : c - 1));
      else if (e.key === "ArrowRight") show(Math.min(n - 1, cur == null ? c : c + 1));
      else if (e.key === "Enter" && o.pick && cur != null) { hide(); o.pick(c); }
      else if (e.key === "Escape") hide(); else return;
      e.preventDefault();
    });
    box.append(svg);
  };
})();

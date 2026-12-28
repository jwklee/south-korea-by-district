/* The map, its colors and zoom, the list view, the controls above it, and the search box.
   The map shows one period (a year or an election), the change between two periods, or the group that came first. */
(function () {
  "use strict";
  const { el, $, S } = App, G = window.MAP;
  const svg = $("map"), W = G.w + 400, H = G.h;

  /* ---------- draw once ---------- */
  const shape = {}, outline = {};
  const layer = el("g"), lines = el("g"), top = el("g");
  svg.append(el("defs", null, el("pattern", { id: "hatch", width: 5, height: 5, patternUnits: "userSpaceOnUse" },
    el("rect", { width: 5, height: 5, fill: "#fff" }), el("line", { x1: 0, y1: 0, x2: 0, y2: 5, stroke: "#cfcac6", "stroke-width": 2.4 }))), layer, lines, top);
  const add = (id, d, at) => {
    const p = el("path", { class: "d", d, transform: at }); p.dataset.u = id;
    layer.append(p); (shape[id] = shape[id] || []).push(p); return p;
  };
  G.districts.forEach(o => { add(o.id, o.d); outline[o.id] = [{ d: o.d }]; });
  G.provinces.forEach(o => { lines.append(el("path", { class: "p", d: o.d })); outline[o.id] = [{ d: o.d }]; });

  /* 울릉군 in a box in the East Sea: 울릉도 and 독도, each at its own scale */
  const I = G.inset, bx = W - 1150, by = 120, bw = 1140, bh = 720;
  const uAt = [bx + 330 - I.ulleung.w / 2, by + 130], dAt = [bx + 905 - I.dokdo.w / 2, by + 130 + (I.ulleung.h - I.dokdo.h) / 2];
  lines.append(el("rect", { class: "frame", x: bx, y: by, width: bw, height: bh, rx: 40 }));
  add(I.id, I.ulleung.d, `translate(${uAt})`); add(I.id, I.dokdo.d, `translate(${dAt})`);
  outline[I.id] = [{ d: I.ulleung.d, at: `translate(${uAt})` }, { d: I.dokdo.d, at: `translate(${dAt})` }];
  const labels = [["울릉도", "(Ulleungdo)", uAt[0] + I.ulleung.w / 2], ["독도", "(Dokdo)", dAt[0] + I.dokdo.w / 2]].map(([ko, en, x]) => {
    const t = el("text", { y: by + bh - 40, "text-anchor": "middle" }, el("tspan", { x, dy: "-1.15em" }, ko), el("tspan", { x, dy: "1.15em" }, en)); top.append(t); return t;
  });
  const over = {};
  ["hover", "other-out", "other", "sel-out", "sel"].forEach(c => { over[c] = el("g"); top.append(over[c]); });
  const ring = (c, u) => over[c].replaceChildren(...(u && outline[u] || []).map(o => el("path", { class: "over " + c, d: o.d, transform: o.at })));

  const box = Object.fromEntries(G.districts.map(o => [o.id, o.box])); box[I.id] = [bx, by, bx + bw, by + bh];
  const provBox = Object.fromEntries(G.provinces.map(o => [o.id, o.box]));

  /* ---------- zoom and drag ---------- */
  const full = { x: 0, y: 0, w: W, h: H }; let v = { ...full }, anim = 0;
  const set = n => {
    const k = Math.min(1, Math.max(1 / 30, n.w / W)), w = W * k, h = H * k;
    v = { w, h, x: Math.min(W - w * .4, Math.max(-w * .6, n.x)), y: Math.min(H - h * .4, Math.max(-h * .6, n.y)) };
    if (k === 1) v = { ...full };
    svg.setAttribute("viewBox", [v.x, v.y, v.w, v.h].map(a => a.toFixed(1)).join(" "));
    svg.classList.toggle("zoomed", k < 1);
    const s = Math.max(v.w / (svg.clientWidth || 600), v.h / (svg.clientHeight || 700));
    labels.forEach(t => t.setAttribute("font-size", Math.min(120, 12 * s)));
    $("hatch").setAttribute("patternTransform", `rotate(45) scale(${s.toFixed(3)})`);      /* stripes keep their width on the screen */
  };
  const fly = to => {
    cancelAnimationFrame(anim);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) return set(to);
    const a = { ...v }, t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / 350), e = 1 - Math.pow(1 - p, 3), m = k => a[k] + (to[k] - a[k]) * e;
      set({ x: m("x"), y: m("y"), w: m("w"), h: m("h") }); if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  const fit = b => {
    const w = Math.max((b[2] - b[0]) * 1.15, (b[3] - b[1]) * 1.15 * W / H), h = w * H / W;
    return { w, h, x: (b[0] + b[2] - w) / 2, y: (b[1] + b[3] - h) / 2 };
  };
  const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  const zoomAt = (f, [px, py]) => set({ w: v.w * f, h: v.h * f, x: px - (px - v.x) * f, y: py - (py - v.y) * f });
  const mid = () => [v.x + v.w / 2, v.y + v.h / 2];
  const seoul = [provBox["11"][0] - 130, provBox["11"][1] - 130, provBox["11"][2] + 130, provBox["11"][3] + 150];

  const stacked = matchMedia("(max-width: 959px)");
  svg.addEventListener("wheel", e => {
    if (stacked.matches && !e.ctrlKey) return;        /* let the page scroll on small screens */
    e.preventDefault(); cancelAnimationFrame(anim); zoomAt(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .006), pt(e));
  }, { passive: false });
  const down = new Map(); let moved = false, pinch = 0;
  svg.addEventListener("pointerdown", e => { cancelAnimationFrame(anim); down.set(e.pointerId, [e.clientX, e.clientY]); if (down.size === 1) moved = false; pinch = 0; });
  svg.addEventListener("pointermove", e => {
    if (!down.has(e.pointerId)) { hover(e); return; }
    const a = down.get(e.pointerId), b = [e.clientX, e.clientY];
    if (down.size === 1) {
      if (!moved && Math.hypot(b[0] - a[0], b[1] - a[1]) < 5) return;
      if (!moved) { try { svg.setPointerCapture(e.pointerId); } catch (x) { /* the finger is already up */ } }
      moved = true; App.tip(null);
      if (v.w < W) { const s = svg.getScreenCTM().a; svg.classList.add("drag"); set({ ...v, x: v.x - (b[0] - a[0]) / s, y: v.y - (b[1] - a[1]) / s }); }
      down.set(e.pointerId, b);
    } else {
      moved = true; down.set(e.pointerId, b);
      const [p, q] = [...down.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (pinch && d) zoomAt(pinch / d, pt({ clientX: (p[0] + q[0]) / 2, clientY: (p[1] + q[1]) / 2 }));
      pinch = d;
    }
  });
  const up = e => { down.delete(e.pointerId); pinch = 0; if (!down.size) svg.classList.remove("drag"); };
  ["pointerup", "pointercancel"].forEach(t => svg.addEventListener(t, up));
  svg.addEventListener("click", e => { const u = e.target.dataset && e.target.dataset.u; if (u && !moved) App.setPlace(u); });
  svg.addEventListener("pointerleave", () => { ring("hover", null); App.tip(null); });

  $("z-in").onclick = () => zoomAt(.6, mid());
  $("z-out").onclick = () => zoomAt(1 / .6, mid());
  $("z-all").onclick = () => fly(full);
  $("z-seoul").onclick = () => fly(fit(seoul));

  /* on a click in the panel or the search list, zoom in when the place is small on the screen */
  App.reveal = u => {
    const p = App.U[u];
    if (p.level === "nation") return fly(full);
    if (p.level === "province") return fly(fit(provBox[u]));
    const b = box[u], s = (svg.getScreenCTM() || { a: .1 }).a;
    const out = b[2] < v.x || b[0] > v.x + v.w || b[3] < v.y || b[1] > v.y + v.h;
    if ((b[2] - b[0]) * s < 15 || out) {
      const c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], r = Math.max(b[2] - b[0], b[3] - b[1], 90) * 2.6;
      fly(fit([c[0] - r, c[1] - r, c[0] + r, c[1] + r]));
    }
  };

  /* ---------- what the map shows ---------- */
  const mode = () => App.isLead(S.mm) ? "first" : S.from != null ? "change" : "one";
  const span = m => `from ${App.short(m, S.from)} to ${App.short(m, S.i)}`;                       /* "from 2002 to 2024" */

  /* ---------- tooltip ---------- */
  function hover(e) {
    const u = e.target.dataset && e.target.dataset.u;
    ring("hover", u); if (!u) return App.tip(null);
    const m = S.mm, i = S.i, k = mode(), flags = []; let rows;
    if (k === "first") {
      const f = App.first(m, u, i);
      rows = f ? [el("div", null, el("b", null, App.group(f.m)), " " + App.fmt(f.m, f.v)), el("div", { class: "q" }, `then ${App.groupIn(f.next)} ${App.fmt(f.next, f.w)}`), el("div", { class: "q" }, "in " + App.when(m, i))]
        : [el("div", null, el("b", null, "no number"))];
      if (f) flags.push(App.flag(f.m, u, i));
    } else if (k === "change") {
      const d = App.change(m, u, S.from, i);
      rows = [el("div", null, el("b", null, App.fmtChange(m, d)), d == null ? "" : " " + span(m)),
        d == null ? null : el("div", { class: "q" }, `from ${App.fmt(m, App.value(m, u, S.from))} to ${App.fmt(m, App.value(m, u, i))}`)];
      if (d != null) flags.push(App.flag(m, u, S.from), App.flag(m, u, i));
    } else {
      const x = App.value(m, u, i);
      rows = [el("div", null, el("b", null, App.fmt(m, x)), x == null ? "" : " in " + App.when(m, i))]; flags.push(App.flag(m, u, i));
    }
    App.tip([el("div", null, el("b", null, App.name(u))), el("div", { class: "t" }, App.where(u) || "province and district"), ...rows,
      ...[...new Set(flags)].filter(Boolean).map(f => el("div", { class: "q" }, App.FLAGS[f]))].filter(Boolean), e.clientX, e.clientY);
  }

  /* ---------- colors, title, legend ---------- */
  function paint() {
    const m = S.mm, q = App.M[m], i = S.i, k = mode(), vote = App.isVote(m); let none = 0, bad = 0, up = 0, down = 0;
    const st = k === "change" ? App.steps(m, S.from, i) : null, won = {};
    App.districts.forEach(({ id }) => {
      let x, c;
      if (k === "first") { x = App.first(m, id, i); c = App.leadColor(x); if (x) won[x.m] = (won[x.m] || 0) + 1; }
      else if (k === "change") { x = App.change(m, id, S.from, i); c = App.changeColor(x, st); if (x > 0) up++; if (x < 0) down++; }
      else { x = App.value(m, id, i); c = App.colorOf(m, x); }
      if (x == null) none++; else if (App.flag(m, id, i) === 1 || k === "change" && App.flag(m, id, S.from) === 1) bad++;
      shape[id].forEach(p => { p.style.fill = c || "url(#hatch)"; });
    });
    $("map-title").textContent = k === "change" ? `${q.label}${vote ? " in " + App.kind(m, i) : ""}, change ${span(m)}` : q.label + ", " + App.when(m, i).replace(/^the /, "");
    const n = App.districts.length - none;
    $("map-sub").textContent = [k === "change" ? `The number rose in ${up} districts and fell in ${down}.` : "",
      none ? `We have ${k === "change" ? "both numbers" : "a number"} for ${n} of the 229 districts.` : "", bad ? `In ${bad} of them, ${k === "change" ? "an" : "the"} estimate is imprecise.` : ""].filter(Boolean).join(" ");
    $("map-note").textContent = k === "change" ? App.cuts(m, S.from, i).join(" ") : "";
    $("map-note").hidden = !$("map-note").textContent;
    k === "first" ? groups(m, won, none) : legend(q, none, st);
    if (!$("listbox").hidden) list();
  }
  const bar = colors => el("div", { class: "bar" }, colors.map(c => { const i = el("i"); i.style.background = c; return i; }));
  const stripes = none => none ? el("span", { class: "nodata" }, el("i"), "no number") : null;
  function legend(q, none, st) {
    const breaks = st ? st.slice().reverse().map(b => -b).concat(st) : q.breaks, r = st ? App.CHANGE : App.RAMP[q.ramp], n = r.length, u = !st && q.suffix === "%" ? "%" : "";
    const dec = Math.max(...breaks.map(b => (String(b).split(".")[1] || "").length)), unit = st ? App.unit(q.id) : u ? "" : q.suffix;
    $("legend").replaceChildren(el("div", { class: "legend" },
      el("div", { class: "steps" }, bar(r),
        el("div", { class: "ticks" }, breaks.map((b, i) => { const s = el("span", null, (st && b > 0 ? "+" : "") + App.num(b, b % 1 ? dec : 0) + u); s.style.left = (i + 1) / n * 100 + "%"; return s; })),
        st ? el("div", { class: "ways" }, el("span", null, "fell"), el("span", null, "about the same"), el("span", null, "rose")) : null),
      unit ? el("span", null, unit) : null, stripes(none)));
  }
  /* the groups that came first somewhere, each with its colors and its number of districts */
  function groups(m, won, none) {
    const q = App.M[m], vote = App.isVote(m);
    $("legend").replaceChildren(el("div", { class: "legend first" },
      el("ul", null, q.of.filter(g => won[g]).map(g => el("li", null, bar(App.shades(g)), App.group(g), el("b", null, String(won[g]))))),
      el("p", null, "The number after each group is the number of districts where it came first." + (vote ? " The color is darker where the group was at least 10 points ahead of the next one, and darkest where it was at least 30 points ahead." : "")), stripes(none)));
  }

  /* ---------- list view ---------- */
  const grid = (heads, rows) => $("listbox").replaceChildren(el("table", null,
    el("thead", null, el("tr", null, heads.map(h => el("th", { class: h[1] }, h[0])))),
    el("tbody", null, rows.map(r => el("tr", { class: r.id === S.u ? "on" : r.id === S.v ? "on2" : null }, r.cells.map((c, i) => el("td", { class: heads[i][1] }, c)))))));
  const place = id => [[el("button", { type: "button", onclick: () => App.setPlace(id) }, App.name(id)), el("small", { class: "in" }, App.name(App.U[id].p))], App.name(App.U[id].p)];
  const byNumber = (a, b) => (b == null ? -Infinity : b) - (a == null ? -Infinity : a) || 0;           /* the largest first, places without a number last */
  function list() {
    const m = S.mm, q = App.M[m], i = S.i, k = mode(), ids = App.districts.map(d => d.id);
    if (k === "first") {
      const rows = ids.map(id => ({ id, f: App.first(m, id, i) })).filter(r => r.f).sort((a, b) => q.of.indexOf(a.f.m) - q.of.indexOf(b.f.m) || b.f.by - a.f.by);
      return grid([["District"], ["Province", "prov"], ["First group"], [App.isVote(m) ? "Its votes" : "Its share", "n"], ["Points ahead", "n"]],
        rows.map(r => ({ id: r.id, cells: [...place(r.id), App.group(r.f.m), App.fmt(r.f.m, r.f.v), App.ahead(r.f, true)] })));
    }
    const note = (id, ...at) => at.some(j => App.flag(m, id, j) === 1) ? " (imprecise)" : "";
    if (k === "change") {
      const rows = ids.map(id => ({ id, d: App.change(m, id, S.from, i) })).sort((a, b) => byNumber(a.d, b.d));
      return grid([["District"], ["Province", "prov"], [App.short(m, S.from), "n"], [App.short(m, i), "n"], [App.unit(m) === "points" ? "Change in points" : "Change", "n"]],
        rows.map(r => ({ id: r.id, cells: [...place(r.id), ...[S.from, i].map(j => App.fmt(m, App.value(m, r.id, j)) + note(r.id, j)), App.fmtChange(m, r.d, true)] })));
    }
    const rows = ids.map(id => ({ id, x: App.value(m, id, i) })).sort((a, b) => byNumber(a.x, b.x)); let rank = 0;
    rows.forEach((r, j) => { r.rank = r.x == null ? "" : (j && rows[j - 1].x === r.x ? rank : (rank = j + 1)); });
    grid([["Rank", "n"], ["District"], ["Province", "prov"], [q.tile, "n"]], rows.map(r => ({ id: r.id, cells: [String(r.rank), ...place(r.id), App.fmt(m, r.x) + note(r.id, i)] })));
  }

  /* ---------- download: the numbers of the map, one row per district ---------- */
  $("map-get").append(App.download(() => {
    const m = S.mm, i = S.i, k = mode(), at = App.M[m].t.k, ids = App.districts.map(d => d.id);
    App.save(`map_${m}_${k === "change" ? at[S.from] + "_to_" : ""}${at[i]}`, ids.map(id => k === "first" ? App.firstRow(m, id, i) : k === "change" ? App.changeRow(m, id, S.from, i) : App.number(m, id, i)));
  }));

  const view = l => {
    $("mapbox").hidden = l; $("legend").hidden = l; $("listbox").hidden = !l;
    $("view-map").setAttribute("aria-pressed", String(!l)); $("view-list").setAttribute("aria-pressed", String(l));
    if (l) list(); else set(v);
  };
  $("view-map").onclick = () => view(false); $("view-list").onclick = () => view(true);

  /* ---------- controls ---------- */
  const sel = $("measure"), yr = $("year"), ec = $("election"), from = $("from"), to = $("to");
  App.themes.forEach(t => sel.append(el("optgroup", { label: t }, Object.values(App.M).filter(m => m.theme === t && m.map).map(m => el("option", { value: m.id }, m.label)))));
  sel.onchange = () => App.setMeasure(sel.value);
  yr.oninput = () => App.setPeriod(+yr.value);
  ec.onchange = () => App.setPeriod(+ec.value);
  from.onchange = () => App.setFrom(+from.value);
  to.onchange = () => App.setPeriod(+to.value);
  $("mode-one").onclick = () => App.showChange(false);
  $("mode-change").onclick = () => App.showChange(true);
  /* all elections, by kind, the latest first: "National Assembly 2024", or only "2024" */
  const elections = (ok, bare) => Object.entries(App.TYPES).map(([k, name]) => el("optgroup", { label: name },
    App.elections("turnout", k).reverse().filter(ok).map(i => el("option", { value: i }, (bare ? "" : name + " ") + App.short("turnout", i)))));
  ec.append(...elections(() => true));
  function controls() {
    const m = S.mm, l = App.M[m].t.l, vote = App.isVote(m), k = mode(), has = i => App.before(m, i).length > 0;
    sel.value = m;
    $("time-elec").hidden = !vote || k === "change"; $("time-range").hidden = vote || k === "change"; $("time-change").hidden = k !== "change";
    $("mode").hidden = k === "first" || !l.some((_, i) => has(i));
    $("mode-one").textContent = vote ? "One election" : "One year";
    $("mode-one").setAttribute("aria-pressed", String(k === "one")); $("mode-change").setAttribute("aria-pressed", String(k === "change"));
    if (k === "change") {
      from.replaceChildren(...App.before(m, S.i).map(i => el("option", { value: i }, App.short(m, i)))); from.value = S.from;
      to.replaceChildren(...(vote ? elections(has, true) : l.map((x, i) => i).filter(has).map(i => el("option", { value: i }, l[i])))); to.value = S.i;
    } else if (vote) ec.value = S.i;
    else { yr.max = l.length - 1; yr.value = S.i; $("year-out").textContent = l[S.i]; yr.setAttribute("aria-valuetext", l[S.i]); }
  }

  /* ---------- search: a box that finds districts and provinces by their Korean or English name ---------- */
  const norm = s => s.toLowerCase().replace(/[\s\-'’·.]/g, "");
  const index = App.provinces.concat(App.districts).filter(u => u.id !== "36").map(u => ({ u, ko: norm(u.ko), en: norm(u.en), all: norm(u.ko + u.en) + " " + norm(App.where(u.id)) }));
  App.finder = (q, hits, choose, leave) => {
    let found = [], on = -1;
    const open = o => { hits.hidden = !o; q.setAttribute("aria-expanded", String(o)); if (o && on >= 0) q.setAttribute("aria-activedescendant", hits.id + on); else q.removeAttribute("aria-activedescendant"); };
    const go = i => { const u = found[i]; if (!u) return; q.value = ""; open(false); q.blur(); choose(u.id); };
    function look() {
      const s = norm(q.value); found = []; on = -1;
      if (s) {
        const words = q.value.trim().split(/\s+/).map(norm).filter(Boolean);
        const score = o => o.ko === s || o.en === s ? 0 : o.ko.startsWith(s) || o.en.startsWith(s) ? 1 : o.ko.includes(s) || o.en.includes(s) ? 2 : words.length > 1 && words.every(w => o.all.includes(w)) ? 3 : 9;
        found = index.filter(o => !leave || o.u.id !== leave()).map(o => [score(o), o.u]).filter(a => a[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 14).map(a => a[1]);
        if (found.length) on = 0;
      }
      hits.replaceChildren(...(found.length ? found.map((u, i) => el("li", { role: "option", id: hits.id + i, "aria-selected": String(i === on), onpointerdown: e => { e.preventDefault(); go(i); } },
        el("span", null, App.name(u.id)), el("small", null, u.level === "province" ? "province" : App.where(u.id)))) : s ? [el("li", { class: "none" }, "No place with this name")] : []));
      open(!!s);
    }
    q.addEventListener("input", look); q.addEventListener("focus", () => q.value && look()); q.addEventListener("blur", () => open(false));
    q.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!found.length) return; on = (on + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length;
        [...hits.children].forEach((h, i) => { h.setAttribute("aria-selected", String(i === on)); if (i === on) h.scrollIntoView({ block: "nearest" }); }); open(true); e.preventDefault();
      } else if (e.key === "Enter") go(on); else if (e.key === "Escape") { q.value = ""; open(false); }
    });
  };
  App.finder($("q"), $("hits"), u => { view(false); App.setPlace(u); App.reveal(u); });

  /* ---------- keep in step ---------- */
  const mark = () => { ring("sel-out", S.u); ring("sel", S.u); ring("other-out", S.v); ring("other", S.v); };
  App.on(what => {
    if (["place", "second", "all"].includes(what)) { mark(); if (!$("listbox").hidden) list(); }
    if (["measure", "period", "all"].includes(what)) { controls(); paint(); }
    if (what === "all" && S.u.length === 5) App.reveal(S.u);
  });
  controls(); set(full); paint(); mark();
  requestAnimationFrame(() => { set(v); if (S.u !== "00") App.reveal(S.u); });
  new ResizeObserver(() => set(v)).observe($("mapbox"));
})();

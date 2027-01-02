/* The question box at the top of the panel. A visitor types a question, and we answer it from the numbers of the site.
   No question leaves the browser, and no AI is involved (the AI mode, for visitors with an access key, is in ai.js): read() finds the words that we know (ask_words.js), decide() picks the kind
   of answer, and the functions below look up the numbers in data/ and write them with the texts of text_en.js or text_ko.js.
   Every answer has a title that says how we understood the question, and it names the words that we did not understand. */
(function () {
  "use strict";
  const { el, $, S, M, U } = App, T = window.TEXT, A = T.ask, D = window.ASK_WORDS, V = App.votes, Q = window.PARTIES, W = window.WINNERS;
  const box = $("ask"), VOTE = "pct_cons", GROUP = { cons: "pct_cons", lib: "pct_lib", prog: "pct_prog", third: "pct_third", other: "pct_other" };
  const uniq = a => [...new Set(a)], esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), last = a => a[a.length - 1];

  /* ==================== 1. the words that we know ==================== */
  const HAN = "가-힣", GAP = "\u0001";                          /* GAP stands where a word was that we have already used */
  const parts = s => { const out = []; let d = 0, c = ""; for (const x of s) { if (x === "(") d++; if (x === ")") d--; if (x === "|" && !d) { out.push(c); c = ""; } else c += x; } return out.concat(c || []); };
  const pattern = p => {
    if (!/[가-힣]/.test(p)) return new RegExp("(?<![a-z0-9~])(?:" + p.replace(/ \?/g, "\\s*").replace(/ /g, "\\s+") + ")(?![a-z0-9])", "g");
    const start = p[0] === "^", x = (start ? p.slice(1) : p).replace(/ \??/g, "\\s*");
    return new RegExp((start ? `(?<![${HAN}])` : /^\(?\d/.test(x) ? "(?<!\\d)" : /^[a-z]/.test(x) ? "(?<![a-z])" : "") + x, "g");
  };
  const AFTER = "(?=(?:의|은|는|이|가|을|를|에|에서|에서는|에서의|에는|에선|과|와|랑|이랑|하고|도|로|으로|보다|부터|까지|만|엔|내|이나|나|인가|이야|야)?(?:$|[^가-힣])|시장|군수|구청장)";
  let plain = null, words = null;                                             /* [{re, cat, data, prio}], built at the first question */
  function build() {
    words = []; const add = (cat, prio, data, ...s) => s.filter(Boolean).forEach(x => parts(x).forEach(p => words.push({ re: pattern(p), cat, data, prio })));
    D.measures.forEach(([m, also, ko, en]) => add("measure", 2, { m, also: also.split(" ").filter(Boolean), lean: 0 }, ko, en));
    App.measures.forEach(q => { const full = tidy(q.label.replace(/\(.* = 100\)/, "")), d = D.measures.find(x => x[0] === q.id); words.push({ re: new RegExp((/^[a-z]/.test(full) ? "(?<![a-z])" : "") + esc(full).replace(/ /g, "\\s*") + "(?![a-z])", "g"), cat: "measure", data: { m: q.id, also: d ? d[1].split(" ").filter(Boolean) : [], lean: 0 }, prio: 0 }); });      /* the full names that the site itself uses */
    D.leaning.forEach(([m, lean, also, ko, en]) => add("measure", 3, { m, also: also.split(" ").filter(Boolean), lean }, ko, en));
    D.sets.forEach(([id, ko, en]) => add("set", 5, id, ko, en));
    for (const k in D.elections) add("election", 3, k, ...D.elections[k]);
    add("absent", 1, null, ...D.absent);
    for (const k in D.ask) if (typeof D.ask[k] === "string") add(k, 6, null, D.ask[k]); else for (const j in D.ask[k]) add(k, 6, j, D.ask[k][j]);
    add("nation", 4, null, D.nation); add("here", 4, null, D.here); add("latest", 6, null, D.time.latest);
    for (const h in D.time.half) add("half", 6, h, D.time.half[h]);
    /* parties and candidates for president, from the data */
    plain = s => s.toLowerCase().replace(/-/g, " ").replace(/[^a-z0-9 ']/g, "").trim();
    uniq(Q.parties.map(p => p.ko).concat(Object.values(W.names).map(n => n.ko))).filter(k => k.length > 2 && k !== "민주당").forEach(k => words.push({ re: new RegExp(esc(k), "g"), cat: "party", data: k, prio: 2 }));
    Q.parties.filter(p => p.en && p.ko !== "민주당" && plain(p.en).length > 5).forEach(p => add("party", 3, p.ko, plain(p.en)));
    D.parties.forEach(([k, s]) => add("party", 2, k, s));
    Q.parties.forEach(p => p.runs.forEach(r => { if (r.who) { words.push({ re: new RegExp(esc(r.who[0]), "g"), cat: "person", data: r.who[0], prio: 1 }); add("person", 1, r.who[0], plain(r.who[1])); } }));
    /* places */
    const place = (ids, src, prio) => words.push({ re: new RegExp(src, "g"), cat: "place", data: ids, prio });
    const alias = {}; Object.entries(D.provinces).forEach(([id, s]) => { const a = parts(s); alias[id === "36110" ? "36" : id] = [a.filter(x => /[가-힣]/.test(x)), a.filter(x => !/[가-힣]/.test(x)).map(x => x.replace(/ /g, "\\s+"))]; });
    for (const id in alias) { place([id === "36" ? "36110" : id], `(?<![${HAN}])(?:${alias[id][0].join("|")})${AFTER}`, 4); place([id === "36" ? "36110" : id], `(?<![a-z])(?:${alias[id][1].join("|")})(?![a-z])`, 4); }
    const taken = new Set(Object.values(alias).flatMap(a => a[0]));
    App.districts.filter(d => d.id !== "36110").forEach(d => {
      const [pk, pe] = alias[d.p], short = d.ko.slice(0, -1), en = d.en.toLowerCase().split("-"), end = en.pop(), stem = en.join(" "), lone = stem.length < 4 || ["jung", "dong"].includes(stem);
      const inKo = `(?:${pk.join("|")})\\s*`, inEn = `(?:${pe.join("|")})`, tail = `\\s+(?:${end}|gu|si|gun|city|county|district)`;
      place([d.id], `(?<![${HAN}])(?:${inKo})?${d.ko}${AFTER}`, 4);
      if (short.length === 1) place([d.id], `(?<![${HAN}])(?:${inKo})?${short}(?=구청장)`, 4);              /* 중구청장: 구 belongs to both words */
      if (short.length > 1) place([d.id], `(?<![${HAN}])${taken.has(short) ? inKo : `(?:${inKo})?`}${short}${AFTER}`, 4);
      place([d.id], `(?<![a-z])(?:${inEn},?\\s+)?${stem}${lone || taken.has(short) ? tail : `(?:${tail})?`}(?:\\s+(?:in\\s+)?${inEn})?(?![a-z])`, 4);
    });
    place(["29"], `(?<![${HAN}])광주시${AFTER}`, 4);              /* 광주광역시, or 광주시 in 경기도: we ask which one */
    place(["29"], `(?<![${HAN}])광주(?=시장)`, 4); place(["41610"], `(?<![${HAN}])광주(?=시장)`, 4);
    place(["36110"], `(?<![${HAN}])세종특별자치(?=시장)`, 4);
    Object.entries({ 11: "서울특별", 26: "부산광역", 27: "대구광역", 28: "인천광역", 29: "광주광역", 30: "대전광역", 31: "울산광역" }).forEach(([id, w]) => place([id], `(?<![${HAN}])${w}(?=시장)`, 4));
    D.regions.forEach(([ids, ko, en]) => { words.push({ re: new RegExp(`(?<![${HAN}])(?:${ko})(?:\\s*(?:지역|지방|권))?${AFTER}`, "g"), cat: "region", data: ids, prio: 4 }); if (en) add("region", 4, ids, en); });
  }
  /* the candidates in the constituencies and for mayor: name -> [{election, race, rank}] */
  let runs = null;
  const candidates = () => { if (!runs) { runs = new Map(); for (const e in W.seats) W.seats[e].forEach(x => x.r.forEach((r, k) => { if (!runs.has(r[0])) runs.set(r[0], []); runs.get(r[0]).push({ e, x, k }); })); } return runs; };

  /* ==================== 2. reading a question ==================== */
  const tidy = s => s.normalize("NFC").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d)\+/g, "$1 plus ")
    .replace(/(\d{1,4})\s*(?:-|\u2013|\u2014|~|\u301c|to\b|and\b|에서)\s*(\d{1,4})(?!\d)/g, "$1~$2").replace(/([a-z])[-\u2013](?=[a-z])/g, "$1 ").replace(/(\d)\.(?!\d)/g, "$1 ").replace(/(^|\D)\./g, "$1 ").replace(/[^\p{L}\p{N}%.~' ]/gu, " ").replace(/\s+/g, " ").trim();
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 };
  const TIMES = { 천만: 1e7, 백만: 1e6, 십만: 1e5, 만: 1e4, 천: 1e3, 억: 1e8, million: 1e6, thousand: 1e3, billion: 1e9, m: 1e6, k: 1e3 };

  function read(raw, asked) {                                   /* asked: the year of the question, for "last year" */
    if (!words) build();
    let s = tidy(raw); const whole = s, p = { raw, m: [], sets: [], places: [], parties: [], persons: [], absent: [], f: {}, unused: [] };
    const cut = (a, b) => { s = s.slice(0, a) + GAP.repeat(b - a) + s.slice(b); };
    const take = (re, f) => { let m; while ((m = re.exec(s))) { if (f(m) === false) return; cut(m.index, m.index + m[0].length); } };

    /* the 17th National Assembly election */
    take(/(?:제\s*)?(\d{1,2})\s*대\s*(국회의원\s*선거|국회의원|총선|국회|대통령\s*선거|대통령|대선)/, m => { p.type = /대통령|대선/.test(m[2]) ? "pres" : "na_pr"; p.nth = +m[1]; });
    take(/(?:제\s*)?(\d)\s*회\s*(?:전국동시\s*)?(?:지방\s*선거|지선)/, m => { p.type = "local_pr"; p.nth = +m[1]; });
    take(/(\d{1,2})(?:st|nd|rd|th)\s+(national assembly|presidential|general|local)(?:\s+elections?)?/, m => { p.type = { presidential: "pres", local: "local_pr" }[m[2]] || "na_pr"; p.nth = +m[1]; });
    const years = p.nth && D.nth[p.type][p.nth] ? [D.nth[p.type][p.nth]] : [];

    /* a limit: "more than 40%", "40%를 넘는" */
    const limit = (op, n, times, unit) => { p.limit = { op, n: +n * (TIMES[times] || 1), money: /원|won/.test(unit || ""), scaled: !!times, unit: unit || "" }; };
    const OPS = { ">": /초과|넘|높은|많은|큰|more|higher|greater|larger|over|above|exceed/, "<": /미만|밑|안|낮은|적은|작은|fewer|less|lower|smaller|under|below/ };
    const op = w => /이상|at least|no less/.test(w) ? ">=" : /이하|at most|no more/.test(w) ? "<=" : OPS[">"].test(w) ? ">" : "<";
    take(/(\d+(?:\.\d+)?)\s*(천만|백만|십만|만|천|억)?\s*(%p|%|퍼센트|프로|명|원)?\s*(?:(?:을|를|이|가|도)?\s*(이상|초과|넘는|넘은|넘긴|넘게|이하|미만|밑도는|안\s*되는)|보다\s*(높은|많은|큰|낮은|적은|작은))(?!\s*(?:사업|기업|일자리))/, m => p.limit ? false : limit(op(m[4] || m[5]), m[1], m[2], m[3]));
    take(/(\d+(?:\.\d+)?)\s*(million|thousand)?\s*(%|percent|won)?\s+or\s+(more|higher|over|above|less|fewer|lower|under|below)/, m => !m[2] && !m[3] ? false : limit(/less|fewer|lower|under|below/.test(m[4]) ? "<=" : ">=", m[1], m[2], m[3]));
    if (!p.limit) { const m = /(?<![a-z])(no more than|no less than|more than|higher than|greater than|larger than|over|above|exceed(?:s|ing)?|at least|fewer than|less than|lower than|smaller than|under|below|at most)\s+(\d+(?:\.\d+)?)\s*(million|thousand|billion|m|k)?\b\s*(%|percent|points?|won)?(?!\s*(?:plus|~))/.exec(s);
      if (m && !(!m[3] && !m[4] && ["20", "65", "70", "300"].includes(m[2]))) { limit(op(m[1]), m[2], m[3], m[4]); cut(m.index, m.index + m[0].length); } }

    /* time */
    const Y = "(19\\d\\d|20[0-2]\\d)", now = asked || new Date().getFullYear();
    take(new RegExp(Y + "\\s*년?~\\s*" + Y + "\\s*년?"), m => { years.push(+m[1], +m[2]); });
    take(new RegExp("(?:ever )?(?:since|after|compared (?:to|with)|than(?: in)?|from)\\s+" + Y), m => { p.from = +m[1]; });
    take(new RegExp(Y + "\\s*년?도?\\s*(?:이후|이래|부터|에\\s*비해서?|대비|보다|과\\s*비교해?서?|와\\s*비교해?서?)"), m => { p.from = +m[1]; });
    const span = n => { p.span = NUM[n] || +n; };
    take(/(?:지난|최근)\s*(\d{1,2})\s*년\s*(?:간|동안|새|사이)?/, m => span(m[1])); take(/(\d{1,2})\s*년\s*(?:간|동안|전|새|사이|만에)(?:에|보다|과|의)?/, m => span(m[1])); take(/십\s*년\s*(?:간|동안|전|새|사이)/, () => span(10));
    take(/(?:over |in |during )?(?:the )?(?:last|past|previous)\s+(\d{1,2}|one|two|three|five|ten|twenty)\s+years/, m => span(m[1])); take(/(\d{1,2}|one|two|three|five|ten|twenty)\s+years\s+ago/, m => span(m[1])); take(/(?:over |in |during )?(?:the )?(?:last|past) decade|a decade ago/, () => span(10));
    take(new RegExp("(?<!\\d)" + Y + "(?!\\d)(?!\\s*(?:세대|청년|인구))\\s*(?:년도|년)?"), m => { years.push(+m[1]); });
    take(/(?<!\d)(0\d|1\d|2[0-6])\s*년(?:도)?(?!\s*(?:간|동안|전))/, m => { years.push(2000 + +m[1]); });
    take(/재작년/, () => { years.push(now - 2); p.now = now; }); take(/작년|지난해|last year/, () => { years.push(now - 1); p.now = now; });
    const ys = uniq(years).sort(); if (ys.length > 1) { p.from = ys[0]; p.to = last(ys); } else if (ys.length) { if (p.from != null && ys[0] > p.from) p.to = ys[0]; else if (p.from == null) p.year = ys[0]; }

    /* all other words: the longest first, so that "여성 고용률" wins over "고용률" */
    const hits = []; words.forEach(w => { w.re.lastIndex = 0; let m; while ((m = w.re.exec(s))) { if (!m[0]) { w.re.lastIndex++; continue; } hits.push({ a: m.index, b: m.index + m[0].length, text: m[0], ...w }); } });
    hits.sort((x, y) => (y.b - y.a) - (x.b - x.a) || x.prio - y.prio || x.a - y.a);
    const used = [];
    hits.forEach(h => {
      const twin = used.find(u => u.a === h.a && u.b === h.b && u.cat === "place" && h.cat === "place"); if (twin) { twin.data = uniq(twin.data.concat(h.data)); return; }
      if (!used.some(u => h.a < u.b && u.a < h.b)) used.push({ ...h });
    });
    used.sort((x, y) => x.a - y.a).forEach(h => cut(h.a, h.b));
    const all = c => used.filter(h => h.cat === c);
    if (!p.type && all("election").length) p.type = all("election")[0].data;
    if (!p.type && all("mayor").length) p.type = "local_pr";
    /* 군수 are the heads of 군, 구청장 those of 구, and 시장 those of 시. The other words, and "mayor", mean all of them */
    const heads = uniq(all("mayor").map(h => /^시장/.test(h.text) ? "시" : /^군수|^county head/.test(h.text) ? "군" : /^구청장/.test(h.text) ? "구" : "all")); p.heads = heads.includes("all") || heads.length > 2 ? [] : heads;
    p.sets = uniq(all("set").map(h => h.data)); p.parties = uniq(all("party").map(h => h.data)); p.persons = uniq(all("person").map(h => h.data)); p.absent = uniq(all("absent").map(h => h.text));
    if (all("half").length) p.half = all("half")[0].data;
    p.region = all("region").length ? uniq(all("region").flatMap(h => h.data)) : null; p.latest = all("latest").length > 0;
    ["where", "provinces", "count", "when", "winner", "mayor", "compare", "why", "relation", "meaning", "special", "percent"].forEach(k => { if (all(k).length) p.f[k] = true; });
    const moves = uniq(all("change").map(h => h.data)); if (moves.length) p.change = moves.includes("up") && !moves.includes("down") ? 1 : moves.includes("down") && !moves.includes("up") ? -1 : 0;
    const tops = uniq(all("top").map(h => h.data)); if (tops.length) p.top = tops.includes("low") ? -1 : 1; p.both = tops.length > 1;
    if (all("top").some(h => /던$/.test(h.text))) p.f.when = true;                    /* "가장 높았던": a question about the past */
    if (all("fast").length) { p.top = p.top || 1; if (!p.change) p.change = 1; }       /* "aging fastest" */

    /* measures; "people" and "jobs" say little next to another measure */
    const ms = all("measure"), JOBS = ["p_mfg", "p_mfg_res", "p_ship", "p_auto", "p_elec", "p_metal", "p_chem", "p_constr", "p_hotel", "p_info", "p_health", "p_300", "p_temp_work", "inj_rate", "sep_rate", "vac_rate", "pay_work_avg"].concat(App.OCCS), other = m => ms.some(h => h.data.m !== m);
    const topic = p.sets.length || p.absent.length || p.parties.length || p.persons.length || p.type || p.f.winner;
    const listed = (x, y) => new RegExp([x, y].map(h => esc(h.text).replace(/ /g, "[\\s-]*")).join("\\s*[,·&/]\\s*"), "i").test(raw.normalize("NFC"));      /* "population, jobs": two measures */
    const beside = h => ms.some(x => x.data.m !== h.data.m && !whole.slice(Math.min(x.b, h.b), Math.max(x.a, h.a)).trim() && !(x.a < h.a ? listed(x, h) : listed(h, x)));      /* "oldest population" */
    ms.forEach(h => {
      const { m } = h.data, next = whole.slice(h.b).trim(); if (m === "pop" && beside(h)) return;
      if (m === "pop" && (/people|residents|inhabitants|주민|거주자|사는/.test(h.text) ? other(m) || topic : other(m) && (/^(중|가운데|의|대비|비율|비중|에서)/.test(next) || /(of|in) (the )?$/.test(whole.slice(0, h.a))))) return;
      if (m === "jobs" && ms.some(x => JOBS.includes(x.data.m))) return;
      if (!p.m.some(x => x.m === m)) p.m.push(h.data);
    });

    /* places: 동구 is in six cities, and the province next to it or the place before it tells which one */
    const pl = all("place").map(h => ({ ids: h.data, text: h.text }));
    pl.forEach((x, i) => { if (x.ids.length < 2) return;
      const parent = pl.find(y => y.ids.length === 1 && U[y.ids[0]].level === "province" && x.ids.some(d => U[d].p === y.ids[0])) || (i && pl[i - 1].ids.length === 1 ? { ids: [U[pl[i - 1].ids[0]].p] } : null);
      const mine = parent && x.ids.filter(d => U[d].p === parent.ids[0]); if (mine && mine.length === 1) { x.ids = mine; if (parent.text) parent.drop = true; } });
    const kept = pl.filter(x => !x.drop && !(x.ids.length === 1 && U[x.ids[0]].level === "province" && !all("compare").length && pl.some(y => y !== x && y.ids.length === 1 && U[y.ids[0]].p === x.ids[0])));
    p.places = kept.filter((x, i) => kept.findIndex(y => y.ids.join() === x.ids.join()) === i).map(x => x.ids);
    if (all("here").length && S.u !== "00" && !p.places.length) { p.places.push([S.u]); leaned = true; }
    p.nation = all("nation").length > 0 && !(p.places.length && /몇\s*위|몇\s*번째|순위|rank/.test(whole));      /* "전국 몇 위": the rank among all districts, not a comparison with the country */

    /* a number that is left over: "top 5" */
    take(/(?<!\d)(\d{1,3})(?!\d)\s*(?:곳|개|위|군데)?/, m => { if (!p.n && +m[1] > 0) p.n = Math.min(+m[1], 229); });
    take(/(?<![a-z])(three|five|ten|twenty)(?![a-z])/, m => { p.n = p.n || NUM[m[1]]; });

    /* what remains: the name of a candidate, an ending, or a word that we do not know */
    const E = `(?:${D.filler.endings})`, F = `(?:${D.filler.words.replace(/ /g, "\\s*")})`, plainKo = new RegExp(`^(?:${F}${E}{0,3}){1,3}$`), afterWord = new RegExp(`^${E}{0,3}(?:${F}${E}{0,3}){0,3}$`), plainEn = new Set(D.filler.english.split("|"));
    for (const m of s.matchAll(/[^\s\u0001%.~]+/g)) {
      const w = m[0].replace(/^'+|'+$/g, ""), glued = s[m.index - 1] === GAP; if (!w || /^\d+$/.test(w) || plainEn.has(w) || plainEn.has(w.replace(/'s$/, ""))) continue;
      if (/[가-힣]/.test(w)) {
        const name = glued ? null : [4, 3, 2].map(n => w.slice(0, n)).find((n, k) => n.length === 4 - k && candidates().has(n) && (n.length > 2 || w === n) && new RegExp(`^${E}{0,3}$`).test(w.slice(n.length)));
        if (name && !(name.length === 2 && plainKo.test(w))) { p.persons.push(name); continue; }
        if ((glued ? afterWord : plainKo).test(w)) continue;
      }
      p.unused.push(w);
    }
    p.unused = uniq(p.unused);
    /* "voted for Yoon": the family name of a candidate for president, in a question about votes */
    if (!p.persons.length && (p.type === "pres" || p.sets.includes("votes") || p.f.winner)) {
      const runs = Q.parties.flatMap(x => x.runs.filter(r => r.who && r.pct != null).map(r => ({ r, year: Q.elections[r.e].year, name: plain(r.who[1]).split(" ")[0] }))), y = p.year || p.to;
      const w = p.unused.find(w => runs.some(r => r.name === w && (y == null || r.year === y))); if (w) { p.persons.push(runs.filter(r => r.name === w && (y == null || r.year === y)).sort((a, b) => b.r.pct - a.r.pct)[0].r.who[0]); p.unused = p.unused.filter(x => x !== w); }
    }
    const young = p.m.find(x => x.m === "p_2039"), moving = p.m.find(x => /^mig_net(_rate)?$/.test(x.m)); if (young && moving) p.m = p.m.filter(x => x !== young && x !== moving).concat({ m: "mig_net_2039_rate", also: ["mig_net_rate", "p_2039"], lean: moving.lean });      /* "청년이 가장 많이 떠난 곳" */
    const women = p.m.find(x => x.m === "emp_rate_f"), men = p.m.find(x => x.m === "emp_rate_m"); if (women && men && p.f.compare) p.m = [{ m: "emp_gap", also: ["emp_rate_f", "emp_rate_m"], lean: 0 }];
    const flat = p.m.find(x => x.m === "p_apt"); if (flat && /비싼|비싸|싼|저렴|expensive|cheap|afford|buy|cost/.test(whole)) Object.assign(flat, { m: "apt_index", also: ["p_apt"] });
    if (!p.m.length && !p.sets.length && !p.parties.length && !p.persons.length && !p.type && !p.absent.length && p.change && (p.f.where || p.f.count || all("place").length)) p.m.push({ m: "pop", also: [], lean: 0 });      /* "Which districts are shrinking?" */
    p.linked = p.m.length > 1 && !ms.slice(1).some((h, k) => /^\s*(와|과|랑|이랑|하고|및|and)\s*(?:the\s+)?$/.test(whole.slice(ms[k].b, h.a)) || listed(ms[k], h));   /* two measures without "and" between them */
    p.follow = /^(그럼|그러면|그렇다면|what about|how about|and )/.test(whole);
    return p;
  }

  /* ==================== 3. looking up periods and numbers ==================== */
  const yearOf = (m, i) => Math.floor(M[m].t.x[i] + .001), all = m => M[m].t.k.map((_, i) => i);
  /* the period that the question asks about, and for a change also the earlier one */
  function period(m, p, want) {
    const t = M[m].t, notes = [], vote = App.isVote(m); let among = all(m), year = p.to != null ? p.to : p.year, type = p.type;
    if (vote) {
      const has = k => App.elections(m, k);
      if (!type) type = ["na_pr", "pres", "local_pr"].find(k => year == null || has(k).some(i => yearOf(m, i) === year)) || "na_pr";
      among = has(type);
    } else if (p.half) { const h = among.filter(i => t.k[i].endsWith(p.half)); if (h.length) among = h; }
    const near = (y, list) => list.reduce((b, i) => b == null || Math.abs(yearOf(m, i) - y) <= Math.abs(yearOf(m, b) - y) ? i : b, null);
    const tell = (y, i) => { if (i != null && yearOf(m, i) !== y) notes.push(vote ? A.nearestElection(type, y) : A.nearest(y)); };
    let i = year == null ? last(among) : near(year, among); if (year != null) tell(year, i);
    let from = null;
    if (want) {
      const c = App.before(m, i), to = yearOf(m, i), y = p.from != null ? p.from : p.span ? to - p.span : year != null && p.to == null && !vote ? to - 1 : null;
      from = !c.length ? null : y != null ? near(y, c) : vote && year != null ? last(c) : c[0];
      if (p.from != null && (from != null || !notes.length)) tell(p.from, from != null ? from : i);
    }
    return { i, from, notes: uniq(notes), type };
  }
  const name = u => App.long(u), when = (m, i) => App.when(m, i).replace(/^the /, ""), short = (m, i) => App.short(m, i);
  const names = l => l.length < 4 ? l.map(name).join(", ") : l.slice(0, 2).map(name).join(", ") + " +" + (l.length - 2);
  const pool = p => {
    const prov = p.f.provinces, inside = p.region || p.places.filter(x => x.length === 1 && U[x[0]].level === "province").map(x => x[0]);
    const list = prov ? App.provinces : App.districts; return { prov, inside, list: inside.length ? list.filter(d => inside.includes(prov ? d.id : d.p)) : list };
  };
  const rank = (m, u, i) => { const d = U[u].level === "province" ? App.provinces : App.districts, a = d.map(x => App.value(m, x.id, i)).filter(x => x != null), v = App.value(m, u, i); return v == null || U[u].level === "nation" ? null : [1 + a.filter(x => x > v).length, a.length, 1 + a.filter(x => x < v).length]; };
  const pct = d => (d > 0 ? "+" : "") + App.num(d, 1) + "%";
  const bare = (m, v) => App.isVote(m) || M[m].suffix === "%" ? App.num(v, 1) + "%" : App.fmt(m, v);

  /* the same view on the map and in the rest of the panel */
  const show = o => {
    if (o.u) { if (o.u !== S.u) App.setPlace(o.u); if (S.v !== (o.v || null)) App.setSecond(o.v || null); App.reveal(o.u); }
    if (o.m) App.setMeasure(o.m, M[o.m].map ? o.i : undefined, App.isLead(o.m) || o.from == null ? null : o.from);
  };

  /* ==================== 4. the parts of an answer ==================== */
  const P = x => el("p", null, x);
  const go = (text, act, on) => el("button", { type: "button", "aria-pressed": on ? "true" : null, onclick: act }, text);
  const chips = (label, list) => list.length ? el("div", { class: "chips" }, label ? el("span", null, label) : null, list) : null;
  const wide = () => S.large === "ask", openPlace = u => { App.wide(null); App.setPlace(u); App.reveal(u); };
  /* a list of places with bars; a click opens the place. Long lists are folded, and in the large view they have two columns. */
  function bars(items, o) {
    const most = Math.max(...items.map(x => Math.abs(x.v)), 1e-9), box = el("div", { class: "rows" }); let open = false, was = null;
    const b = el("button", { type: "button", class: "link fold", onclick: () => { open = !open; draw(); } });
    function draw() {
      was = wide(); const first = o.n || (was ? 30 : 10), now = open ? items : items.slice(0, first);
      box.replaceChildren(...now.map(x => el("button", { type: "button", class: "win", onclick: () => openPlace(x.u) },
        el("span", { class: "k" }, o.rank === false ? "" : String(x.r)), el("span", null, App.name(x.u), App.where(x.u) ? el("small", null, App.where(x.u)) : null),
        el("span", { class: "bar", "aria-hidden": "true" }, el("i", { style: `width:${(100 * Math.abs(x.v) / most).toFixed(2)}%;background:${o.color(x)}` })), el("span", { class: "v" }, x.text, x.small ? el("small", null, x.small) : null))));
      box.classList.toggle("halves", was && now.length > 10); b.hidden = items.length <= first; b.textContent = open ? A.fewer : A.showAll(items.length);
    }
    draw(); draws.push(() => { if (was !== wide()) draw(); }); return [box, b];
  }
  /* a line chart for some places, drawn once the answer is on the page */
  const tones = m => { const a = [App.lineColor(m), App.SECOND, "#d99a00", "#2a8c7b", "#cf4a43", "#3398e1", "#78716c"]; return uniq(a); };
  function chart(m, us, i, from) {
    const vote = App.isVote(m), among = vote ? App.elections(m, M[m].t.type[i]) : all(m), t = M[m].t, take = u => { const a = App.series(m, u); return a && among.map(j => a[j]); };
    const lines = us.filter(u => take(u)).map((u, k) => ({ name: App.name(u), color: tones(m)[k], y: take(u), main: true, dots: among.length <= 7, hollow: j => App.flag(m, u, among[j]) === 1 }));
    if (!App.isCount(m) && !us.includes("00")) { const r = take("00") ? "00" : take("median") ? "median" : null; if (r) lines.push({ name: App.name(r), color: "#6b645f", width: 1.5, dash: "5 4", y: take(r) }); }
    const ok = lines.filter(l => l.y.some(v => v != null)); if (!ok.length || among.length < 2) return [];
    const plot = el("div", { class: "chart" });
    draws.push(() => App.lineChart(plot, { x: among.map(j => t.x[j]), labels: among.map(j => t.l[j]), lines: ok, suffix: M[m].suffix, fmt: x => App.fmt(m, x), at: among.indexOf(i), from: from == null ? null : among.indexOf(from), zero: M[m].ramp === "diverge", ticks: vote || among.length <= 7 ? "each" : null, height: wide() ? 400 : 200, big: wide(),
      label: T.chartLabel(M[m].label, t.l[among[0]], t.l[last(among)], ok.map(l => l.name).join(", "), null) }));
    return [el("ul", { class: "keys" }, ok.map(l => el("li", null, App.key(l.color, l.dash), l.name))), plot];
  }
  let draws = [];
  /* cautions about a measure in some places and periods */
  const cautions = (m, us, is) => {
    const f = new Set(us.flatMap(u => is.filter(i => i != null).map(i => App.flag(m, u, i)))), out = [];
    if (f.has(1)) out.push(T.hollow); if (f.has(2) && us.length < 6) out.push(us.some(u => U[u].level === "province") ? T.partialProvince : T.partialDistrict); if (f.has(3) && us.length < 6) out.push(T.divided);
    if (is.length > 1 && is[1] != null) out.push(...App.cuts(m, is[1], is[0]), M[m].suffix === "%" ? T.inPoints : null); return out;
  };
  const about = m => [M[m].desc, m === "apt_index" ? M[m].note : null];

  /* ==================== 5. the answers ==================== */
  /* Moves and births happen all year, so over several years we add them up. For moves per 100 residents, we take the average year. */
  const FLOW = { mig_net: "total", births: "total", mig_net_rate: "average", mig_net_2039_rate: "average" };
  const sum = (m, a) => a.some(x => x == null) ? null : a.reduce((x, y) => x + y, 0) / (FLOW[m] === "average" ? a.length : 1);
  /* the years of the question end before, or in, the first year with a number: then there is no change to show */
  const noChange = (p, d) => say({ title: M[d.m].label, lead: App.isVote(d.m) ? A.firstElection : A.startsIn(yearOf(d.m, 0)), notes: [], m: d.m, p, d });
  /* a ranking of districts or provinces: by value, by change, or by the total over some years */
  function ranking(p, d) {
    const m = d.m, c = pool(p), apt = m === "apt_index", moved = p.change != null || apt || (p.from != null || p.span) && !FLOW[m];
    const some = !moved && (p.from != null || p.span), w = period(m, p, moved || some), i = w.i, from = w.from, count = App.isCount(m), rel = apt || p.f.percent && count;
    if (moved && from == null) return noChange(p, d);
    const total = some && from != null;                      /* when our numbers start after the years of the question, we show the first year */
    const months = total ? all(m).filter(j => j >= from && j <= i) : null, notes = [...w.notes];
    const get = u => { if (total) { const a = months.map(j => App.value(m, u, j)); return sum(m, a); } if (!moved) return App.value(m, u, i);
      const x = App.value(m, u, from), y = App.value(m, u, i); return x == null || y == null ? null : rel ? (x ? 100 * (y / x - 1) : null) : App.change(m, u, from, i); };
    const got = c.list.map(x => ({ u: x.id, v: get(x.id) })).filter(x => x.v != null), n = got.length;
    if (!n) return say({ title: M[m].label, lead: T.lack[c.prov ? "province" : "sigungu"], notes, m, p, d });
    const any = moved && !p.change, dir = moved ? (p.change || (p.top === -1 ? -1 : 1)) : p.both ? 1 : (d.lean || 1) * (p.top === -1 ? -1 : 1);
    if (apt && p.change == null) notes.push(A.aptOnly);
    let list = got.slice().sort((a, b) => any ? Math.abs(b.v) - Math.abs(a.v) : dir * (b.v - a.v)); if (moved && !any) list = list.filter(x => dir * x.v > 0);
    list.forEach((x, k) => { x.r = 1 + (k && list[k - 1].v === x.v ? list[k - 1].r - 1 : k); const y0 = moved ? App.value(m, x.u, from) : null, y1 = App.value(m, x.u, i);
      x.text = total ? App.fmt(m, x.v) : !moved ? App.fmt(m, x.v) : rel ? pct(x.v) : App.fmtChange(m, x.v);
      x.small = !moved ? (!total && App.flag(m, x.u, i) === 1 ? T.imprecise.trim() : null) : count && !apt ? (rel ? App.fmtChange(m, App.change(m, x.u, from, i)) : y0 > 0 ? pct(100 * (y1 / y0 - 1)) : null) : T.fromTo(App.fmt(m, y0), App.fmt(m, y1)); });
    const span = moved ? T.span(short(m, from), short(m, i)) : null, vote = App.isVote(m);
    const title = total ? A[FLOW[m]](M[m].label, short(m, from), short(m, i)) : moved ? T.changeTitle(M[m].label, vote ? T.elections(M[m].t.type[i]) : null, span) : T.mapTitle(M[m].label, when(m, i));
    const top = list.length ? list.filter(x => x.v === list[0].v).map(x => x.u) : [], up = got.filter(x => x.v > 0).length, down = got.filter(x => x.v < 0).length;
    const lead = !list.length ? A.nobody(dir) : moved ? A.most(list[0].v > 0 ? 1 : -1, names(top), count && !apt && !rel && list[0].small ? A.both(list[0].text, list[0].small) : list[0].text) : p.both && !p.n ? A.highLow(names(top), list[0].text, names(list.filter(x => x.v === last(list).v).map(x => x.u)), last(list).text, count)
      : /^mig_net/.test(m) && dir * list[0].v > 0 ? A.gain(dir, n, names(top), list[0].text, c.prov) : (c.prov ? A.topProvince : A.top)(dir, n, names(top), list[0].text, count);
    const nation = App.value(m, "00", i), color = x => moved ? App.CHANGE[x.v > 0 ? 5 : 1] : App.lineColor(m);
    show({ m, i, from: moved ? from : null });
    return say({ title, tag: [c.inside.length ? A.within(c.inside.map(u => App.name(u)).join(", ")) : null, rel && !apt ? A.byPercent : null], lead: [lead, moved ? " " + A.moved(up, down, n, c.prov) : ""],
      body: [...bars(p.n ? list.slice(0, p.n) : list, { color, n: p.n }), !moved && !total && !count && nation != null ? el("p", { class: "nation" }, App.name("00") + ": " + App.fmt(m, nation)) : null],
      notes: [...notes, ...about(m), M[m].map ? null : A.noMap, ...cautions(m, list.slice(0, 10).map(x => x.u), [i, moved ? from : null])], m, p, d, list: M[m].map && !c.prov && !total,
      rows: () => list.map(x => total ? { ...App.place(x.u), measure: M[m].label, from_period: T.inTable(M[m].t.l[from]), to_period: T.inTable(M[m].t.l[i]), value: x.v, unit: M[m].suffix, source: App.source(m) } : moved ? App.changeRow(m, x.u, from, i) : App.number(m, x.u, i)) });
  }

  /* how many districts are above or below a limit, or went up or down */
  function counting(p, d) {
    const m = d.m, c = pool(p), moved = !p.limit, w = period(m, p, moved || p.change != null), i = w.i, from = moved || p.change != null ? w.from : null, L = p.limit, q = M[m];
    if ((moved || p.change != null) && from == null) return noChange(p, d);
    let limit = L ? L.n : null; const notes = [...w.notes], pay = /^(만원|million won)$/.test(q.suffix);
    if (L && pay && L.scaled) limit /= q.suffix === "만원" ? 1e4 : 1e6;
    if (L && pay && limit < (q.suffix === "만원" ? 1200 : 12)) { notes.push(A.monthly(App.fmt(m, limit).replace(/\.0(?= )/, ""), App.fmt(m, 12 * limit).replace(/\.0(?= )/, ""))); limit *= 12; }      /* people speak of pay per month */
    const get = u => from != null ? App.change(m, u, from, i) : App.value(m, u, i), OK = { ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, "<=": (a, b) => a <= b };
    const sign = p.change < 0 ? -1 : 1, got = c.list.map(x => ({ u: x.id, v: get(x.id) })).filter(x => x.v != null);
    const list = got.filter(x => L ? OK[L.op](from != null ? sign * x.v : x.v, limit) : sign * x.v > 0), low = L ? L.op[0] === "<" : sign < 0;
    list.sort((a, b) => low ? a.v - b.v : b.v - a.v).forEach((x, k) => { x.r = 1 + (k && list[k - 1].v === x.v ? list[k - 1].r - 1 : k); x.text = from != null ? App.fmtChange(m, x.v) : App.fmt(m, x.v); x.small = from == null && App.flag(m, x.u, i) === 1 ? T.imprecise.trim() : null; });
    const what = L ? A.condition(L.op, App.fmt(m, limit).replace(/\.0(?=%|$| )/, "")) : sign > 0 ? A.wentUp : A.wentDown;
    const title = from != null ? T.changeTitle(q.label, App.isVote(m) ? T.elections(q.t.type[i]) : null, T.span(short(m, from), short(m, i))) : T.mapTitle(q.label, when(m, i));
    show({ m, i, from });
    return say({ title, tag: [what, c.inside.length ? A.within(c.inside.map(u => App.name(u)).join(", ")) : null], lead: el("b", null, A.count(list.length, got.length, c.prov)), body: list.length ? bars(list, { color: x => from != null ? App.CHANGE[x.v > 0 ? 5 : 1] : App.lineColor(m) }) : [],
      notes: [...notes, ...about(m), ...cautions(m, list.slice(0, 10).map(x => x.u), [i, from])], m, p, d, list: q.map && !c.prov, rows: list.length ? () => list.map(x => from != null ? App.changeRow(m, x.u, from, i) : App.number(m, x.u, i)) : null });
  }

  /* the period with a number for all places, close to the one that we want */
  const filled = (m, us, w, asked, notes) => {
    if (us.every(u => App.value(m, u, w.i) != null)) return w.i;
    const vote = App.isVote(m), among = (vote ? App.elections(m, M[m].t.type[w.i]) : all(m)).filter(j => us.every(u => App.value(m, u, j) != null)); if (!among.length) return w.i;
    const j = among.reduce((b, k) => Math.abs(M[m].t.x[k] - M[m].t.x[w.i]) < Math.abs(M[m].t.x[b] - M[m].t.x[w.i]) ? k : b); if (asked != null) notes.push(A.nearest(asked)); return j;
  };
  const place = u => u === "00" ? T.nationIn : name(u);

  /* one measure in one place */
  function value(p, d, u) {
    const m = d.m, want = p.change != null || p.from != null || p.span != null, asked = p.to != null ? p.to : p.year, w = period(m, p, want), notes = [...w.notes];
    if (!App.series(m, u) || App.lastIndex(m, u) < 0) { if (u === "00" && App.series(m, "median")) return middle(p, d, w); return say({ title: A.place(M[m].label, place(u)), lead: T.lack[U[u].level], notes, m, p, d, after: () => show({ u }) }); }
    const i = filled(m, [u], w, asked, notes), v = App.value(m, u, i), r = m === "apt_index" ? null : rank(m, u, i), q = M[m];
    let from = w.from; if (want && from != null && App.value(m, u, from) == null) { const c = App.before(m, i).filter(j => App.value(m, u, j) != null); from = c.length ? c.reduce((b, k) => Math.abs(k - w.from) < Math.abs(b - w.from) ? k : b) : null; if (from != null) notes.push(A.nearest(yearOf(m, w.from))); }
    if (FLOW[m] && from != null && p.change == null) {
      const js = all(m).filter(j => j >= from && j <= i), v_ = sum(m, js.map(j => App.value(m, u, j)));
      if (v_ != null) { show({ u, m, i }); return say({ title: A[FLOW[m]](A.place(M[m].label, place(u)), short(m, from), short(m, i)), lead: el("p", { class: "big" }, el("b", null, App.fmt(m, v_))), body: chart(m, [u], i, from), notes: [...notes, ...about(m), ...cautions(m, [u], [i])], m, p, d, rows: () => js.map(j => App.number(m, u, j)) }); }
    }
    const dlt = from == null ? null : App.change(m, u, from, i), x = from == null ? null : App.value(m, u, from), cmp = App.isCount(m) || u === "00" ? null : App.value(m, "00", i) != null ? "00" : App.series(m, "median") ? "median" : null;
    const lead = dlt != null ? [el("p", { class: "big" }, el("b", null, App.fmtChange(m, dlt)), el("span", null, T.span(short(m, from), short(m, i))), (App.isCount(m) || m === "apt_index") && x > 0 ? el("span", null, pct(100 * (v / x - 1))) : null), P(A.changed(App.when(m, from), App.fmt(m, x), App.when(m, i), App.fmt(m, v))), between(m, u, from, i)]
      : el("p", { class: "big" }, el("b", null, App.fmt(m, v)), el("span", null, T.at(App.when(m, i))), r && U[u].level === "sigungu" ? el("span", null, T.rank(r[0], r[1], App.isCount(m))) : r ? el("span", null, A.rankOf(r[0], r[1])) : null, cmp ? el("span", null, App.name(cmp) + " " + App.fmt(m, App.value(m, cmp, i))) : null);
    show({ u, m, i, from });
    return say({ title: A.place(q.label, place(u)), lead, body: chart(m, [u], i, from), notes: [...notes, ...about(m), ...cautions(m, [u], [i, from])], m, p, d, rows: () => (App.isVote(m) ? App.elections(m, q.t.type[i]) : all(m)).map(j => App.number(m, u, j)).filter(r => r.value != null) });
  }
  /* the highest and the lowest number on the way, when they are not at the two ends */
  function between(m, u, a, b) {
    const js = (App.isVote(m) ? App.elections(m, M[m].t.type[b]) : all(m)).filter(j => j >= a && j <= b && App.value(m, u, j) != null), by = js.slice().sort((x, y) => App.value(m, u, y) - App.value(m, u, x)), f = j => bare(m, App.value(m, u, j)), hi = by[0], lo = last(by);
    const v = j => App.value(m, u, j), ends = [v(a), v(b)]; return ends.includes(v(hi)) && ends.includes(v(lo)) ? null : P(A.peak(App.when(m, hi), f(hi), App.when(m, lo), f(lo), App.isCount(m)));
  }
  /* the whole country where we have only the middle district */
  function middle(p, d, w) {
    const m = d.m, i = w.i; show({ u: "00", m, i });
    return say({ title: A.place(M[m].label, T.nationIn), lead: el("p", { class: "big" }, el("b", null, App.fmt(m, App.value(m, "median", i))), el("span", null, T.median + ", " + when(m, i))), body: chart(m, ["median"], i), notes: [...w.notes, T.middle(M[m].family === "LALFS"), ...about(m)], m, p, d });
  }

  /* the years with the highest and the lowest number in a place */
  function peak(p, d, u) {
    const m = d.m, type = p.type || "na_pr", js = (App.isVote(m) ? App.elections(m, type) : all(m)).filter(j => App.value(m, u, j) != null); if (js.length < 2) return value(p, d, u);
    const by = js.slice().sort((a, b) => App.value(m, u, b) - App.value(m, u, a)), hi = by[0], lo = last(by), f = j => bare(m, App.value(m, u, j)), low = p.top === -1;
    show({ u, m, i: low ? lo : hi });
    return say({ title: A.place(M[m].label, place(u)), lead: A.peak(App.when(m, hi), f(hi), App.when(m, lo), f(lo), App.isCount(m)), body: chart(m, [u], low ? lo : hi), notes: [...about(m), ...cautions(m, [u], [hi])], m, p, d, rows: () => js.map(j => App.number(m, u, j)) });
  }

  /* one measure in two or more places */
  function comparing(p, d, us) {
    const m = d.m, want = p.change != null || p.from != null || p.span != null, w = period(m, p, want), notes = [...w.notes], i = filled(m, us, w, p.to != null ? p.to : p.year, notes), count = App.isCount(m), from = want ? w.from : null;
    const get = u => from != null ? App.change(m, u, from, i) : App.value(m, u, i), f = v => from != null ? App.fmtChange(m, v) : App.fmt(m, v), ok = us.filter(u => get(u) != null).sort((a, b) => get(b) - get(a));
    const lead = m === "apt_index" && from == null ? null : ok.length < 2 ? null : get(ok[0]) === get(last(ok)) ? A.same : ok.length === 2 ? A.than(name(ok[0]), name(ok[1]), App.fmtChange(m, Math.round((get(ok[0]) - get(ok[1])) * 100) / 100).replace(/^\+/, ""), count) : A.highLow(name(ok[0]), f(get(ok[0])), name(last(ok)), f(get(last(ok))), count);
    const real = us.filter(u => u !== "00"); show({ u: real[0], v: real[1], m, i, from });
    return say({ title: from != null ? T.changeTitle(M[m].label, App.isVote(m) ? T.elections(M[m].t.type[i]) : null, T.span(short(m, from), short(m, i))) : T.mapTitle(M[m].label, when(m, i)), lead,
      body: [...us.map((u, k) => { const r = from == null && m !== "apt_index" ? rank(m, u, i) : null; return el("p", { class: "big two" }, el("span", { class: "who" }, App.key(tones(m)[k]), name(u)), el("b", null, f(get(u))), r ? el("span", null, U[u].level === "sigungu" ? T.rank(r[0], r[1], count) : A.rankOf(r[0], r[1])) : null); }), ...chart(m, us, i, from)],
      notes: [...notes, ...us.filter(u => get(u) == null).map(u => name(u) + ": " + T.lack[U[u].level]), ...about(m), ...cautions(m, us, [i, from])], m, p, d, rows: () => us.flatMap(u => all(m).map(j => App.number(m, u, j)).filter(r => r.value != null)) });
  }

  /* several measures in one or more places: a table, or lines with a small chart */
  const MAIN = ["pop", "p_65", "p_2039", "mig_net_rate", "jobs", "p_mfg", "wage_avg", "unemp_rate", "p_apt"];
  const newest = (m, u, p) => { const w = period(m, p || {}, false); return p && (p.year || p.to) ? filled(m, [u], w, null, []) : App.lastIndex(m, u, App.isVote(m) ? App.elections(m, M[m].t.type[w.i]) : null); };
  function several(p, ms, u, title, notes, ranks) {
    show({ u, m: ms[0], i: M[ms[0]].map ? newest(ms[0], u, p) : undefined });
    return say({ title: title || A.overview(place(u)), body: [el("div", { class: "rows" }, ms.filter(m => App.series(m, u) && App.lastIndex(m, u) >= 0).map(m => {
      const i = newest(m, u, p), r = m === "apt_index" ? null : rank(m, u, i);
      return el("button", { type: "button", class: "row", onclick: () => pick("one", m, u) }, el("span", null, M[m].label, el("small", null, M[m].t.l[i])), App.spark(m, u, App.isVote(m) ? App.elections(m, M[m].t.type[i]) : null),
        el("span", { class: "v" }, App.fmt(m, App.value(m, u, i)), r ? el("small", null, A.rankOf(r[0], r[1])) : null)); }))], notes: notes || [], p, more: ranks ? [] : [u !== "00" ? go(A.standout(App.name(u)), () => pick("special", u)) : null],
      rows: () => ms.filter(m => App.series(m, u)).map(m => App.number(m, u, newest(m, u, p))) });
  }
  function side(p, us) {
    const ms = p.m.length ? p.m.map(d => d.m) : MAIN, real = us.filter(u => u !== "00"); show({ u: real[0], v: real[1] });
    return say({ title: us.map(name).join(", "), body: [el("div", { class: "scroll whole" }, el("table", null, el("thead", null, el("tr", null, el("th", null, ""), us.map(u => el("th", { class: "n" }, App.name(u))))),
      el("tbody", null, ms.map(m => { const i = Math.min(...us.map(u => App.lastIndex(m, u)).filter(x => x >= 0)); return el("tr", null, el("td", { class: "wrap" }, el("button", { type: "button", class: "link", onclick: () => pick("row", m) }, M[m].label), el("small", null, " " + (M[m].t.l[i] || ""))), us.map(u => el("td", { class: "n" }, App.value(m, u, i) == null ? "\u2013" : App.fmt(m, App.value(m, u, i))))); }))))],
      p, rows: () => ms.flatMap(m => { const i = Math.min(...us.map(u => App.lastIndex(m, u)).filter(x => x >= 0)); return us.map(u => App.number(m, u, i)); }) });
  }
  /* the measures in which a district is most unlike the others */
  function standout(p, u) {
    const list = App.measures.filter(q => q.id !== "apt_index").map(q => { const i = newest(q.id, u); if (i == null || i < 0) return null; const r = rank(q.id, u, i); if (!r) return null; const same = r[1] - (r[0] - 1) - (r[2] - 1);
      return same > 3 ? null : { m: q.id, s: Math.min(r[0], r[2]) / r[1] }; }).filter(Boolean).sort((a, b) => a.s - b.s).slice(0, 7);
    return several(p, list.map(x => x.m), u, A.standout(place(u)), [U[u].level === "province" ? A.standoutText(App.provinces.length, true) : A.standoutText(App.districts.length)], true);
  }

  /* all party groups, occupations or age groups of a place */
  function groups(p, set, u) {
    const ms = { votes: App.BLOCS, occ: App.OCCS, age: App.AGES }[set], w = period(ms[0], p, p.change != null || p.from != null || p.span != null), i = w.i, from = w.from, top = Math.max(...ms.map(m => App.value(m, u, i)));
    const lead = { votes: "first_vote", occ: "first_occ" }[set], f = lead && App.first(lead, u, i);
    show({ u, m: lead || "p_65", i });
    return say({ title: T.mapTitle(A.place(A.groups[set], place(u)), when(ms[0], i)), lead: f ? [el("b", null, App.group(f.m)), " ", T.firstSay(App.fmt(f.m, f.v), App.when(ms[0], i), App.ahead(f), App.groupIn(f.next))] : null,
      body: [el("div", { class: "rows" }, ms.map(m => V.line("", set === "occ" ? M[m].label : M[m].tile, from == null ? null : T.since(App.fmtChange(m, App.change(m, u, from, i)), short(m, from)), 100 * App.value(m, u, i) / top, App.lineOf(m) || "#3ba6f1", App.fmt(m, App.value(m, u, i)))))],
      notes: [...w.notes, set === "votes" ? T.votesText[M[ms[0]].t.type[i]] : null, ...cautions(ms[0], [u], [i])], m: ms[0], p, elections: set === "votes" ? i : null, rows: () => ms.map(m => App.number(m, u, i)) });
  }

  /* who came first and second in a place */
  function winners(p, u) {
    const w = period(VOTE, p, false), i = w.i, type = M[VOTE].t.type[i], race = V.raceOf(i), l = race ? V.seatsOf(u, i) : [], one = V.district(u) && l.length === 1 ? l[0].r[0] : null, f = V.firstTwo(u, i)[0];
    const lead = one ? [el("b", null, one[0]), (type === "local_pr" ? ", " + race.name(l[0].ko, l[0].en) : "") + ", " + V.partyOf(W.names[one[1]]) + ", " + (one[2] == null ? T.uncontested : App.num(one[2], 1) + "%")] : type === "pres" ? [el("b", null, T.person(f.n.who)), ", " + V.partyOf(f.n) + ", " + App.num(f.pct, 1) + "%"] : race && l.length ? (V.district(u) ? null : most(V.tally(u, i), race)) : p.f.mayor ? null : [el("b", null, V.partyOf(f.n)), ", " + App.num(f.pct, 1) + "%"];
    show({ u, m: "first_vote", i });
    return say({ title: T.mapTitle(A.place(T.winTitle, place(u)), when(VOTE, i)), lead, body: V.results(u, i), notes: [...w.notes, T.winText[type], V.moved(u, i), ...cautions(VOTE, [u], [i])], m: VOTE, p, elections: i, rows: () => V.rowsOf(u, i) });
  }
  /* the party that won most races, or several that won the same number */
  const most = (sum, race) => { const top = sum.filter(x => x.seats === sum[0].seats); return [el("b", null, top.map(x => V.partyOf(x.n)).join(", ")), ", " + T.seats(top[0].seats) + (T.lang === "en" ? " " + race.unit + (top.length > 1 ? " each" : "") : "")]; };
  /* Mayors and county heads: both candidates in one district, or the winners in a province, in the whole country, of one party or of one party group. */
  function mayors(p, us) {
    const w = period(VOTE, p, false), t = M[VOTE].t, race = T.race.local_pr, f = p.f, notes = [...w.notes], title = p.parties[0], g = p.m.length ? p.m[0].m : null, who = x => W.names[x.r[0][1]]; let i = w.i;
    const metro = us.some(u => U[u].level === "province" && ["11", "26", "27", "28", "29", "30", "31"].includes(u)) && /시장|mayor/i.test(p.raw) && !/구청장|군수/.test(p.raw);
    if (!us.length && !title && !g && !f.where && !f.count && !p.region && !p.top && !p.limit) us = [here(p, us)];
    const districts = us.filter(u => V.district(u)), c = pool(p), inside = c.inside.length ? c.inside : us.filter(u => U[u].level === "province" && !V.district(u));
    if (districts.length === 1 && us.length === 1) return winners(p, districts[0]);
    let ko = title;
    if (title) {                                                  /* the name of the party in this election, or the last election in which it had a candidate */
      const named = j => { const has = n => W.seats[t.k[j]].some(x => x.r.some(r => W.names[r[1]].ko === n)), x = has(title) ? null : findParty(title, j); return has(title) ? { ko: title, notes: [] } : x && has(x.seat.ko) ? { ko: x.seat.ko, notes: x.notes } : null; };
      const js = App.elections(VOTE, "local_pr").filter(named); if (!js.length) return nothing(p);
      if (!js.includes(i)) { if (p.year != null) notes.push(A.nearest(p.year)); i = p.year == null ? last(js) : js.reduce((b, j) => Math.abs(t.x[j] - t.x[i]) < Math.abs(t.x[b] - t.x[i]) ? j : b); }
      const x = named(i); ko = x.ko; notes.push(...x.notes);
    }
    let all = W.seats[t.k[i]].filter(x => districts.length ? x.u.some(d => districts.includes(d)) : !inside.length || inside.includes(x.p)), heads = districts.length ? [] : p.heads || []; if (!all.length) return winners(p, us[0]);
    if (heads.length) { const some = all.filter(x => heads.includes(last(x.ko))); if (some.length) all = some; else heads = []; }      /* 부산 has 구 and 군, but no 시 */
    const mine = all.filter(x => title ? who(x).ko === ko : g ? "pct_" + who(x).g === g : true), L = p.limit, share = x => x.r[0][2] == null ? 100 : x.r[0][2], low = p.top === -1 && !L;
    let list = L ? mine.filter(x => x.r[0][2] != null && ({ ">": share(x) > L.n, ">=": share(x) >= L.n, "<": share(x) < L.n, "<=": share(x) <= L.n })[L.op]) : mine.slice(); list.sort((a, b) => low ? share(a) - share(b) : share(b) - share(a)); if (p.n) list = list.slice(0, p.n);
    const label = title ? V.partyOf(W.names.find(n => n.ko === ko && !n.who)) : g ? App.group(g) : null, one = !districts.length && inside.length === 1, near = one ? null : x => App.name(x.p), what = race.heads(heads), byShare = p.top != null && !L && list.length > 0 && /득표|표차|격차|share|percent|votes/i.test(p.raw);
    const text = x => x.r[0][2] == null ? T.uncontested : App.num(x.r[0][2], 1) + "%", first = byShare ? list[0] : null;
    show({ u: one ? inside[0] : districts[0], m: "first_vote", i });
    return say({ title: T.mapTitle(label ? what + ", " + label : what, when(VOTE, i)), tag: [L ? A.condition(L.op, App.num(L.n, L.n % 1 ? 1 : 0) + "%") : null, inside.length && !districts.length ? A.within(inside.map(u => App.name(u)).join(", ")) : null],
      lead: [metro ? P(A.noGovernor) : null, first ? P([el("b", null, first.r[0][0]), ", " + race.name(first.ko, first.en) + ", " + V.partyOf(who(first)) + ", " + text(first)]) : L || label ? P(A.mayorsWon(label, L ? list.length : mine.length, all.length)) : districts.length ? null : P(most(V.tally(null, i, all), race))].filter(Boolean),
      body: [...(label || districts.length || L || first ? [] : [el("h3", { class: "ballot" }, race.won(all.length, what)), ...V.won(null, i, all), el("h3", { class: "ballot" }, race.winners)]),
        list.length ? el("div", { class: "rows" + (list.length > 12 ? " tall" : "") }, list.map(x => V.line("", race.name(x.ko, x.en), [x.r[0][0], V.partyOf(who(x)), near && near(x)].filter(Boolean).join(", "), x.r[0][2], V.colorOf(who(x)), text(x)))) : null].filter(Boolean),
      notes: [...notes, race.about, inside.length ? race.count : null, A.mapLists].filter(Boolean), m: VOTE, p, elections: i, rows: list.length ? () => list.flatMap(x => V.rowsOf(x.u[0], i, x)) : null });
  }
  /* in how many districts a party group, a party or a candidate came first; `x` is a party of findParty(), `who` a candidate */
  function firsts(p, g, x, who) {
    const w = period(VOTE, p, false), i = w.i, t = M[VOTE].t, c = pool(p), n = c.list.length, body = [], notes = [...w.notes, ...(x ? x.notes : [])], one = x || who;
    const mine = top => who ? top.n.who && top.n.who[0] === who.ko : top.n.ko === x.list.ko, label = who ? T.person(who.who) : x ? V.partyOf(x.seat) : null;
    const by = c.list.map(d => ({ u: d.id, f: App.first("first_vote", d.id, i), top: V.firstTwo(d.id, i)[0] })); let list, lead;
    if (one) { list = by.filter(y => mine(y.top)).map(y => ({ u: y.u, v: y.top.pct })); lead = [A.partyFirst(label, list.length, n, !!V.raceOf(i))]; }
    else {
      const sum = App.BLOCS.map(m => ({ m, k: by.filter(y => y.f && y.f.m === m).length })).sort((a, b) => b.k - a.k); g = g || sum[0].m;
      list = by.filter(y => y.f && y.f.m === g).map(y => ({ u: y.u, v: y.f.v })); lead = [A.groupFirst(App.group(g), list.length, n)];
      body.push(el("div", { class: "rows" }, sum.filter(y => y.k).map(y => V.line("", App.group(y.m), null, 100 * y.k / n, App.lineOf(y.m), String(y.k)))), el("h3", { class: "ballot" }, App.group(g)));
    }
    if (x && V.raceOf(i)) {                                      /* the constituencies or the mayors that the party won */
      const race = V.raceOf(i), local = t.type[i] === "local_pr", seats = W.seats[t.k[i]].filter(y => !c.inside.length || c.inside.includes(y.p)), ran = seats.some(y => y.r.some(r => W.names[r[1]].ko === x.seat.ko)), won = seats.filter(y => W.names[y.r[0][1]].ko === x.seat.ko);
      if (ran) lead.push(" " + (local ? A.mayorsToo(won.length, seats.length) : A.seatsWon(label, won.length, seats.length)));
      if (won.length) body.push(el("h3", { class: "ballot" }, race.short), el("div", { class: "rows" + (won.length > 12 ? " tall" : "") }, won.sort((a, b) => (b.r[0][2] == null ? 101 : b.r[0][2]) - (a.r[0][2] == null ? 101 : a.r[0][2])).map(y => V.line("", race.name(y.ko, y.en), local && c.inside.length !== 1 ? y.r[0][0] + ", " + App.name(y.p) : y.r[0][0], y.r[0][2], V.colorOf(x.seat), y.r[0][2] == null ? T.uncontested : App.num(y.r[0][2], 1) + "%"))));
      if (list.length) body.push(el("h3", { class: "ballot" }, race.list));
    }
    if (list.length) body.push(...bars(ranked(list), { color: () => one ? V.colorOf(who || x.list) : App.lineOf(g) }));
    show({ m: "first_vote", i });
    return say({ title: T.mapTitle(label || T.firstVote, when(VOTE, i)), tag: [inside(c)], lead, body, notes: [...notes, T.votesText[t.type[i]]], m: VOTE, p, elections: i, rows: list.length ? () => list.map(y => App.firstRow("first_vote", y.u, i)) : null });
  }
  const inside = c => c.inside.length ? A.within(c.inside.map(u => App.name(u)).join(", ")) : null;
  const ranked = (list, low) => { list.sort((a, b) => low ? a.v - b.v : b.v - a.v).forEach((x, k) => { x.r = 1 + (k && list[k - 1].v === x.v ? list[k - 1].r - 1 : k); x.text = App.num(x.v, 1) + "%"; }); return list; };
  /* A ranking of districts for one party or candidate. For them, we have a number only where they came first or second. In every other
     district, their share is at most that of the second. We show the ranking when no such district could belong in it, and null otherwise. */
  function shares(p, i, label, mine, color, notes) {
    const c = pool(p), got = c.list.map(d => { const two = V.firstTwo(d.id, i), y = two.find(mine); return { u: d.id, v: y ? y.pct : null, most: two.length > 1 ? two[1].pct : 0 }; }), out = got.filter(x => x.v == null), bound = Math.max(-1, ...out.map(x => x.most)), low = p.top === -1 && !p.limit, L = p.limit;
    let list = ranked(got.filter(x => x.v != null), low); if (!list.length || (low || L && L.op[0] === "<") && out.length || L && L.n < bound) return null;
    if (L) list = list.filter(x => ({ ">": x.v > L.n, ">=": x.v >= L.n, "<": x.v < L.n, "<=": x.v <= L.n })[L.op]); else { list = list.filter(x => x.v >= bound); if (list.length < Math.min(p.n || 5, c.list.length)) return null; }
    show({ m: "first_vote", i }); const n = c.list.length;
    return say({ title: T.mapTitle(label, when(VOTE, i)), tag: [L ? A.condition(L.op, App.num(L.n, L.n % 1 ? 1 : 0) + "%") : null, inside(c)], lead: L ? el("b", null, A.count(list.length, n, c.prov)) : (c.prov ? A.topProvince : A.top)(low ? -1 : 1, n, names(list.filter(x => x.v === list[0].v).map(x => x.u)), list[0].text),
      body: list.length ? bars(p.n ? list.slice(0, p.n) : list, { color: () => color, n: p.n }) : [], notes: [...notes, out.length ? A.missing(out.length) : null, T.votesText[M[VOTE].t.type[i]]], m: VOTE, p, elections: i, rows: list.length ? () => list.map(x => App.firstRow("first_vote", x.u, i)) : null });
  }

  /* A party in election i: {list: the party on the ballot, seat: its name in the constituencies, run, notes}. The two largest parties of today had
     other names before, and in 2020 and 2024 they ran under other names on the party-list ballot. */
  function findParty(title, i) {
    const k = M[VOTE].t.k[i], e = Q.elections.findIndex(x => x.k === k), here = Q.parties.filter(x => x.runs.some(r => r.e === e)), pairs = D.lists[k] || [], run = x => x.runs.find(r => r.e === e), named = n => (W.seats[k] || []).flatMap(x => x.r).map(r => W.names[r[1]]).find(n_ => n_.ko === n);
    const whole = (list, seat, notes) => ({ list, seat, run: run(list), g: list.g, notes: seat.ko === list.ko ? notes : [...notes, A.listName(V.partyOf(list))] });
    let x = here.find(y => y.ko === title); if (x) return whole(x, x, []);
    const pair = pairs.find(y => y[1] === title); if (pair) { x = here.find(y => y.ko === pair[0]); return whole(x, named(title) || x, []); }
    if (!D.today.includes(title)) return null;
    const now = Q.parties.find(y => y.ko === title); x = here.filter(y => y.g === now.g).sort((a, b) => (run(b).pct || 0) - (run(a).pct || 0))[0]; if (!x) return null;
    const other = pairs.find(y => y[0] === x.ko), seat = other && named(other[1]) || x; return whole(x, seat, [A.sameGroup(V.partyOf(now), V.partyOf(seat))]);
  }
  function nationwide(p, x, i, u) {
    const t = M[VOTE].t, runs = x.list.runs.filter(r => Q.elections[r.e].type === t.type[i] && r.pct != null), most = Math.max(...runs.map(r => r.pct)), who = x.run.who;
    show({ u, m: GROUP[x.g], i });
    return say({ title: T.mapTitle(A.place(V.partyOf(x.seat), place(u)), when(VOTE, i)), lead: el("p", { class: "big" }, el("b", null, x.run.pct == null ? T.parties.withdrew : App.num(x.run.pct, 1) + "%"), el("span", null, A.partyShare(T.nationIn)), who ? el("span", null, T.person(who)) : null),
      body: runs.length > 1 ? [el("div", { class: "rows" }, runs.slice().reverse().map(r => V.line("", short(VOTE, t.k.indexOf(Q.elections[r.e].k)), r.who ? T.person(r.who) : null, 100 * r.pct / most, V.colorOf(x.list), App.num(r.pct, 1) + "%")))] : [], m: VOTE, p, elections: i });
  }
  function party(p, title, us) {
    let i = period(VOTE, p, false).i; const t = M[VOTE].t, notes = [...period(VOTE, p, false).notes], open = p.year == null && p.to == null && !p.type;
    let x = findParty(title, i);
    if (!x) {                                                    /* a party that did not run then: its last election, or the nearest one of the same kind */
      const js = all(VOTE).filter(j => findParty(title, j)), kind = js.filter(j => t.type[j] === t.type[i]), from = open || !kind.length ? js : kind; if (!js.length) return nothing(p);
      i = open ? last(js) : from.reduce((b, k) => Math.abs(t.x[k] - t.x[i]) < Math.abs(t.x[b] - t.x[i]) ? k : b); x = findParty(title, i); if (p.year != null) notes.push(A.nearest(p.year));
    }
    const q = { ...p, year: yearOf(VOTE, i), to: null, from: null, type: t.type[i] }, g = GROUP[x.g], label = V.partyOf(x.seat), districts = us.filter(u => U[u].level === "sigungu").length, mine = y => y.n.ko === x.list.ko; notes.push(...x.notes);
    if ((p.f.count && !p.limit || p.f.winner && !p.sets.includes("votes") && (p.f.where || !us.length)) && !districts) return firsts(q, null, { ...x, notes });
    if ((p.f.where || p.top || p.limit || p.f.count || p.region || p.f.winner && !us.length) && !districts) {
      const now = shares(q, i, label, mine, V.colorOf(x.list), notes); if (now) return now;
      const rest = Q.parties.filter(y => y.g === x.g && y !== x.list).flatMap(y => y.runs).filter(r => Q.elections[r.e].k === t.k[i]).reduce((a, r) => a + (r.pct || 0), 0);
      if (rest > .1 * x.run.pct) return { ...nationwide(p, x, i, "00"), notes: [A.noRanking(label), ...notes, T.votesText[t.type[i]]] };      /* the group stands for the party only when the party has almost all of its votes */
      const d = { m: g, also: [], lean: 0 }, other = p.limit ? counting(q, d) : ranking(q, d); return { ...other, d: null, notes: [A.partyRanks, ...notes, ...other.notes] };
    }
    const u = us[0] || "00", at = when(VOTE, i);
    if (u === "00") return { ...nationwide(p, x, i, u), notes: [...notes, T.votesText[t.type[i]]] };
    const two = V.firstTwo(u, i), k = two.findIndex(mine), v = k < 0 ? App.value(g, u, i) : two[k].pct;
    show({ u, m: k < 0 ? g : "first_vote", i });
    return say({ title: T.mapTitle(A.place(k < 0 ? M[g].label : label, place(u)), at), lead: [k < 0 ? P(A.partyLacks) : null, el("p", { class: "big" }, el("b", null, App.num(v, 1) + "%"), k < 0 ? null : el("span", null, A.partyRank(k + 1)))], body: k < 0 ? chart(g, [u], i) : V.results(u, i), notes: [...notes, T.votesText[t.type[i]]], m: VOTE, p, elections: i });
  }

  /* a candidate */
  function person(p, who, us) {
    const t = M[VOTE].t, races = Q.parties.flatMap(x => x.runs.filter(r => r.who && r.who[0] === who).map(r => ({ x, r, i: t.k.indexOf(Q.elections[r.e].k) }))).sort((a, b) => b.i - a.i), seats = (candidates().get(who) || []).slice().reverse(), u = us[0] || "00", body = [], notes = [], mine = y => y.n.who && y.n.who[0] === who;
    const pick = races.find(r => yearOf(VOTE, r.i) === (p.year || p.to)) || races[0], full = pick ? T.person(pick.r.who) : who, districts = us.some(x => U[x].level === "sigungu"); let lead = null;
    if (pick && !districts) {
      const q = { ...p, type: "pres", year: yearOf(VOTE, pick.i), from: null, to: null };
      if (p.f.count && !p.limit || p.f.winner && p.f.where) return firsts(q, null, null, { ko: who, who: pick.r.who, g: pick.x.g });
      if (p.top || p.limit || p.f.where) { const now = shares(q, pick.i, full, mine, V.colorOf(pick.x), []); if (now) return now; notes.push(A.noRanking(full)); }
    }
    if (races.length) {
      const share = r => { if (u === "00") return r.r.pct; const l = V.firstTwo(u, r.i).find(mine); return l ? l.pct : null; };
      body.push(el("h3", { class: "ballot" }, T.types.pres + (u === "00" ? "" : ", " + name(u))), el("div", { class: "rows" }, races.map(r => { const v = share(r); return V.line("", short(VOTE, r.i), V.partyOf(r.x), v, V.colorOf(r.x), v == null ? (r.r.pct == null ? T.parties.withdrew : "\u2013") : App.num(v, 1) + "%"); })));
      const v = share(pick), k = u === "00" ? -1 : V.firstTwo(u, pick.i).findIndex(mine);
      if (v != null) lead = el("p", { class: "big" }, el("b", null, App.num(v, 1) + "%"), el("span", null, T.at(App.when(VOTE, pick.i))), k < 0 ? null : el("span", null, A.partyRank(k + 1)));
      if (u !== "00" && races.some(r => r.r.pct != null && share(r) == null)) notes.push(A.onlyTwo); show({ u, m: "first_vote", i: pick.i });
    }
    if (seats.length) {
      Object.entries(T.race).forEach(([type, race]) => { const mine = seats.filter(y => y.e.startsWith(type)); if (mine.length) body.push(el("h3", { class: "ballot" }, race.head(mine.length)), el("div", { class: "rows" }, mine.map(({ e, x, k }) => V.line("", T.year(e.slice(-4)) + " " + race.name(x.ko, x.en), V.partyOf(W.names[x.r[k][1]]) + ", " + (k ? A.lost : A.won), x.r[k][2], V.colorOf(W.names[x.r[k][1]]), x.r[k][2] == null ? T.uncontested : App.num(x.r[k][2], 1) + "%")))); });
      if (!races.length) show({ u: seats[0].x.u[0], m: "first_vote", i: t.k.indexOf(seats[0].e) });
    }
    return say({ title: u === "00" || !races.length ? full : A.place(full, place(u)), lead, body, notes: [...notes, races.length ? T.winText.pres : null, seats.length ? A.personText : null], m: VOTE, p });
  }

  /* what a measure means */
  function meaning(p, d) {
    const q = M[d.m], u = "00", i = App.lastIndex(d.m, "00"), mid = i < 0 && App.series(d.m, "median") ? App.lastIndex(d.m, "median") : -1; show({ m: d.m, i: undefined });
    return say({ title: A.measure(q.label), lead: q.desc, body: i >= 0 ? [el("p", { class: "nation" }, App.name(u) + ", " + q.t.l[i] + ": " + App.fmt(d.m, App.value(d.m, u, i)))] : mid >= 0 ? [el("p", { class: "nation" }, T.median + ", " + q.t.l[mid] + ": " + App.fmt(d.m, App.value(d.m, "median", mid)))] : [], notes: [q.note, T.counted(q.where)], m: d.m, p, d });
  }

  /* no answer: what the site has instead */
  const themes = () => App.themes.map(t => go(t, () => { App.setTab("all", t); $("p-browse").scrollIntoView({ block: "start", behavior: "smooth" }); }));
  const nothing = p => say({ title: null, lead: p.absent.length ? A.absent(p.absent.join(", ")) : A.none, body: [chips(null, themes())], p, bare: true });
  const linked = p => say({ title: null, lead: A.relation, body: [chips(null, p.m.map(d => go(M[d.m].label, () => pick("alone", d.m))))], p, bare: true });
  const which = (p, k) => say({ title: null, lead: A.which, body: [chips(null, p.places[k].map(u => go(App.long(u), () => pick("which", u))))], p, bare: true });

  /* ==================== 6. which kind of answer ==================== */
  function decide(p) {
    const f = p.f, vague = p.places.findIndex(x => x.length > 1); if (vague >= 0) return which(p, vague);
    let us = p.places.map(x => x[0]); const m = p.m, d = m[0], districts = us.filter(u => U[u].level === "sigungu"), asksPlaces = p.top != null || f.where || f.count || p.limit || f.provinces;
    if (p.nation && (us.length || !asksPlaces)) us = us.concat("00");
    const known = m.length || p.sets.length || p.parties.length || p.persons.length || p.type || f.winner && !p.absent.length;
    if (p.absent.length && !known) return nothing(p);
    if (p.persons.length) return person(p, p.persons[0], us);
    const group = d && App.BLOCS.includes(d.m); if (f.mayor && p.type === "local_pr" && (!d || group)) return mayors(p, us);
    if (p.parties.length) return party(p, p.parties[0], us);
    if (f.meaning && d && !us.length && !asksPlaces) return meaning(p, d);
    if (m.length > 1 && (f.relation || p.linked && !us.length)) return linked(p);
    if (m.length === 1 && p.sets.includes("votes") && !App.isVote(d.m) && !us.length) return linked({ ...p, m: [d, { m: "first_vote", also: [], lean: 0 }] });      /* "투표 성향" of shipbuilding cities */
    /* elections: who won */
    if ((f.winner || p.type || p.sets.includes("votes")) && (!m.length || group && (f.winner || f.count && !p.limit) && !districts.length)) {
      if (group || f.winner && !us.length && (f.where || f.count) || f.count) return firsts(p, group ? d.m : null);
      const u = here(p, us); return p.sets.includes("votes") && !f.winner ? groups(p, "votes", u) : winners(p, u);
    }
    if (!m.length && p.sets.length) return groups(p, p.sets[0], here(p, us));
    if (!m.length) { if (p.limit && /명/.test(p.limit.unit)) return counting(p, { m: "pop", also: [], lean: 0 }); if (!us.length) return nothing(p); if (us.length > 1) return side(p, us); return f.special && us[0] !== "00" ? standout(p, us[0]) : several(p, MAIN, us[0]); }
    /* one or more measures */
    if (d.m === "extinction" && d.lean < 0 && (f.count || f.where) && !p.limit && !p.top && p.change == null) p.limit = { op: "<", n: .5 };      /* the description of the measure names this limit */
    if (p.region && !asksPlaces && App.series(d.m, p.region[0])) f.provinces = true;
    if (f.when && !f.where && us.length < 2 && m.length === 1) return peak(p, d, here(p, us));
    if (districts.length < 2 && !(districts.length === 1) && (asksPlaces || p.region) && !(us.length > 1 && (f.compare || us.includes("00")))) {
      if (m.length > 1) return linked(p);
      return p.limit || f.count ? counting(p, d) : ranking(p, d);
    }
    if (us.length > 1) return m.length > 1 ? side(p, us) : comparing(p, d, us.slice(0, 6));
    const u = here(p, us);
    if (m.length > 1) return several(p, m.map(x => x.m), u, place(u));
    return value(p, d, u);
  }
  /* without a place in the question, we take the one that the visitor has chosen */
  let leaned = false;                                           /* the answer depends on the place that the visitor has chosen */
  const here = (p, us) => { if (us.length) return us[0]; if (S.u !== "00") { p.assumed = S.u; leaned = true; } return S.u; };

  /* ==================== 7. the box and the answer on the page ==================== */
  function say(o) { return o; }
  let before = null, shown = null;                              /* the last question, and its answer */
  function answer(p) {
    draws = []; const now = decide(p); before = p; shown = now;
    const other = now.d ? now.d.also.filter(m => m !== now.d.m).map(m => go(M[m].label, () => pick("instead", m))) : [];
    if (p.assumed && !now.bare) other.push(go(App.name("00"), () => pick("country")));
    const t = M[VOTE].t, votes = now.elections == null ? [] : [chips(null, Object.keys(App.TYPES).map(k => go(App.TYPES[k], () => pick("type", k), k === t.type[now.elections]))),
      chips(null, App.elections(VOTE, t.type[now.elections]).map(j => go(short(VOTE, j), () => pick("year", t.type[j], yearOf(VOTE, j)), j === now.elections)))];
    const notes = uniq([p.assumed && !now.bare ? A.assumed(name(p.assumed)) : null, p.f.why && !now.bare ? A.why : null, p.absent.length && !now.bare ? A.absent(p.absent.join(", ")) : null, ...(now.notes || [])].filter(Boolean));
    const unused = p.unused.length ? el("p", { class: "unused" }, A.unused(p.unused.join(", "))) : null, m = now.m;
    p.assumed = null;
    $("ask-answer").replaceChildren(...[now.title ? el("h3", null, el("small", null, A.showing), now.title, (now.tag || []).filter(Boolean).map(x => el("span", { class: "tag" }, x))) : null, unused, ...votes,
      now.lead == null ? null : el("div", { class: "lead" }, now.lead), ...(now.body || []), now.more ? chips(null, now.more.filter(Boolean)) : null, now.list ? el("button", { type: "button", class: "link fold", onclick: () => $("view-list").click() }, A.asList) : null, chips(A.instead, other),
      notes.length || m ? el("div", { class: "txt" }, notes.map(P), m ? el("p", { class: "get" }, T.source(App.source(m)), now.rows ? App.download(() => App.save("answer", now.rows())) : null) : null) : null].flat().filter(Boolean));
    tools(true); draws.forEach(f => f());
    return now;
  }
  /* "그럼 2010년은?", "What about 울산 동구?": the rest comes from the question before */
  function join(p) {
    if (!p.follow || !before) return p; const q = { ...before, raw: p.raw, unused: p.unused, absent: p.absent };
    const what = p.m.length || p.sets.length || p.parties.length || p.persons.length || p.f.mayor; if (what) Object.assign(q, { m: p.m, sets: p.sets, parties: p.parties, persons: p.persons });
    if (p.places.length) { q.places = p.places; if (p.places.some(x => U[x[0]].level === "sigungu")) { q.top = null; q.limit = null; q.f = { ...q.f, where: false, count: false }; } }
    if (p.year != null || p.from != null || p.span != null) Object.assign(q, { year: p.year, from: p.from, to: p.to, span: p.span }); if (p.type) { q.type = p.type; if (p.year == null) q.year = p.nth ? D.nth[p.type][p.nth] : null; }
    if (p.top != null) q.top = p.top; if (p.change != null) q.change = p.change; if (p.limit) q.limit = p.limit; q.f = { ...q.f, ...p.f }; return q;
  }

  /* ==================== 8. the link to an answer ==================== */
  /* A click in an answer changes the question in one of these ways. */
  const one = m => [{ m, also: [], lean: 0 }], election = (type, year) => ({ type, year, from: null, to: null, nth: null });
  const PICKS = {
    instead: (q, m) => ({ m: [{ m, also: uniq([shown.d.m].concat(shown.d.also)).filter(x => x !== m), lean: 0 }] }),      /* another measure on the same topic */
    row: (q, m) => ({ m: one(m) }), one: (q, m, u) => ({ m: one(m), sets: [], places: [[u]], f: {} }),                    /* a measure in a table or in a list */
    alone: (q, m) => m === "first_vote" ? { m: [], sets: ["votes"], f: {}, top: null, limit: null } : { m: q.m.filter(d => d.m === m), sets: [], f: { ...q.f, relation: false } },      /* one of two linked measures */
    special: (q, u) => ({ m: [], sets: [], places: [[u]], f: { special: true } }), country: () => ({ places: [["00"]], assumed: null }),
    which: (q, u) => { const k = q.places.findIndex(x => x.length > 1); return { places: q.places.map((x, j) => j === k ? [u] : x) }; },      /* one of several places with the same name */
    type: (q, k) => election(k, null), year: (q, k, y) => election(k, +y)
  };
  /* The address holds the questions and clicks that led to the answer, and whoever opens it gets the same answer because we repeat them:
     ask=... is a question; pick=year.pres.2022 is a click; in=48310 before one of them is the place that was chosen on the map, when the
     answer depends on it; now=2026 is the year of a question with "last year". A new question starts over, unless it follows up on the last one. */
  let steps = [], asking = false;
  const code = s => encodeURIComponent(s).replace(/[!'()*~]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const write = () => steps.map(s => (s.in ? "in=" + s.in + "&" : "") + (s.now ? "now=" + s.now + "&" : "") + (s.pick ? "pick=" + s.pick.join(".") : "ask=" + code(s.ask))).join("&");
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), known = a => has(M, a) || has(U, a) || has(App.TYPES, a) || /^\d{4}$/.test(a);
  function parse(text) {
    const out = []; let next = {};
    for (const [k, v] of new URLSearchParams(text)) {
      if (k === "in" && has(U, v)) next.in = v; else if (k === "now" && /^20\d\d$/.test(v)) next.now = +v;
      else if (k === "ask" && v.trim()) { out.push({ ...next, ask: v.trim().slice(0, 200) }); next = {}; }
      else if (k === "pick" && out.length) { const a = v.split("."); if (has(PICKS, a[0]) && a.slice(1).every(known)) out.push({ ...next, pick: a }); next = {}; }
    }
    return out;
  }
  /* one question or one click */
  function play(s) {
    const at = S.u, kind = s.pick && s.pick[0], old = steps.length ? last(steps).pick : null; let p, year = null; leaned = false;
    if (kind) p = { ...before, unused: [], ...PICKS[kind](before, ...s.pick.slice(1)) };
    else { const q = read(s.ask, s.now); year = q.now; p = join(q); if (p === q) steps = []; }
    if (old && (kind === "instead" && old[0] === kind || /type|year/.test(kind) && /type|year/.test(old[0]))) steps.pop();      /* the last click replaces the one before */
    const now = answer(p); steps.push({ ask: s.ask, pick: s.pick, in: leaned && at !== "00" ? at : null, now: year }); return { p, now };
  }
  const act = f => { let out; asking = true; try { App.step(() => { out = f(); S.ask = write(); }); } finally { asking = false; } return out; };
  const pick = (...a) => act(() => play({ pick: a.map(String) }));
  const ask = text => { if (!text.trim()) return null; const out = act(() => play({ ask: text.trim() })); $("panel").scrollTop = 0; return out; };
  /* the answer that belongs to the address, after a visitor opens a link or goes back in the browser */
  function follow() {
    const want = (/[#&]((?:ask|in|now)=.*)$/.exec(location.hash) || [])[1] || ""; if (asking || want === (S.ask || "")) return;
    const list = parse(want); if (!list.length) return empty();
    asking = true; input.value = last(list.filter(s => s.ask)).ask;
    try { App.replay(() => { list.forEach(s => { App.setPlace(s.in || "00"); play(s); }); S.ask = write(); }); $("panel").scrollTop = 0; }
    catch (e) { App.replay(() => empty(true)); }                                  /* a link that somebody changed by hand, or one from an older version of the site */
    asking = false;
  }

  const input = el("input", { id: "ask-q", type: "text", placeholder: A.placeholder, autocomplete: "off", spellcheck: "false", maxlength: 200, enterkeyhint: "go" });
  const reset = () => { before = shown = null; steps = []; draws = []; S.ask = ""; $("ask-answer").replaceChildren(); };
  const empty = keep => { if (!keep) input.value = ""; reset(); if (App.ai) App.ai.clear(); tools(false); if (wide()) App.wide(null); };
  const large = el("button", { type: "button", id: "ask-wide", class: "link", onclick: () => { App.wide(wide() ? null : "ask"); $("panel").scrollTop = 0; } }, A.enlarge);
  const copy = el("button", { type: "button", id: "ask-copy", class: "link", onclick: async () => {
    const url = App.link(); let ok = true; try { await navigator.clipboard.writeText(url); } catch (e) { ok = false; }
    if (!ok) { by.hidden = false; by.value = url; by.focus(); by.select(); return; }                                  /* a browser that does not let us copy: the visitor copies the link */
    copy.textContent = A.copied; setTimeout(() => { copy.textContent = A.copy; }, 2000); } }, A.copy);
  const by = el("input", { type: "text", id: "ask-link", readonly: true, hidden: true, "aria-label": A.linkLabel });
  const tools = on => { $("ask-answer").hidden = $("ask-tools").hidden = $("ask-clear").hidden = !on; $("ask-more").hidden = on; by.hidden = true; copy.textContent = A.copy; copy.hidden = false; };
  box.append(el("form", { onsubmit: e => { e.preventDefault(); if (App.ai && App.ai.on()) App.ai.ask(input.value); else ask(input.value); } }, el("label", { for: "ask-q" }, A.title), el("div", { class: "line" }, input, el("button", { type: "submit", class: "pill" }, A.go))),
    el("div", { id: "ask-more" }, chips(A.more, A.examples.map(x => go(x, () => { input.value = x; ask(x); }))), el("p", { class: "txt" }, A.hint)),
    el("div", { id: "ask-tools", hidden: true }, copy, large, by),
    el("div", { id: "ask-answer", "aria-live": "polite", hidden: true }), el("button", { type: "button", id: "ask-clear", class: "link fold", hidden: true, onclick: () => { act(() => empty()); input.focus(); } }, A.clear));

  /* The large view of an answer ends when the visitor chooses something for the map. The key Esc ends every large view. */
  App.on(what => { if (what === "wide") large.textContent = wide() ? A.narrow : A.enlarge; else if (what === "all") follow(); else if (!asking && wide()) App.wide(null); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && S.large && !$("about").open && !["q", "q2"].includes(document.activeElement.id)) App.wide(null); });

  /* on a phone, the panel is below the map, so the box goes above the map */
  const phone = matchMedia("(max-width: 959px)"), move = () => { if (phone.matches) { App.wide(null); document.querySelector(".app").prepend(box); } else $("panel").prepend(box); };
  move(); phone.addEventListener("change", move);
  let w = 0; new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; if (shown) draws.forEach(f => f()); } }).observe(box);
  App.ask = { read, ask };                                      /* for tests */
  /* for the AI mode (ai.js): it writes its own title and hint into the box, and puts its answers in the place of ours. Such an answer has no link, because the AI writes a new one each time. */
  const title = box.querySelector("label"), hint = box.querySelector("#ask-more .txt"), more = box.querySelector("#ask-more .chips");
  App.askBox = { node: box, input, clear: () => act(() => empty()),
    show: nodes => { act(reset); $("ask-answer").replaceChildren(...nodes); tools(true); copy.hidden = true; $("panel").scrollTop = 0; },
    mode: o => { title.textContent = o ? o.title : A.title; hint.textContent = o ? o.hint : A.hint; input.placeholder = o ? o.placeholder : A.placeholder; input.maxLength = o ? 500 : 200; more.hidden = !!o; } };
  follow();
})();

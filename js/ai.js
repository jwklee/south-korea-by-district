/* The AI mode of the question box. A visitor logs in with an access key; then the box sends each question to our server (ai/server/ in the
   private folder), which asks the AI. The AI says which analyses it needs, this page calculates them with the numbers of the site (js/ai/tools.js),
   and the AI explains the results. Where no server is set, the button for the login is hidden. */
(function () {
  "use strict";
  const { el, $ } = App, T = window.TEXT, X = T.ai, box = App.askBox;
  /* this computer: our server here. The public website: our server at Cloudflare (ai/online/ in the private folder). A page opened from a file has no AI mode. */
  const SERVER = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "/api" : location.hostname === "jwklee.github.io" ? "https://south-korea-by-district.jwklee.workers.dev/api" : "";
  const button = $("ai-open"), NAME = "district-ai-key";
  if (!SERVER) { button.hidden = true; return; }
  const keep = { get: () => { try { return localStorage.getItem(NAME); } catch (e) { return null; } }, set: k => { try { k ? localStorage.setItem(NAME, k) : localStorage.removeItem(NAME); } catch (e) { /* the browser forbids it: the login lasts until the page closes */ } } };
  let key = null, who = null, state = null, busy = null, shown = [];

  async function post(path, body, signal) {
    let r; try { r = await fetch(SERVER + path, { method: "POST", headers: { authorization: "Bearer " + (body && body.key || key), "content-type": "application/json" }, body: JSON.stringify(Object.assign({}, body, { key: undefined })), signal }); }
    catch (e) { throw Object.assign(new Error("server"), { code: e.name === "AbortError" ? "stopped" : "server" }); }
    const o = await r.json().catch(() => null); if (!o || !o.ok) throw Object.assign(new Error("answer"), { code: o && X.errors[o.code] ? o.code : "server" }); return o;
  }

  /* ---------- the files of the AI mode load at the first login, so that other visitors do not wait for them ---------- */
  const base = document.currentScript.src.replace(/ai\.js.*$/, ""); let ready = null;
  const load = () => ready || (ready = (async () => {
    document.head.append(el("link", { rel: "stylesheet", href: base + "../css/ai.css" }));
    for (const f of ["scale", "calc", "words_" + T.lang, "tools", "rcode", "show"]) await new Promise((ok, no) => { const s = el("script", { src: base + "ai/" + f + ".js" }); s.onload = ok; s.onerror = () => no(Object.assign(new Error(f), { code: "server" })); document.head.append(s); });
  })().catch(e => { ready = null; throw e; }));

  /* ---------- login ---------- */
  const message = el("p", { class: "ai-message", role: "alert" }), input = el("input", { id: "ai-key", type: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "KD-XXXX-XXXX-XXXX", maxlength: 40 });
  const enter = el("button", { type: "submit", class: "pill dark" }, X.login), left = el("p");
  const form = el("form", { class: "ai-login", onsubmit: async e => {
    e.preventDefault(); message.textContent = ""; enter.disabled = true;
    try { await login(input.value); input.value = ""; dialog.close(); box.input.focus(); } catch (x) { message.textContent = X.errors[x.code] || X.errors.server; input.focus(); } enter.disabled = false;
  } }, el("label", { for: "ai-key" }, X.key), el("div", { class: "line" }, input, enter), message);
  const inside = el("div", { hidden: true }, left, el("button", { type: "button", class: "pill", onclick: () => { logout(); dialog.close(); } }, X.logout));
  const dialog = el("dialog", { id: "ai-dialog", "aria-labelledby": "ai-h" }, el("button", { type: "button", class: "pill ai-close", onclick: () => dialog.close() }, X.close), el("h2", { id: "ai-h" }, X.title), el("p", null, X.about), el("p", null, X.privacy), form, inside);
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  const paint = () => {
    button.textContent = key ? X.on : X.open; button.classList.toggle("on", !!key); form.hidden = !!key; inside.hidden = !key; if (who) left.textContent = X.left(who.left, who.limit, who.until);
    box.mode(key ? { title: X.ask, hint: X.hint, placeholder: X.placeholder } : null);
  };
  async function login(k) { who = await post("/login", { key: k.trim() }); await load(); key = k.trim(); keep.set(key); paint(); }
  function logout() { stop(); key = who = null; keep.set(null); box.clear(); paint(); }
  button.addEventListener("click", () => { message.textContent = ""; paint(); dialog.showModal(); });

  /* ---------- a question ---------- */
  const stop = () => { if (busy) busy.abort(); busy = null; };
  const run = spec => { try { return window.AI.run(spec); } catch (e) { return { ok: false, code: "form", say: "The description has a wrong form." }; } };
  async function ask(text) {
    text = text.trim(); if (!text || busy) return;
    const me = busy = new AbortController(), steps = el("ul", { class: "ai-steps" }), wait = el("div", { class: "ai-wait" }, el("p", null, X.thinking), steps), slow = setTimeout(() => me.abort(), 180000), done = [];
    shown = []; box.show([el("h3", null, text), wait]);
    const put = nodes => { if (busy === me) box.show([el("h3", null, text), ...nodes]); };
    try {
      let r = await post("/ask", { lang: T.lang, question: text, state }, me.signal);
      while (r.calls) {
        /* the AI asks for analyses; a wrong description gives a sentence that says what is wrong, and the AI can try again */
        const results = r.calls.map(c => { const a = run(c.spec); if (a.ok) { done.push(a); steps.append(el("li", null, a.title)); } return { id: c.id, result: window.AI.short(a) }; });
        r = await post("/ask", { lang: T.lang, ticket: r.ticket, state: r.state, results }, me.signal);
      }
      if (busy !== me) return;
      state = r.state || null; if (who) who.left = r.left;
      const cards = done.filter((a, i) => done.findIndex(b => JSON.stringify(b.spec) === JSON.stringify(a.spec)) === i).map(a => window.Show.card(a)); shown = cards;
      put([el("div", { class: "ai-text" }, String(r.text || "").split(/\n\s*\n/).filter(s => s.trim()).map(s => el("p", null, s.trim()))), el("p", { class: "ai-note" }, (cards.length ? X.note : X.noteText)(r.model)), ...cards.map(c => c.node)]);
      cards.forEach(c => c.paint());
    } catch (e) {
      if (busy !== me) return;
      if (e.code === "key" || e.code === "ended") { logout(); message.textContent = X.errors[e.code]; dialog.showModal(); return; }
      put([el("p", { class: "unused" }, X.errors[e.code] || X.errors.server)]); if (!e.code) console.error(e);
    } finally { clearTimeout(slow); if (busy === me) busy = null; }
  }

  let w = 0; new ResizeObserver(() => { if (box.node.clientWidth !== w) { w = box.node.clientWidth; shown.forEach(c => c.paint()); } }).observe(box.node);
  App.ai = { on: () => !!key, ask, clear: () => { stop(); state = null; shown = []; } };
  paint();
  const old = keep.get(); if (old) login(old).catch(e => { if (e.code !== "server") keep.set(null); });
})();

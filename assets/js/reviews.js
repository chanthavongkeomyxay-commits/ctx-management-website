/* Customer reviews: stars, "what I like" tags and a comment.
 * Stored in Firebase Firestore through its REST API (rules: firebase/firestore.rules).
 *   inbox -> new reviews, readable only by the owner;  reviews -> approved, public;  stats -> totals per app.
 * Turned on by site.reviews = { projectId, apiKey } in site-config.js. Without it nothing is shown to visitors.
 */
window.CTXReviews = (() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TAGS = { easy: "👌", design: "🎨", speed: "⚡", features: "🧰", reliable: "🛡️", languages: "🌏" };
const PAGE = 20, CACHE = "ctx-reviews-cache", CACHE_MS = 5 * 60e3, AUTH = "ctx-reviews-auth", MINE = "ctx-my-reviews";
let ui, items = [], stats = {}, more = false, status = "idle", app = "all", loadedFor = "";
let auth = null, inbox = null, ownerView = "inbox";
try { auth = JSON.parse(sessionStorage.getItem(AUTH)); } catch (e) {}

const conf = () => { const c = ui.cfg().site.reviews; return c && c.projectId && c.apiKey ? c : null; };
const products = () => ui.cfg().products;
const product = id => products().find(p => p.id === id);
const readJson = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch (e) { return null; } };

/* ---------------- Firestore REST ---------------- */
const root = () => `projects/${conf().projectId}/databases/(default)/documents`;
async function api(url, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(`${url}?key=${encodeURIComponent(conf().apiKey)}`, { method: "POST", headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error?.message || `HTTP ${r.status}`), { status: r.status });
  return j;
}
const fs = (method, body, token) => api(`https://firestore.googleapis.com/v1/${root()}:${method}`, body, token);
const enc = v => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : typeof v === "number" ? { integerValue: String(v) } : { stringValue: v };
const encDoc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = v => "integerValue" in v ? +v.integerValue : "arrayValue" in v ? (v.arrayValue.values || []).map(dec) : v.stringValue ?? v.timestampValue ?? "";
const decDoc = d => ({ id: d.name.split("/").pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, dec(v)])) });
async function query(collection, { limit, after, token, ordered = true }) {
  const q = { from: [{ collectionId: collection }], limit };
  if (ordered) q.orderBy = [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }];
  if (after) q.startAt = { values: [{ timestampValue: after }], before: false };
  return (await fs("runQuery", { structuredQuery: q }, token)).filter(x => x.document).map(x => decDoc(x.document));
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => "abcdefghijklmnopqrstuvwxyz234567"[b % 32]).join("");

/* ---------------- owner sign-in (Firebase Authentication) ---------------- */
function setAuth(a) { auth = a; a ? sessionStorage.setItem(AUTH, JSON.stringify(a)) : sessionStorage.removeItem(AUTH); }
async function signIn(email, password) {
  const j = await api("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword", { email, password, returnSecureToken: true });
  setAuth({ token: j.idToken, refresh: j.refreshToken, exp: Date.now() + j.expiresIn * 1000 });
}
async function ownerToken() {
  if (auth && auth.exp - Date.now() < 60e3) {
    const j = await api("https://securetoken.googleapis.com/v1/token", { grant_type: "refresh_token", refresh_token: auth.refresh });
    setAuth({ token: j.id_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000 });
  }
  return auth?.token;
}

/* ---------------- public data ---------------- */
async function load() {
  loadedFor = conf().projectId;
  const hit = readJson(sessionStorage, CACHE);
  if (hit && hit.project === loadedFor && Date.now() - hit.at < CACHE_MS) { ({ items, stats, more } = hit); status = "ready"; return ui.refresh(); }
  status = "loading";
  try {
    const [list, totals] = await Promise.all([query("reviews", { limit: PAGE }), query("stats", { limit: 100, ordered: false })]);
    items = list; more = list.length === PAGE; stats = Object.fromEntries(totals.map(s => [s.id, s]));
    sessionStorage.setItem(CACHE, JSON.stringify({ project: loadedFor, at: Date.now(), items, stats, more }));
    status = "ready";
  } catch (e) { status = "error"; }
  ui.refresh();
}
async function loadMore() {
  try {
    const list = await query("reviews", { limit: PAGE, after: items[items.length - 1].createdAt });
    items = items.concat(list); more = list.length === PAGE; render();
  } catch (e) { ui.toast(ui.t("rvLoadFail")); }
}
function totals(id) {
  const out = { n: 0, sum: 0, s: [0, 0, 0, 0, 0, 0], likes: {} };
  for (const st of id === "all" ? products().map(p => stats[p.id]) : [stats[id]]) {
    if (!st) continue;
    for (let i = 1; i <= 5; i++) { const c = st["s" + i] || 0; out.s[i] += c; out.n += c; out.sum += c * i; }
    for (const k in TAGS) out.likes[k] = (out.likes[k] || 0) + (st["l_" + k] || 0);
  }
  out.avg = out.n ? out.sum / out.n : 0;
  return out;
}

/* ---------------- rendering ---------------- */
const starBar = v => `<span class="stars" role="img" aria-label="${v.toFixed(1)} / 5" style="--v:${v / 5 * 100}%"></span>`;
const badge = id => { const x = conf() ? totals(id) : { n: 0 }; return x.n ? `<div class="rating">${starBar(x.avg)}<b>${x.avg.toFixed(1)}</b><span>(${x.n})</span></div>` : ""; };
const writeBtn = id => conf() ? `<button type="button" class="sbtn" data-review="${ui.esc(id)}">★ ${ui.t("rvWrite")}</button>` : "";
const likeChips = r => (r.likes || []).filter(k => TAGS[k]).map(k => `<span>${TAGS[k]} ${ui.t("rvL_" + k)}</span>`).join("");
const LOCALE = { zh: "zh-CN", en: "en-GB", th: "th-TH", lo: "lo-LA" };
const day = ts => { const d = new Date(ts); return isNaN(d) ? "" : d.toLocaleDateString(LOCALE[ui.lang()], { year: "numeric", month: "short", day: "numeric" }); };
function card(r, actions = "") {
  const p = product(r.app), { esc } = ui;
  return `<article class="rv" style="${p ? ui.colorVars(p) : ""}">
    <div class="rv-top">${starBar(+r.stars || 0)}<time>${esc(day(r.createdAt))}</time></div>
    ${r.text ? `<p>${esc(r.text)}</p>` : ""}
    ${(r.likes || []).length ? `<div class="fchips">${likeChips(r)}</div>` : ""}
    <div class="rv-by"><b>${esc(r.name || ui.t("rvAnon"))}</b><span>${esc(p ? ui.L(p.name) : r.app)}</span></div>${actions}
  </article>`;
}
function render() {
  const on = !!conf();
  $$("[data-reviews]").forEach(el => el.hidden = !on);
  renderOwner();
  if (!on) return;
  if (loadedFor !== conf().projectId) load();
  const { t, esc, L } = ui;
  if (app !== "all" && !product(app)) app = "all";
  $("#rvFilters").innerHTML = [["all", t("all")], ...products().map(p => [p.id, L(p.name)])]
    .map(([id, name]) => `<button class="chip ${id === app ? "active" : ""}" data-rv-app="${esc(id)}">${esc(name)}</button>`).join("");
  const x = totals(app);
  const liked = Object.entries(x.likes).filter(e => e[1]).sort((a, b) => b[1] - a[1]);
  $("#rvSummary").innerHTML = `
    <div class="rv-score"><b>${x.n ? x.avg.toFixed(1) : "–"}</b><div>${starBar(x.avg)}<small>${x.n} ${t("rvCount")}</small></div></div>
    <div class="rv-bars">${[5, 4, 3, 2, 1].map(i => `<div><span>${i}★</span><i><u style="width:${x.n ? x.s[i] / x.n * 100 : 0}%"></u></i><span>${x.s[i]}</span></div>`).join("")}</div>
    ${liked.length ? `<h3>${t("rvLiked")}</h3><div class="fchips">${liked.map(([k, n]) => `<span>${TAGS[k]} ${t("rvL_" + k)} · ${n}</span>`).join("")}</div>` : ""}
    <button type="button" class="sbtn pri big" data-review="${app === "all" ? "" : esc(app)}">★ ${t("rvWrite")}</button>`;
  const list = items.filter(r => app === "all" ? product(r.app) : r.app === app);
  $("#rvList").innerHTML = list.map(r => card(r)).join("")
    || `<div class="rv-empty">${t({ error: "rvLoadFail", ready: "rvEmpty" }[status] || "rvLoading")}</div>`;
  $("#rvMore").hidden = !more;
}

/* ---------------- write a review ---------------- */
function openForm(id) {
  const { t, esc, L } = ui;
  const list = products().filter(ui.isReleased), opts = list.length ? list : products();
  $("#reviewForm").innerHTML = `
    <h3 id="rvFormTitle">${t("rvWrite")}</h3><p class="sub">${t("rvFormSub")}</p>
    <label class="f" for="rvApp">${t("rvApp")}</label>
    <select class="in" id="rvApp" name="app">${opts.map(p => `<option value="${esc(p.id)}" ${p.id === id ? "selected" : ""}>${esc(L(p.name))}</option>`).join("")}</select>
    <fieldset><legend class="f">${t("rvStars")}</legend><div class="starpick">${[1, 2, 3, 4, 5].map(i => `<label><input type="radio" name="stars" value="${i}" aria-label="${i} / 5">★</label>`).join("")}</div></fieldset>
    <fieldset><legend class="f">${t("rvLikes")}</legend><div class="likepick">${Object.keys(TAGS).map(k => `<label><input type="checkbox" name="likes" value="${k}"><span>${TAGS[k]} ${t("rvL_" + k)}</span></label>`).join("")}</div></fieldset>
    <label class="f" for="rvText">${t("rvText")}</label><textarea class="in" id="rvText" name="text" maxlength="1000" placeholder="${esc(t("rvTextPh"))}"></textarea>
    <label class="f" for="rvName">${t("rvName")}</label><input class="in" id="rvName" name="name" maxlength="40" autocomplete="nickname">
    <input class="rv-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="err" id="rvErr" role="alert"></div>
    <div class="formbtns"><button type="submit" class="sbtn pri">${t("rvSend")}</button></div>`;
  ui.closeModals(); ui.openModal("#reviewModal");
}
async function submit(e) {
  e.preventDefault();
  const { t } = ui, d = new FormData(e.target), err = $("#rvErr"), btn = $("[type=submit]", e.target);
  const id = d.get("app"), stars = +d.get("stars");
  err.textContent = "";
  if (!stars) return err.textContent = t("rvNeedStars");
  const mine = readJson(localStorage, MINE) || {};
  if (Date.now() - (mine[id] || 0) < 864e5) return err.textContent = t("rvAlready");
  btn.disabled = true;
  try {
    // The hidden field is only ever filled by bots: act as if it worked and send nothing.
    if (!d.get("website")) await fs("commit", { writes: [{
      update: { name: `${root()}/inbox/${newId()}`, fields: encDoc({ app: id, stars, likes: d.getAll("likes"), text: d.get("text").trim(), name: d.get("name").trim(), lang: ui.lang() }) },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    }] });
    localStorage.setItem(MINE, JSON.stringify({ ...mine, [id]: Date.now() }));
    e.target.innerHTML = `<div class="rv-thanks"><div>🎉</div><h3>${t("rvThanks")}</h3><p class="sub">${t("rvThanksSub")}</p><button type="button" class="sbtn pri" data-close>${t("rvClose")}</button></div>`;
  } catch (x) { err.textContent = t("rvSendFail"); btn.disabled = false; }
}

/* ---------------- owner panel ---------------- */
function renderOwner() {
  const el = $("#rvOwner"), { t } = ui;
  if (!conf()) return void (el.innerHTML = `<div class="note">${t("rvNotSet")}</div>`);
  if (!auth) {
    // Re-rendering must not wipe what the owner is typing.
    if ($("#rvLogin")?.dataset.lang === ui.lang()) return;
    return void (el.innerHTML = `<form id="rvLogin" data-lang="${ui.lang()}"><div class="note">${t("rvLoginHint")}</div>
      <label class="f" for="rvEmail">${t("ownerEmailL")}</label><input class="in" type="email" id="rvEmail" autocomplete="username" required>
      <label class="f" for="rvPw">${t("rvFbPw")}</label><input class="in" type="password" id="rvPw" autocomplete="current-password" required>
      <div class="err" role="alert"></div><div class="formbtns"><button class="sbtn pri">${t("login")}</button></div></form>`);
  }
  if (!inbox) { inbox = { state: "loading", list: [] }; loadInbox(); }
  const list = ownerView === "inbox" ? inbox.list : items;
  const btn = (act, r, cls) => `<button class="sbtn ${cls}" data-rv-act="${act}" data-id="${ui.esc(r.id)}">${t({ approve: "rvApprove", reject: "del", remove: "rvRemove" }[act])}</button>`;
  el.innerHTML = `<div class="note">${t("rvOwnerHint")}</div>
    <div class="seg"><button data-rv-view="inbox" class="${ownerView === "inbox" ? "active" : ""}">${t("rvPending")} (${inbox.list.length}${inbox.list.length === 100 ? "+" : ""})</button><button data-rv-view="live" class="${ownerView === "live" ? "active" : ""}">${t("rvLive")}</button></div>
    <div class="rv-owner-list">${list.map(r => card(r, `<div class="formbtns">${ownerView === "inbox" ? btn("reject", r, "danger") + btn("approve", r, "pri") : btn("remove", r, "danger")}</div>`)).join("")
      || `<div class="rv-empty">${t(ownerView === "inbox" ? { error: "rvLoadFail", loading: "rvLoading" }[inbox.state] || "rvNoPending" : "rvEmpty")}</div>`}</div>
    <div class="formbtns">${ownerView === "live" && more ? `<button class="sbtn" data-rv-act="more">${t("rvMoreBtn")}</button>` : ""}<button class="sbtn" data-rv-act="reload">↻ ${t("rvReload")}</button><button class="sbtn" data-rv-act="signout">${t("logout")}</button></div>`;
}
function ownerFail(e) {
  // 400 comes from a refresh token that is no longer valid.
  if (e.status === 400 || e.status === 401) { signOut(); ui.toast(ui.t("rvSignAgain")); }
  else ui.toast("✕ " + (e.status === 403 ? ui.t("rvNoAccess") : ui.t("rvLoadFail")));
}
function signOut() { setAuth(null); inbox = null; ownerView = "inbox"; renderOwner(); }
async function loadInbox() {
  try { const list = await query("inbox", { limit: 100, token: await ownerToken() }); inbox = { state: "ready", list }; }
  catch (e) { inbox = { state: "error", list: [] }; ownerFail(e); }
  renderOwner();
}
const change = (r, by) => ({ transform: { document: `${root()}/stats/${r.app}`, fieldTransforms: ["s" + r.stars, ...(r.likes || []).map(k => "l_" + k)].map(f => ({ fieldPath: f, increment: { integerValue: String(by) } })) } });
async function act(kind, id) {
  const name = c => `${root()}/${c}/${id}`, gone = c => ({ delete: name(c), currentDocument: { exists: true } });
  const r = (kind === "remove" ? items : inbox.list).find(x => x.id === id); if (!r) return;
  if (kind !== "approve" && !confirm(ui.t("rvConfirmDel"))) return;
  const { id: _, createdAt, ...rest } = r;
  // Moving a review and changing the totals is one commit, so they cannot drift apart.
  const writes = {
    approve: () => [{ update: { name: name("reviews"), fields: { ...encDoc(rest), createdAt: { timestampValue: createdAt } } }, currentDocument: { exists: false } }, gone("inbox"), change(r, 1)],
    reject: () => [gone("inbox")],
    remove: () => [gone("reviews"), change(r, -1)],
  }[kind]();
  try { await fs("commit", { writes }, await ownerToken()); }
  catch (e) { return ownerFail(e); }
  if (kind !== "remove") inbox.list = inbox.list.filter(x => x.id !== id);
  ui.toast(ui.t("saved"));
  if (kind === "reject") return renderOwner();
  sessionStorage.removeItem(CACHE); await load();
}

function init(api) {
  ui = api;
  document.addEventListener("click", e => {
    const w = e.target.closest("[data-review]"); if (w) return openForm(w.dataset.review);
    const f = e.target.closest("[data-rv-app]"); if (f) { app = f.dataset.rvApp; return render(); }
    const v = e.target.closest("[data-rv-view]"); if (v) { ownerView = v.dataset.rvView; return renderOwner(); }
    const a = e.target.closest("[data-rv-act]"); if (!a) return;
    const k = a.dataset.rvAct;
    if (k === "signout") return signOut();
    if (k === "reload") { inbox = null; sessionStorage.removeItem(CACHE); return load(); }
    if (k === "more") return loadMore();
    a.disabled = true; act(k, a.dataset.id).finally(() => a.disabled = false);
  });
  $("#rvMore").addEventListener("click", loadMore);
  $("#reviewForm").addEventListener("submit", submit);
  $("#rvOwner").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $(".err", e.target), btn = $("button", e.target); err.textContent = ""; btn.disabled = true;
    try { await signIn($("#rvEmail").value.trim(), $("#rvPw").value); renderOwner(); }
    catch (x) { err.textContent = ui.t(x.status === 400 ? "errPw" : "rvLoadFail"); btn.disabled = false; }
  });
  return { render, badge, writeBtn, signOut };
}
return { init };
})();

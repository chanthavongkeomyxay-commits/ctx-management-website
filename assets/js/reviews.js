/* Customer reviews: the app, stars, what the customer likes and dislikes, and a comment.
 * Stored in Firebase Firestore through its REST API (rules: firebase/firestore.rules).
 *   reviews -> public at once;  inbox -> reviews the rules do not let straight through (for example with links),
 *   readable only by the owner, who can approve or delete them.
 * The owner panel also sums everything up: score per app, satisfied / not satisfied, reviews per day, month and year.
 * Turned on by site.reviews = { projectId, apiKey } in site-config.js. Without it nothing is shown to visitors.
 */
window.CTXReviews = (() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const TAGS = { easy: "👌", design: "🎨", speed: "⚡", features: "🧰", reliable: "🛡️", languages: "🌏" };
const BAD = { hard: "😵", ugly: "🖼️", slow: "🐢", missing: "🧩", bugs: "🐞", nolang: "🗣️" };
const HAPPY = 4; // 4 and 5 stars count as satisfied, 1 to 3 as not satisfied
const MAX_ALL = 5000;
const PAGE = 20, MAX_PUBLIC = 300, CACHE = "ctx-reviews-cache", CACHE_MS = 5 * 60e3, AUTH = "ctx-reviews-auth", MINE = "ctx-my-reviews";
let ui, items = [], shown = PAGE, status = "idle", app = "all", loadedFor = "";
let auth = null, inbox = null, ownerView = "summary", afterLogin = "";
let all = null, sumApp = "all", period = "day", expanded = {};
try { auth = JSON.parse(localStorage.getItem(AUTH)); } catch (e) {}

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
async function query(collection, { limit, after, token }) {
  const q = { from: [{ collectionId: collection }], limit, orderBy: [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }] };
  if (after) q.startAt = { values: [{ timestampValue: after }], before: false };
  return (await fs("runQuery", { structuredQuery: q }, token)).filter(x => x.document).map(x => decDoc(x.document));
}
const newId = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => "abcdefghijklmnopqrstuvwxyz234567"[b % 32]).join("");

/* ---------------- owner sign-in (Firebase Authentication) ---------------- */
// Kept until the owner signs out, so the password is typed once per device.
function setAuth(a) { auth = a; a ? localStorage.setItem(AUTH, JSON.stringify(a)) : localStorage.removeItem(AUTH); }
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
  if (hit && hit.project === loadedFor && Date.now() - hit.at < CACHE_MS) { items = hit.items; status = "ready"; return ui.refresh(); }
  status = "loading";
  try {
    items = await query("reviews", { limit: MAX_PUBLIC });
    sessionStorage.setItem(CACHE, JSON.stringify({ project: loadedFor, at: Date.now(), items }));
    status = "ready";
  } catch (e) { status = "error"; }
  ui.refresh();
}
function loadMore() { shown += PAGE; render(); }
/* Scores come from the newest MAX_PUBLIC public reviews. */
function totals(id) {
  const out = { n: 0, sum: 0, s: [0, 0, 0, 0, 0, 0], likes: {} };
  for (const r of items) {
    if (id === "all" ? !product(r.app) : r.app !== id) continue;
    out.s[r.stars]++; out.n++; out.sum += r.stars;
    for (const k of r.likes || []) if (TAGS[k]) out.likes[k] = (out.likes[k] || 0) + 1;
  }
  out.avg = out.n ? out.sum / out.n : 0;
  return out;
}

/* ---------------- rendering ---------------- */
const starBar = v => `<span class="stars" role="img" aria-label="${v.toFixed(1)} / 5" style="--v:${v / 5 * 100}%"></span>`;
const badge = id => { const x = conf() ? totals(id) : { n: 0 }; return x.n ? `<div class="rating">${starBar(x.avg)}<b>${x.avg.toFixed(1)}</b><span>(${x.n})</span></div>` : ""; };
const writeBtn = id => conf() ? `<button type="button" class="sbtn" data-review="${ui.esc(id)}">★ ${ui.t("rvWrite")}</button>` : "";
const likeChips = r => (r.likes || []).filter(k => TAGS[k]).map(k => `<span>${TAGS[k]} ${ui.t("rvL_" + k)}</span>`).join("")
  + (r.dislikes || []).filter(k => BAD[k]).map(k => `<span class="bad">${BAD[k]} ${ui.t("rvD_" + k)}</span>`).join("");
const LOCALE = { zh: "zh-CN", en: "en-GB", th: "th-TH", lo: "lo-LA" };
const day = ts => { const d = new Date(ts); return isNaN(d) ? "" : d.toLocaleDateString(LOCALE[ui.lang()], { year: "numeric", month: "short", day: "numeric" }); };
function card(r, actions = "") {
  const p = product(r.app), { esc } = ui;
  return `<article class="rv" style="${p ? ui.colorVars(p) : ""}">
    <div class="rv-top">${starBar(+r.stars || 0)}<time>${esc(day(r.createdAt))}</time></div>
    ${r.text ? `<p>${esc(r.text)}</p>` : ""}
    ${likeChips(r) ? `<div class="fchips">${likeChips(r)}</div>` : ""}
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
  const list = items.filter(r => app === "all" ? product(r.app) : r.app === app);
  // The page stays short: scores and the newest review with words. The rest opens in #reviewsModal.
  const latest = list.find(r => r.text) || list[0];
  $("#rvSummary").innerHTML = `
    <div class="rv-head"><div class="rv-score"><b>${x.n ? x.avg.toFixed(1) : "–"}</b><small>${x.n} ${t("rvCount")}</small></div>
      <div class="rv-bars">${[5, 4, 3, 2, 1].map(i => `<div><span>${i}★</span><i><u style="width:${x.n ? x.s[i] / x.n * 100 : 0}%"></u></i><span>${x.s[i]}</span></div>`).join("")}</div></div>
    <div class="rv-rate"><div>${[1, 2, 3, 4, 5].map(i => `<button type="button" data-review="${app === "all" ? "" : esc(app)}" data-stars="${i}" aria-label="${i} / 5">☆</button>`).join("")}</div><span>${t("rvRate")}</span></div>
    ${latest ? `<h3>${t("rvLatest")}</h3>${card(latest)}<button type="button" class="sbtn" data-rv-all>${t("rvAll")} (${list.length}) ›</button>`
      : `<div class="rv-empty">${t({ error: "rvLoadFail", ready: "rvEmpty" }[status] || "rvLoading")}</div>`}`;
  $("#rvAllTitle").textContent = `${app === "all" ? t("navReviews") : L(product(app).name)} (${list.length})`;
  $("#rvLiked").innerHTML = liked.length ? `<b>${t("rvLiked")}</b><div class="fchips">${liked.map(([k, n]) => `<span>${TAGS[k]} ${t("rvL_" + k)} · ${n}</span>`).join("")}</div>` : "";
  $("#rvList").innerHTML = list.slice(0, shown).map(r => card(r)).join("");
  $("#rvMore").hidden = list.length <= shown;
}

/* ---------------- write a review ---------------- */
function openForm(id, stars) {
  const { t, esc, L } = ui;
  const list = products().filter(ui.isReleased), opts = list.length ? list : products();
  $("#reviewForm").innerHTML = `
    <h3 id="rvFormTitle">${t("rvWrite")}</h3><p class="sub">${t("rvFormSub")}</p>
    <fieldset><legend class="f">${t("rvApp")}</legend><div class="apppick">${opts.map(p => `<label style="${ui.colorVars(p)}"><input type="radio" name="app" value="${esc(p.id)}" ${p.id === id ? "checked" : ""}><span>${ui.iconHtml(p, "rv-icon")}<b>${esc(L(p.name))}</b><small>${esc(L(p.category))}</small></span></label>`).join("")}</div></fieldset>
    <fieldset><legend class="f">${t("rvStars")}</legend><div class="starpick">${[1, 2, 3, 4, 5].map(i => `<label><input type="radio" name="stars" value="${i}" ${i === stars ? "checked" : ""} aria-label="${i} / 5">★</label>`).join("")}</div></fieldset>
    <fieldset><legend class="f">${t("rvLikes")}</legend><div class="likepick">${Object.keys(TAGS).map(k => `<label><input type="checkbox" name="likes" value="${k}"><span>${TAGS[k]} ${t("rvL_" + k)}</span></label>`).join("")}</div></fieldset>
    <fieldset><legend class="f">${t("rvDislikes")}</legend><div class="likepick bad">${Object.keys(BAD).map(k => `<label><input type="checkbox" name="dislikes" value="${k}"><span>${BAD[k]} ${t("rvD_" + k)}</span></label>`).join("")}</div></fieldset>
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
  if (!id) return err.textContent = t("rvNeedApp");
  if (!stars) return err.textContent = t("rvNeedStars");
  const mine = readJson(localStorage, MINE) || {};
  if (Date.now() - (mine[id] || 0) < 864e5) return err.textContent = t("rvAlready");
  btn.disabled = true;
  try {
    // The hidden field is only ever filled by bots: act as if it worked and send nothing.
    let live = true;
    const send = to => fs("commit", { writes: [{
      update: { name: `${root()}/${to}/${newId()}`, fields: encDoc({ app: id, stars, likes: d.getAll("likes"), dislikes: d.getAll("dislikes"), text: d.get("text").trim(), name: d.get("name").trim(), lang: ui.lang() }) },
      updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false },
    }] });
    if (!d.get("website")) {
      // Refused by the rules for direct publishing: leave it for the owner to check instead.
      try { await send("reviews"); } catch (x) { if (x.status !== 403) throw x; live = false; await send("inbox"); }
    }
    localStorage.setItem(MINE, JSON.stringify({ ...mine, [id]: Date.now() }));
    e.target.innerHTML = `<div class="rv-thanks"><div>🎉</div><h3>${t("rvThanks")}</h3><p class="sub">${t(live ? "rvThanksLive" : "rvThanksSub")}</p><button type="button" class="sbtn pri" data-close>${t("rvClose")}</button></div>`;
    if (live) { app = "all"; shown = PAGE; sessionStorage.removeItem(CACHE); load(); }
  } catch (x) { err.textContent = t("rvSendFail"); btn.disabled = false; }
}

/* ---------------- owner panel ---------------- */
function renderOwner() {
  const el = $("#rvOwner"), { t } = ui;
  if (!conf()) return void (el.innerHTML = `<div class="note">${t("rvNotSet")}</div>`);
  // Public reviews and their summary need no sign-in; the inbox, approving and deleting do.
  const login = !auth && ownerView === "inbox";
  // Re-rendering must not wipe what the owner is typing.
  if (login && $("#rvLogin")?.dataset.lang === ui.lang()) return;
  const loginForm = () => `<form id="rvLogin" data-lang="${ui.lang()}"><div class="note">${t("rvLoginHint")}</div>
      <label class="f" for="rvEmail">${t("ownerEmailL")}</label><input class="in" type="email" id="rvEmail" autocomplete="username" required>
      <label class="f" for="rvPw">${t("rvFbPw")}</label><input class="in" type="password" id="rvPw" autocomplete="current-password" required>
      <div class="err" role="alert"></div><div class="formbtns"><button class="sbtn pri">${t("login")}</button></div></form>`;
  if (auth && !inbox) { inbox = { state: "loading", list: [] }; loadInbox(); }
  if (auth && !all) { all = { state: "loading", list: [] }; loadAll(); }
  const list = ownerView !== "inbox" ? items : inbox?.list || [];
  const btn = (act, r, cls) => `<button class="sbtn ${cls}" data-rv-act="${act}" data-id="${ui.esc(r.id)}">${t({ approve: "rvApprove", reject: "del", remove: "rvRemove" }[act])}</button>`;
  el.innerHTML = `<div class="seg rv-views"><button data-rv-view="summary" class="${ownerView === "summary" ? "active" : ""}">${t("rvSummaryTab")}</button><button data-rv-view="inbox" class="${ownerView === "inbox" ? "active" : ""}">${t("rvPending")}${auth ? ` (${inbox.list.length}${inbox.list.length === 100 ? "+" : ""})` : " 🔒"}</button><button data-rv-view="live" class="${ownerView === "live" ? "active" : ""}">${t("rvLive")}</button></div>
    ${login ? loginForm() : ownerView === "summary" ? summaryHtml() : `${ownerView === "inbox" ? `<div class="note">${t("rvOwnerHint")}</div>` : ""}<div class="rv-owner-list">${list.map(r => card(r, `<div class="formbtns">${ownerView === "inbox" ? btn("reject", r, "danger") + btn("approve", r, "pri") : btn("remove", r, "danger")}</div>`)).join("")
      || `<div class="rv-empty">${t(ownerView === "inbox" ? { error: "rvLoadFail", loading: "rvLoading" }[inbox.state] || "rvNoPending" : "rvEmpty")}</div>`}</div>`}
    <div class="formbtns"><button class="sbtn" data-rv-act="reload">↻ ${t("rvReload")}</button>${auth ? `<button class="sbtn" data-rv-act="signout">${t("logout")}</button>` : ""}</div>`;
}
function ownerFail(e) {
  // 400 comes from a refresh token that is no longer valid.
  if (e.status === 400 || e.status === 401) { signOut(); ui.toast(ui.t("rvSignAgain")); }
  else ui.toast("✕ " + (e.status === 403 ? ui.t("rvNoAccess") : ui.t("rvLoadFail")));
}
function signOut() { setAuth(null); inbox = all = null; ownerView = "summary"; renderOwner(); }
async function loadInbox() {
  try { const list = await query("inbox", { limit: 100, token: await ownerToken() }); inbox = { state: "ready", list }; }
  catch (e) { inbox = { state: "error", list: [] }; ownerFail(e); }
  renderOwner();
}
/* Everything customers sent, waiting or public, for the summary. */
async function loadAll() {
  const seen = new Map(); let cut = false;
  try {
    for (const c of ["inbox", "reviews"]) {
      for (let after, n = 0; ; ) {
        const list = await query(c, { limit: 300, after, token: await ownerToken() });
        list.forEach(r => seen.set(r.id, r)); n += list.length;
        if (list.length < 300) break;
        if (n >= MAX_ALL) { cut = true; break; }
        after = list[list.length - 1].createdAt;
      }
    }
    all = { state: "ready", cut, list: [...seen.values()].sort((a, b) => a.createdAt < b.createdAt ? 1 : -1) };
  } catch (e) { all = { state: "error", list: [] }; }
  renderOwner();
}
const pad = n => String(n).padStart(2, "0");
const KEY = { day: d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, month: d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, year: d => `${d.getFullYear()}` };
/* The last 14 days, 12 months, or every year since the first review; newest first and with the empty ones. */
function periods(list) {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const first = list.length ? new Date(list[list.length - 1].createdAt).getFullYear() : y;
  const n = { day: 14, month: 12, year: y - first + 1 }[period];
  const at = i => ({ day: () => new Date(y, m, d - i), month: () => new Date(y, m - i, 1), year: () => new Date(y - i, 0, 1) })[period]();
  const fmt = { day: { day: "numeric", month: "short", year: "numeric" }, month: { month: "long", year: "numeric" }, year: { year: "numeric" } }[period];
  const count = {}; list.forEach(r => { const k = KEY[period](new Date(r.createdAt)); count[k] = (count[k] || 0) + 1; });
  return Array.from({ length: n }, (_, i) => ({ label: at(i).toLocaleDateString(LOCALE[ui.lang()], fmt), n: count[KEY[period](at(i))] || 0 }));
}
const summaryData = () => auth ? all : { state: status, list: items };
function summaryHtml() {
  const { t, esc, L } = ui, all = summaryData();
  if (all.state !== "ready") return `<div class="rv-empty">${t(all.state === "error" ? "rvLoadFail" : "rvLoading")}</div>`;
  const known = all.list.filter(r => product(r.app));
  if (sumApp !== "all" && !product(sumApp)) sumApp = "all";
  const list = sumApp === "all" ? known : known.filter(r => r.app === sumApp);
  const scores = products().map(p => { const rs = known.filter(r => r.app === p.id), sum = rs.reduce((a, r) => a + r.stars, 0); return { p, n: rs.length, sum, avg: rs.length ? sum / rs.length : 0 }; })
    .sort((a, b) => b.avg - a.avg || b.n - a.n);
  const now = new Date(), since = k => list.filter(r => KEY[k](new Date(r.createdAt)) === KEY[k](now)).length;
  const top = (field, icons, pre) => {
    const c = {}; list.forEach(r => (r[field] || []).forEach(k => { if (icons[k]) c[k] = (c[k] || 0) + 1; }));
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<li><span>${icons[k]} ${t(pre + k)}</span><b>${n}</b></li>`).join("") || `<li class="none">${t("rvNoData")}</li>`;
  };
  const part = (good) => {
    const rs = list.filter(r => (r.stars >= HAPPY) === good), said = rs.filter(r => r.text), id = good ? "good" : "bad", show = expanded[id] ? said : said.slice(0, 3);
    return `<section class="rv-part ${id}"><h4>${good ? "😊" : "😟"} ${t(good ? "rvHappy" : "rvUnhappy")}</h4>
      <div class="big"><b>${list.length ? Math.round(rs.length / list.length * 100) : 0}%</b><span>${rs.length} ${t("rvCount")}</span></div>
      <h5>${t(good ? "rvLiked" : "rvDisliked")}</h5><ul>${good ? top("likes", TAGS, "rvL_") : top("dislikes", BAD, "rvD_")}</ul>
      ${said.length ? `<h5>${t("rvSaid")}</h5>${show.map(r => `<blockquote><small>${"★".repeat(r.stars)} · ${esc(L(product(r.app).name))} · ${esc(day(r.createdAt))}</small>${esc(r.text)}</blockquote>`).join("")}` : ""}
      ${said.length > 3 ? `<button class="sbtn" data-rv-more-said="${id}">${t(expanded[id] ? "rvLess" : "rvMoreBtn")} (${said.length})</button>` : ""}</section>`;
  };
  const rows = periods(list), max = Math.max(1, ...rows.map(r => r.n));
  return `${all.cut ? `<div class="note">${t("rvCut")}</div>` : ""}
    <h4 class="rv-h">🏆 ${t("rvScores")}</h4>
    <div class="rv-scores">${scores.map(x => `<div style="${ui.colorVars(x.p)}">${ui.iconHtml(x.p, "rv-icon")}<span><b>${esc(L(x.p.name))}</b>${starBar(x.avg)}<small>${x.sum} ${t("rvPoints")} · ${x.n} ${t("rvCount")}</small></span><strong>${x.n ? x.avg.toFixed(1) : "–"}<small>/5</small></strong></div>`).join("")}</div>
    <p class="rv-foot">${t("rvPointsHint")}</p>
    <div class="filters rv-sumfilter">${[["all", t("all")], ...products().map(p => [p.id, L(p.name)])].map(([id, n]) => `<button class="chip ${id === sumApp ? "active" : ""}" data-rv-sum="${esc(id)}">${esc(n)}</button>`).join("")}</div>
    <div class="rv-parts">${part(true)}${part(false)}</div>
    <p class="rv-foot">${t("rvHappyHint")}</p>
    <h4 class="rv-h">📅 ${t("rvHowMany")}</h4>
    <div class="rv-tiles">${[["rvToday", since("day")], ["rvThisMonth", since("month")], ["rvThisYear", since("year")], ["rvAllTime", list.length]].map(([k, n]) => `<div><small>${t(k)}</small><b>${n}</b></div>`).join("")}</div>
    <div class="seg">${["day", "month", "year"].map(k => `<button data-rv-period="${k}" class="${k === period ? "active" : ""}">${t("rvBy_" + k)}</button>`).join("")}</div>
    <table class="rv-periods"><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.label)}</th><td><i style="width:${r.n / max * 100}%"></i></td><td>${r.n}</td></tr>`).join("")}</tbody></table>`;
}
async function act(kind, id) {
  const name = c => `${root()}/${c}/${id}`, gone = c => ({ delete: name(c), currentDocument: { exists: true } });
  const r = (kind === "remove" ? items : inbox.list).find(x => x.id === id); if (!r) return;
  if (kind !== "approve" && !confirm(ui.t("rvConfirmDel"))) return;
  const { id: _, createdAt, ...rest } = r;
  const writes = {
    approve: () => [{ update: { name: name("reviews"), fields: { ...encDoc(rest), createdAt: { timestampValue: createdAt } } }, currentDocument: { exists: false } }, gone("inbox")],
    reject: () => [gone("inbox")],
    remove: () => [gone("reviews")],
  }[kind]();
  try { await fs("commit", { writes }, await ownerToken()); }
  catch (e) { return ownerFail(e); }
  if (kind !== "remove") inbox.list = inbox.list.filter(x => x.id !== id);
  if (kind !== "approve" && all) all.list = all.list.filter(x => x.id !== id);
  ui.toast(ui.t("saved"));
  if (kind === "reject") return renderOwner();
  sessionStorage.removeItem(CACHE); await load();
}

function init(api) {
  ui = api;
  document.addEventListener("click", e => {
    const w = e.target.closest("[data-review]"); if (w) return openForm(w.dataset.review, +w.dataset.stars);
    if (e.target.closest("[data-rv-all]")) { shown = PAGE; render(); return ui.openModal("#reviewsModal"); }
    const f = e.target.closest("[data-rv-app]"); if (f) { app = f.dataset.rvApp; return render(); }
    const v = e.target.closest("[data-rv-view]"); if (v) { afterLogin = ""; ownerView = v.dataset.rvView; return renderOwner(); }
    const s = e.target.closest("[data-rv-sum]"); if (s) { sumApp = s.dataset.rvSum; expanded = {}; return renderOwner(); }
    const q = e.target.closest("[data-rv-period]"); if (q) { period = q.dataset.rvPeriod; return renderOwner(); }
    const m = e.target.closest("[data-rv-more-said]"); if (m) { const k = m.dataset.rvMoreSaid; expanded[k] = !expanded[k]; return renderOwner(); }
    const a = e.target.closest("[data-rv-act]"); if (!a) return;
    const k = a.dataset.rvAct;
    if (k === "signout") return signOut();
    if (k === "reload") { inbox = all = null; sessionStorage.removeItem(CACHE); return load(); }
    if (!auth) { afterLogin = ownerView; ownerView = "inbox"; return renderOwner(); }
    a.disabled = true; act(k, a.dataset.id).finally(() => a.disabled = false);
  });
  $("#rvMore").addEventListener("click", loadMore);
  $("#reviewForm").addEventListener("submit", submit);
  $("#rvOwner").addEventListener("submit", async e => {
    e.preventDefault();
    const err = $(".err", e.target), btn = $("button", e.target); err.textContent = ""; btn.disabled = true;
    try { await signIn($("#rvEmail").value.trim(), $("#rvPw").value); ownerView = afterLogin || ownerView; afterLogin = ""; renderOwner(); }
    catch (x) { err.textContent = ui.t(x.status === 400 ? "errPw" : "rvLoadFail"); btn.disabled = false; }
  });
  return { render, badge, writeBtn, signOut };
}
return { init };
})();

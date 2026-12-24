(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LS = { draft: "ctx-config-draft", hash: "ctx-owner-hash", lang: "ctx-language", token: "ctx-gh-token" };
const LANGS = ["zh", "en", "th", "lo"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => { u = String(u || "").trim(); return /^(https?:|data:image\/|[\w./-])/i.test(u) && !/^javascript:/i.test(u) ? u : ""; };
const clone = o => JSON.parse(JSON.stringify(o));
const md = txt => {
  const inl = x => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  let out = "", inList = false;
  for (const raw of String(txt || "").split(/\r?\n/)) {
    const line = raw.trim();
    const li = line.match(/^[-*]\s+(.*)/);
    if (li) { if (!inList) { out += "<ul>"; inList = true; } out += `<li>${inl(li[1])}</li>`; continue; }
    if (inList) { out += "</ul>"; inList = false; }
    if (!line) continue;
    const h = line.match(/^(#{1,3})\s+(.*)/);
    out += h ? `<h${h[1].length + 3}>${inl(h[2])}</h${h[1].length + 3}>` : `<p>${inl(line)}</p>`;
  }
  return out + (inList ? "</ul>" : "");
};

/* ---------------- state ---------------- */
const published = clone(window.SITE_CONFIG);
const stamp = c => Date.parse(c?.updatedAt || 0) || 0;
// Owner's unpublished edits win only while they are newer than what is published.
function pickConfig(pub) {
  try { const d = JSON.parse(localStorage.getItem(LS.draft)); if (d && d.products && stamp(d) > stamp(pub)) { d.site.reviews = pub.site.reviews; return d; } } catch (e) {}
  localStorage.removeItem(LS.draft); return clone(pub);
}
let cfg = pickConfig(published);
const A = () => Object.assign({ theme: "dark", accent1: "#6366f1", accent2: "#06b6d4", orbs: true, motion: true, glow: true, iconSize: "large" }, cfg.site.appearance || {});
// The pages /en/ /th/ /lo/ (built for search engines) open in their own language.
let lang = document.documentElement.dataset.pageLang || localStorage.getItem(LS.lang) || cfg.site.defaultLanguage || "zh";
if (!LANGS.includes(lang)) lang = "zh";
let filter = "all";
let isOwner = sessionStorage.getItem("ctx-owner") === "1";
const t = k => (I18N[lang] && I18N[lang][k]) || I18N.zh[k] || k;
const L = o => (o && typeof o === "object" && !Array.isArray(o)) ? (o[lang] || o.zh || o.en || "") : (o || "");
const saveDraft = () => { cfg.updatedAt = new Date().toISOString(); localStorage.setItem(LS.draft, JSON.stringify(cfg)); updatePubState(); };
const hasDraft = () => !!localStorage.getItem(LS.draft);
const textBlocks = txt => String(txt || "").split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);

/* ---------------- SHA-256 (pure JS, works on file:// and https) ---------------- */
function sha256(ascii) {
  const r = (v, a) => (v >>> a) | (v << (32 - a));
  const K = [], H = []; let p = 2, n = 0;
  const isP = x => { for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
  while (n < 64) { if (isP(p)) { if (n < 8) H[n] = (Math.pow(p, 1 / 2) * 4294967296) | 0; K[n++] = (Math.pow(p, 1 / 3) * 4294967296) | 0; } p++; }
  const bytes = new TextEncoder().encode(ascii), len = bytes.length;
  const words = []; for (let i = 0; i < len; i++) words[i >> 2] |= bytes[i] << ((3 - i % 4) * 8);
  words[len >> 2] |= 0x80 << ((3 - len % 4) * 8);
  const total = ((len + 8) >> 6) * 16 + 15; words[total] = len * 8;
  for (let i = 0; i <= total; i++) words[i] |= 0;
  const h = H.slice();
  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16), o = h.slice();
    for (let i = 0; i < 64; i++) {
      if (i >= 16) { const a = w[i - 15], b = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
      const t1 = (o[7] + (r(o[4], 6) ^ r(o[4], 11) ^ r(o[4], 25)) + ((o[4] & o[5]) ^ (~o[4] & o[6])) + K[i] + w[i]) | 0;
      const t2 = ((r(o[0], 2) ^ r(o[0], 13) ^ r(o[0], 22)) + ((o[0] & o[1]) ^ (o[0] & o[2]) ^ (o[1] & o[2]))) | 0;
      o.unshift((t1 + t2) | 0); o[4] = (o[4] + t1) | 0; o.pop();
    }
    for (let i = 0; i < 8; i++) h[i] = (h[i] + o[i]) | 0;
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
const hashPw = pw => { let x = "ctx-owner-v1:" + pw; for (let i = 0; i < 2000; i++) x = sha256(x + pw); return x; };
const ownerHash = () => cfg.owner?.passwordHash || localStorage.getItem(LS.hash) || "";

/* ---------------- illustrations ---------------- */
const ART = {
finance: `<svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="250" cy="52" r="34" stroke="#fff" stroke-opacity=".55" stroke-width="7" stroke-dasharray="160 60" stroke-linecap="round"/><path d="M276 26l8 14-16 2z" fill="#fff" fill-opacity=".8"/>
  <rect x="96" y="18" width="118" height="190" rx="20" fill="#fff" fill-opacity=".95"/><rect x="106" y="34" width="98" height="40" rx="10" fill="var(--c1)" fill-opacity=".18"/>
  <text x="114" y="52" font-size="9" font-weight="700" fill="var(--c1)" font-family="Arial">BALANCE</text><text x="114" y="67" font-size="14" font-weight="900" fill="#0f172a" font-family="Arial">₭ 8,450,000</text>
  <rect x="112" y="128" width="12" height="30" rx="3" fill="var(--c1)" fill-opacity=".45"/><rect x="130" y="112" width="12" height="46" rx="3" fill="var(--c1)" fill-opacity=".65"/><rect x="148" y="120" width="12" height="38" rx="3" fill="var(--c2)" fill-opacity=".6"/><rect x="166" y="98" width="12" height="60" rx="3" fill="var(--c1)"/><rect x="184" y="88" width="12" height="70" rx="3" fill="var(--c2)"/>
  <path d="M112 106l24-14 20 8 26-22 14-6" stroke="var(--c2)" stroke-width="3" stroke-linecap="round"/>
  <rect x="106" y="170" width="98" height="10" rx="5" fill="#e2e8f0"/><rect x="106" y="170" width="64" height="10" rx="5" fill="var(--c1)"/><rect x="106" y="188" width="70" height="7" rx="3.5" fill="#e2e8f0"/>
  <g><ellipse cx="58" cy="182" rx="34" ry="10" fill="#fbbf24"/><rect x="24" y="160" width="68" height="22" fill="#f59e0b"/><ellipse cx="58" cy="160" rx="34" ry="10" fill="#fde68a"/><ellipse cx="58" cy="146" rx="34" ry="10" fill="#fbbf24"/><rect x="24" y="132" width="68" height="14" fill="#f59e0b"/><ellipse cx="58" cy="132" rx="34" ry="10" fill="#fde68a"/><text x="50" y="137" font-size="13" font-weight="900" fill="#b45309" font-family="Arial">$</text></g>
  <g transform="translate(226 126)"><rect width="74" height="54" rx="12" fill="#0f172a" fill-opacity=".85"/><rect x="40" y="18" width="38" height="20" rx="8" fill="#fff" fill-opacity=".9"/><circle cx="52" cy="28" r="4" fill="var(--c1)"/><rect x="0" y="-6" width="60" height="12" rx="5" fill="#fff" fill-opacity=".5"/></g>
</svg>`,
inventory: `<svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="30" y="20" width="200" height="186" rx="10" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".6" stroke-width="4"/>
  <path d="M30 82h200M30 146h200" stroke="#fff" stroke-opacity=".7" stroke-width="5"/>
  <g><rect x="44" y="36" width="46" height="44" rx="5" fill="#fff"/><path d="M44 50h46" stroke="var(--c1)" stroke-width="4"/><rect x="60" y="36" width="14" height="14" fill="var(--c1)" fill-opacity=".35"/></g>
  <g><rect x="98" y="46" width="38" height="34" rx="5" fill="#fde68a"/><rect x="110" y="46" width="14" height="10" fill="#f59e0b"/></g>
  <g><rect x="146" y="30" width="70" height="50" rx="5" fill="#fff"/><rect x="172" y="30" width="18" height="16" fill="var(--c2)" fill-opacity=".4"/><text x="160" y="70" font-size="11" font-weight="900" fill="var(--c2)" font-family="Arial">FRAGILE</text></g>
  <g><rect x="44" y="100" width="60" height="44" rx="5" fill="#fff"/><rect x="66" y="100" width="16" height="14" fill="var(--c1)" fill-opacity=".35"/></g>
  <g><rect x="112" y="108" width="44" height="36" rx="5" fill="#fed7aa"/><rect x="126" y="108" width="14" height="10" fill="var(--c2)"/></g>
  <g><rect x="164" y="96" width="52" height="48" rx="5" fill="#fff"/><rect x="182" y="96" width="16" height="14" fill="var(--c1)" fill-opacity=".35"/></g>
  <g><rect x="44" y="160" width="80" height="44" rx="5" fill="#fff"/><rect x="74" y="160" width="20" height="14" fill="var(--c2)" fill-opacity=".4"/></g>
  <g><rect x="134" y="168" width="40" height="36" rx="5" fill="#fde68a"/></g>
  <g transform="translate(212 108) rotate(8)"><rect width="96" height="96" rx="16" fill="#0f172a" fill-opacity=".9"/>
    <g fill="#fff"><rect x="14" y="18" width="4" height="40"/><rect x="21" y="18" width="2" height="40"/><rect x="26" y="18" width="6" height="40"/><rect x="35" y="18" width="2" height="40"/><rect x="40" y="18" width="4" height="40"/><rect x="47" y="18" width="2" height="40"/><rect x="52" y="18" width="6" height="40"/><rect x="61" y="18" width="3" height="40"/><rect x="67" y="18" width="2" height="40"/><rect x="72" y="18" width="6" height="40"/></g>
    <rect x="10" y="36" width="76" height="3" fill="#f43f5e"/><text x="16" y="78" font-size="11" font-weight="700" fill="#fff" font-family="Arial">STOCK 128</text></g>
  <g transform="translate(250 22)"><circle cx="24" cy="24" r="24" fill="#fff"/><path d="M12 30l9-9 7 7 10-12" stroke="var(--c2)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>`,
restaurant: `<svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M128 40c-6-10 6-16 0-26M150 36c-6-10 6-16 0-26M172 40c-6-10 6-16 0-26" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="150" cy="178" rx="108" ry="22" fill="#000" fill-opacity=".15"/>
  <ellipse cx="150" cy="150" rx="104" ry="30" fill="#fff"/>
  <path d="M74 112c0 34 34 54 76 54s76-20 76-54z" fill="#fff"/><path d="M74 112h152" stroke="var(--c1)" stroke-opacity=".3" stroke-width="3"/>
  <ellipse cx="150" cy="112" rx="76" ry="16" fill="#fde68a"/>
  <circle cx="122" cy="108" r="12" fill="#f97316"/><circle cx="160" cy="104" r="10" fill="#22c55e"/><circle cx="184" cy="112" r="9" fill="#ef4444"/><path d="M132 116c10 4 30 4 44 0" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="142" cy="100" r="6" fill="#fff" fill-opacity=".85"/>
  <g stroke="#fff" stroke-width="6" stroke-linecap="round"><path d="M34 54v92"/><path d="M24 54v24c0 8 20 8 20 0V54"/><path d="M268 54c14 0 14 40 0 40v52"/></g>
  <g transform="translate(232 14) rotate(6)"><rect width="74" height="96" rx="8" fill="#fff"/><rect x="0" y="0" width="74" height="22" rx="8" fill="#0f172a"/><text x="10" y="15" font-size="10" font-weight="900" fill="#fff" font-family="Arial">TABLE 07</text>
    <rect x="10" y="32" width="40" height="6" rx="3" fill="var(--c1)" fill-opacity=".5"/><rect x="56" y="32" width="10" height="6" rx="3" fill="#cbd5e1"/><rect x="10" y="46" width="32" height="6" rx="3" fill="var(--c2)" fill-opacity=".5"/><rect x="56" y="46" width="10" height="6" rx="3" fill="#cbd5e1"/><rect x="10" y="60" width="44" height="6" rx="3" fill="var(--c1)" fill-opacity=".5"/><rect x="56" y="60" width="10" height="6" rx="3" fill="#cbd5e1"/><path d="M10 76h56" stroke="#0f172a" stroke-dasharray="3 3"/><rect x="40" y="82" width="26" height="7" rx="3" fill="var(--c1)"/></g>
</svg>`,
generic: `<svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="50" y="30" width="220" height="150" rx="16" fill="#fff"/><rect x="50" y="30" width="220" height="28" rx="16" fill="#0f172a"/><circle cx="70" cy="44" r="5" fill="#f87171"/><circle cx="86" cy="44" r="5" fill="#fbbf24"/><circle cx="102" cy="44" r="5" fill="#34d399"/>
  <rect x="68" y="74" width="80" height="88" rx="10" fill="var(--c1)" fill-opacity=".2"/><rect x="160" y="74" width="92" height="12" rx="6" fill="#e2e8f0"/><rect x="160" y="96" width="70" height="12" rx="6" fill="#e2e8f0"/><rect x="160" y="140" width="60" height="22" rx="11" fill="var(--c1)"/>
  <g transform="translate(108 118)"><circle r="22" fill="var(--c2)"/><circle r="8" fill="#fff"/><g stroke="var(--c2)" stroke-width="8" stroke-linecap="round"><path d="M0-30v6M0 24v6M-30 0h6M24 0h6M-21-21l4 4M17 17l4 4M21-21l-4 4M-17 17l-4 4"/></g></g>
  <path d="M276 24l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#fff"/><path d="M36 160l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff" fill-opacity=".8"/>
</svg>`
};
const artFor = p => p.photo && safeUrl(p.photo)
  ? `<img class="photo" src="${esc(safeUrl(p.photo))}" alt="${esc(L(p.name))}" loading="lazy">`
  : (ART[p.kind] || ART.generic);
const repo = () => (cfg.site.githubRepo || "").trim();
const isNew = p => p.releaseDate && (Date.now() - new Date(p.releaseDate)) < 30 * 864e5;
const newReleaseUrl = p => `https://github.com/${repo()}/releases/new?tag=${encodeURIComponent(p.id + "-v")}&title=${encodeURIComponent(L(p.name) + " v")}`;
const colorVars = p => `--c1:${esc(p.color1 || "#6366f1")};--c2:${esc(p.color2 || "#06b6d4")}`;
const iconHtml = (p, cls = "app-icon") => p.image && safeUrl(p.image)
  ? `<img class="${cls}" src="${esc(safeUrl(p.image))}" alt="">`
  : `<div class="${cls} fallback">${({ finance: "💰", inventory: "📦", restaurant: "🍜" })[p.kind] || "🧩"}</div>`;
const isReleased = p => !!safeUrl(p.downloadUrl);
const fileName = p => (safeUrl(p.downloadUrl).split("/").pop() || "").split("?")[0];
const dlBtn = (p, cls = "dl") => isReleased(p)
  ? `<a class="${cls}" href="${esc(safeUrl(p.downloadUrl))}" download="${esc(fileName(p))}" data-stop>⬇ ${t("download")}</a>`
  : `<span class="${cls}" aria-disabled="true">${t("comingSoon")}</span>`;

/* ---------------- companion apps (shown inside their main app, see companions.js) ---------------- */
const COMPANIONS = window.CTX_COMPANIONS || {};
const companions = p => COMPANIONS[p.id] || [];
const platforms = p => [...new Set([p.platform, ...companions(p).map(c => c.platform)].filter(Boolean))];
const smallIcon = c => iconHtml(c, "comp-icon");
const compStrip = p => companions(p).map(c => `<div class="comp">${smallIcon(c)}
  <div class="grow"><b>${esc(L(c.name))}</b><small>${esc(L(c.tagline))}</small><small>${esc(c.platform)}${c.version ? ` · ${t("version")} ${esc(c.version)}` : ""}${c.size ? ` · ${esc(c.size)}` : ""}</small></div>${dlBtn(c)}</div>`).join("");
const compDetail = p => companions(p).map(c => `<section class="comp-detail">
  <div class="comp">${smallIcon(c)}<div class="grow"><h4>${esc(L(c.name))}</h4><small>${esc(L(c.tagline))}</small></div>${dlBtn(c)}</div>
  <p>${esc(L(c.description))}</p>
  <ul class="flist">${(L(c.features) || []).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
  <p class="comp-note">${esc(L(c.note))}</p>
  <div class="specs"><div>${t("platform")}<b>${esc(c.platform)}</b></div><div>${t("version")}<b>${esc(c.version || "—")}</b></div><div>${t("size")}<b>${esc(c.size || "—")}</b></div><div>${t("requirements")}<b>${esc(c.requirements || "—")}</b></div></div>
  ${c.sha256 ? `<div class="hash"><b>${t("sha")}</b><br>${esc(c.sha256)}</div>` : ""}</section>`).join("");

/* ---------------- screenshots (see screenshots.js; gallery.js opens them full screen) ---------------- */
const SHOTS = window.CTX_SCREENSHOTS || {};
const shotStrip = p => SHOTS[p.id]?.length ? `<div class="shots" data-stop>${SHOTS[p.id].map(s => `<a href="${esc(s.src)}.webp"${s.wide ? ' class="wide"' : ""}><img src="${esc(s.src)}-small.webp" alt="${esc(L(s.alt))}" ${s.wide ? 'width="960" height="540"' : 'width="480" height="853"'} loading="lazy"></a>`).join("")}</div>` : "";
const shotBlock = p => shotStrip(p) && `<section class="shots-block"><h4>${t("screenshots")}</h4>${shotStrip(p)}</section>`;

/* ---------------- rendering ---------------- */
function applyI18n() {
  document.documentElement.lang = { zh: "zh-CN", en: "en", th: "th", lo: "lo" }[lang];
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-i18n-html]").forEach(el => el.innerHTML = t(el.dataset.i18nHtml));
  $$("[data-i18n-title]").forEach(el => el.title = t(el.dataset.i18nTitle));
  $("#language").value = lang;
  $$("[data-lang-set]").forEach(b => b.classList.toggle("active", b.dataset.langSet === lang));
  updateOwnerBtn();
}
function applySite() {
  const s = cfg.site;
  $("#siteName").textContent = s.name; $("#footName").textContent = s.name; $("#logoText").textContent = s.logoText || "CTX";
  $("#mailBtn").href = "mailto:" + (s.email || "");
  document.title = s.name + " | " + t("seoTitle");
  $("#year").textContent = new Date().getFullYear();
  const ab = s.about || {};
  $("#aboutTitle").textContent = L(ab.title);
  const st = $("#aboutStory"); st.textContent = ""; textBlocks(L(ab.story)).forEach(x => { const el = document.createElement("p"); el.textContent = x; st.appendChild(el); });
  $("#aboutMission").textContent = L(ab.mission); $("#aboutMission").hidden = !L(ab.mission);
}
function renderHero() {
  const ps = cfg.products.slice(0, 3);
  $("#heroVisual").innerHTML = ps.map(p => `<div class="float-card" style="${colorVars(p)}">${artFor(p)}${p.image && safeUrl(p.image) ? `<img class="mini-icon" src="${esc(safeUrl(p.image))}" alt="">` : ""}<b>${esc(L(p.name))}</b><small>${esc(L(p.category))}</small></div>`).join("");
  $("#statCount").textContent = cfg.products.length;
}
function renderFilters() {
  const plats = [...new Set(cfg.products.flatMap(platforms))];
  if (!["all", ...plats].includes(filter)) filter = "all";
  $("#filters").innerHTML = ["all", ...plats].map(f => `<button class="chip ${f === filter ? "active" : ""}" data-filter="${esc(f)}">${f === "all" ? t("all") : esc(f)}</button>`).join("");
}
function renderProducts() {
  const list = cfg.products.filter(p => filter === "all" || platforms(p).includes(filter));
  $("#products").innerHTML = list.map(p => `
    <article class="pcard" style="${colorVars(p)}" data-id="${esc(p.id)}" tabindex="0">
      <div class="art">${artFor(p)}<span class="badge ${isReleased(p) ? "ok" : ""} ${isNew(p) ? "new" : ""}">${isNew(p) ? "★ " + t("newVersion") : isReleased(p) ? "● " + t("released") : t("comingSoon")}</span>
        <button class="edit-fab" data-edit="${esc(p.id)}">✏️ ${t("edit")}</button>${iconHtml(p)}</div>
      <div class="pbody">
        <div class="pcat">${esc(L(p.category))} · ${esc(platforms(p).join(" + "))}</div>
        <h3>${esc(L(p.name))}</h3>${reviews.badge(p.id)}
        <div class="ptag">${esc(L(p.tagline))}</div>
        <p class="desc">${esc(L(p.description))}</p>
        ${shotStrip(p)}
        <div class="fchips">${(L(p.features) || []).slice(0, 4).map(f => `<span>${esc(f)}</span>`).join("")}</div>
        <div class="pfoot"><span class="meta">${companions(p).length ? `<b>${esc(p.platform)}</b> · ` : ""}${p.version ? `${t("version")} <b>${esc(p.version)}</b>` : ""}${p.size ? ` · ${esc(p.size)}` : ""}</span>${dlBtn(p)}</div>${compStrip(p)}
      </div>
    </article>`).join("") + `<button class="add-card" id="addCard">＋ ${t("addProduct")}</button>`;
}
function renderAll() { applyI18n(); applySite(); renderHero(); renderFilters(); renderProducts(); renderPlist(); reviews.render(); }

/* ---------------- detail modal ---------------- */
function openDetail(id) {
  const p = cfg.products.find(x => x.id === id); if (!p) return;
  $("#detailSheet").style.cssText = colorVars(p);
  $("#detailSheet").innerHTML = `
    <button class="icon-btn close" data-close>✕</button>
    <div class="detail-hero"><div class="art">${artFor(p)}</div>
      <div class="info">
        <div class="pcat" style="color:var(--c1)">${esc(L(p.category))}</div>
        <div style="display:flex;align-items:center;gap:12px;margin-top:6px">${iconHtml(p, "app-icon").replace('class="app-icon', 'style="position:static;width:54px;height:54px;border-width:0" class="app-icon')}<h3>${esc(L(p.name))}</h3></div>
        <div class="ptag" style="margin-top:8px">${esc(L(p.tagline))}</div>
        <p style="color:var(--muted);font-size:14px">${esc(L(p.description))}</p>
        <ul class="flist">${(L(p.features) || []).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
        ${reviews.badge(p.id)}
        <div class="detail-actions">${dlBtn(p)}${isReleased(p) ? reviews.writeBtn(p.id) : ""}</div>
      </div></div>
    ${shotBlock(p)}
    <div class="specs">
      <div>${t("platform")}<b>${esc(p.platform || "—")}</b></div><div>${t("version")}<b>${esc(p.version || "—")}</b></div>
      <div>${t("size")}<b>${esc(p.size || "—")}</b></div><div>${t("requirements")}<b>${esc(p.requirements || "—")}</b></div>
    </div>
    ${(p.files || []).length > 1 ? `<div class="files"><h4>${t("allFiles")}</h4>${p.files.map(f => `<div class="file"><span><b>${esc(f.name)}</b><small>${esc(f.size || "")}</small></span><a class="dl" href="${esc(safeUrl(f.url))}">⬇ ${t("download")}</a><code>SHA-256 ${esc(f.sha256 || "")}</code></div>`).join("")}</div>` : ""}
    ${p.sha256 ? `<div class="hash"><b>${t("sha")}</b><br>${esc(p.sha256)}</div>` : ""}
    ${compDetail(p)}
    ${(p.history || [])[0]?.notes ? `<div class="whatsnew"><h4>✨ ${t("whatsNew")} · v${esc(p.history[0].version)}</h4><div class="mdbody">${md(p.history[0].notes)}</div></div>` : ""}
    ${(p.history || []).length > 1 ? `<div class="changelog"><h4>${t("changelog")}</h4>${p.history.slice(1, 9).map(h => `<div class="ver"><b>v${esc(h.version)}</b><span>${esc((h.date || "").slice(0, 10))}</span>${h.url ? `<a href="${esc(safeUrl(h.url))}">${t("download")}</a>` : ""}<div class="mdbody">${md(h.notes)}</div></div>`).join("")}</div>` : ""}`;
  openModal("#detailModal");
}

/* ---------------- modal helpers ---------------- */
function openModal(sel) { $(sel).classList.add("open"); }
function closeModals() { $$(".modal.open").forEach(m => m.classList.remove("open")); }
document.addEventListener("click", e => {
  if (e.target.closest("[data-close]") || e.target.classList.contains("modal")) closeModals();
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModals(); closeDrawer(); } });

function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2200); }

/* ---------------- theme / motion ---------------- */
const PRESETS = [["#6366f1", "#06b6d4"], ["#10b981", "#06b6d4"], ["#f97316", "#f43f5e"], ["#8b5cf6", "#ec4899"], ["#0ea5e9", "#22c55e"], ["#eab308", "#f97316"]];
function applyTheme() {
  const ap = A();
  const real = ap.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : ap.theme;
  const root = document.documentElement;
  root.dataset.theme = real;
  root.style.setProperty("--brand1", ap.accent1); root.style.setProperty("--brand2", ap.accent2);
  document.body.classList.toggle("no-orbs", !ap.orbs);
  document.body.classList.toggle("no-motion", !ap.motion);
  document.body.classList.toggle("no-glow", !ap.glow);
  document.body.dataset.icon = ap.iconSize;
  $$("[data-theme-set]").forEach(b => b.classList.toggle("active", b.dataset.themeSet === ap.theme));
  $$("[data-icon-set]").forEach(b => b.classList.toggle("active", b.dataset.iconSet === ap.iconSize));
  const c1 = $("#acc1"), c2 = $("#acc2"); if (c1) { c1.value = ap.accent1; c2.value = ap.accent2; }
  $("#fxOrbs").checked = ap.orbs; $("#fxMotion").checked = ap.motion; $("#fxGlow").checked = ap.glow;
  $("#presets").innerHTML = PRESETS.map(([x, y]) => `<button class="preset ${x === ap.accent1 && y === ap.accent2 ? "active" : ""}" data-preset="${x},${y}" style="background:linear-gradient(135deg,${x},${y})" aria-label="${x} ${y}"></button>`).join("");
}
function setLook(patch) { cfg.site.appearance = Object.assign(A(), patch); saveDraft(); applyTheme(); }

/* ---------------- drawer ---------------- */
function openDrawer(pane) {
  $("#drawer").classList.add("open");
  if (pane) switchPane(pane);
}
function closeDrawer() { $("#drawer").classList.remove("open"); }
function switchPane(id) {
  $$(".tab").forEach(b => b.classList.toggle("active", b.dataset.pane === id));
  $$(".pane").forEach(p => p.classList.toggle("active", p.id === id));
}
function refreshOwnerUI() {
  const gl = $("#ghUpload"); if (gl) { gl.href = repo() ? `https://github.com/${repo()}/upload/main/assets/js` : "#"; gl.hidden = !repo(); }
  const gr = $("#ghReleases"); if (gr) { gr.href = repo() ? `https://github.com/${repo()}/releases` : "#"; gr.hidden = !repo(); }
  $$(".owner-only").forEach(el => el.hidden = !isOwner);
  $$(".visitor-only").forEach(el => el.hidden = isOwner);
  document.body.classList.toggle("edit-mode", isOwner && document.body.dataset.editing !== "0");
  if (!isOwner && !$("#paneView").classList.contains("active")) switchPane("paneView");
  const s = cfg.site; $("#sName").value = s.name; $("#sLogo").value = s.logoText; $("#sEmail").value = s.email; $("#sLang").value = s.defaultLanguage;
  const ab = s.about || {}; $("#aTitle").value = (ab.title || {})[lang] || ""; $("#aStory").value = (ab.story || {})[lang] || ""; $("#aMission").value = (ab.mission || {})[lang] || "";
  $("#ghToken").value = localStorage.getItem(LS.token) ? "••••••••••••" : "";
  updateOwnerBtn(); updatePubState();
}
function updateOwnerBtn() {
  const b = $("#ownerBtn"); if (!b) return;
  b.classList.toggle("logged", isOwner);
  b.querySelector("span").textContent = isOwner ? t("ownerLogged") : t("ownerLogin");
  b.querySelector("b").textContent = isOwner ? "✏️" : "👤";
}
function renderPlist() {
  $("#plist").innerHTML = cfg.products.map((p, i) => `
    <div class="pitem" style="${colorVars(p)}"><span class="sw"></span>
      <div class="grow"><b>${esc(L(p.name))}</b><small>${esc(p.platform)} · ${isReleased(p) ? t("released") : t("comingSoon")}</small></div>
      <button data-move="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""}>↑</button><button data-move="${i}" data-dir="1" ${i === cfg.products.length - 1 ? "disabled" : ""}>↓</button>
      <button data-edit="${esc(p.id)}">${t("edit")}</button>${repo() ? `<a class="pub" href="${esc(newReleaseUrl(p))}" target="_blank" rel="noopener" title="${t("publishNew")}">⬆</a>` : ""}</div>${companions(p).map(c => `
    <div class="pitem sub" style="${colorVars(p)}"><span class="sw"></span><div class="grow"><b>${esc(L(c.name))}</b><small>${esc(c.platform)}${c.version ? ` · ${esc(c.version)}` : ""}</small></div>
      ${repo() ? `<a class="pub" href="${esc(newReleaseUrl(c))}" target="_blank" rel="noopener" title="${t("publishNew")}">⬆</a>` : ""}</div>`).join("")}`).join("");
}

/* ---------------- login ---------------- */
let setupMode = false;
function openLogin() {
  setupMode = !ownerHash();
  $("#loginTitle").textContent = t(setupMode ? "setupTitle" : "loginTitle");
  $("#loginSub").textContent = t(setupMode ? "setupSub" : "loginSub");
  $("#pw2wrap").hidden = !setupMode; $("#pw2").required = setupMode;
  $("#pw1").autocomplete = setupMode ? "new-password" : "current-password";
  $("#pw1").value = $("#pw2").value = ""; $("#loginErr").textContent = "";
  openModal("#loginModal"); setTimeout(() => $("#ownerEmail").focus(), 50);
}
$("#loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const pw = $("#pw1").value, em = $("#ownerEmail").value.trim().toLowerCase();
  if (cfg.owner?.emailHash && sha256(em) !== cfg.owner.emailHash) return $("#loginErr").textContent = t("errEmail");
  if (pw.length < 6) return $("#loginErr").textContent = t("errShort");
  if (setupMode) {
    if (pw !== $("#pw2").value) return $("#loginErr").textContent = t("errMatch");
    localStorage.setItem(LS.hash, hashPw(pw));
  } else if (hashPw(pw) !== ownerHash()) { return $("#loginErr").textContent = t("errPw"); }
  isOwner = true; sessionStorage.setItem("ctx-owner", "1"); document.body.dataset.editing = "1";
  closeModals(); refreshOwnerUI(); openDrawer("paneProducts"); toast(t("loggedIn"));
});
$("#ownerBtn").addEventListener("click", () => {
  if (!isOwner) return openLogin();
  document.body.dataset.editing = "1"; refreshOwnerUI(); openDrawer("paneProducts");
});
$("#logoutBtn").addEventListener("click", () => {
  isOwner = false; sessionStorage.removeItem("ctx-owner"); reviews.signOut(); refreshOwnerUI(); closeDrawer(); toast(t("loggedOut"));
});
$("#exitEdit").addEventListener("click", () => { document.body.dataset.editing = "0"; refreshOwnerUI(); closeDrawer(); });
$("#savePw").addEventListener("click", () => {
  const a = $("#npw1").value, b = $("#npw2").value;
  if (a.length < 6) return $("#pwErr").textContent = t("errShort");
  if (a !== b) return $("#pwErr").textContent = t("errMatch");
  const h = hashPw(a); localStorage.setItem(LS.hash, h); cfg.owner = { ...(cfg.owner || {}), passwordHash: h }; saveDraft();
  $("#npw1").value = $("#npw2").value = ""; $("#pwErr").textContent = ""; toast(t("saved"));
});

/* ---------------- site settings ---------------- */
$("#saveSite").addEventListener("click", () => {
  Object.assign(cfg.site, { name: $("#sName").value.trim() || "CTX Management", logoText: $("#sLogo").value.trim() || "CTX", email: $("#sEmail").value.trim(), defaultLanguage: $("#sLang").value });
  const ab = cfg.site.about = cfg.site.about || {};
  [["title", "#aTitle"], ["story", "#aStory"], ["mission", "#aMission"]].forEach(([k, id]) => { ab[k] = ab[k] || {}; ab[k][lang] = $(id).value.trim(); });
  saveDraft(); applySite(); toast(t("saved"));
});

/* ---------------- product editor ---------------- */
let editId = null, editLang = lang, editImage = "";
function openEditor(id) {
  if (!isOwner) return;
  editId = id; editLang = lang;
  const p = id ? cfg.products.find(x => x.id === id) : null;
  editImage = p?.image || "";
  drawEditor(p || { kind: "generic", color1: "#6366f1", color2: "#06b6d4", platform: "Windows", status: "soon", name: {}, category: {}, tagline: {}, description: {}, features: {} });
  openModal("#editModal");
}
function drawEditor(p) {
  const v = o => esc((o || {})[editLang] || "");
  const feats = ((p.features || {})[editLang] || []).join("\n");
  $("#editForm").innerHTML = `
    <h3>${t(editId ? "editTitle" : "newTitle")}</h3>
    <label class="f">${t("editingLang")}</label>
    <div class="seg" id="editLangSeg">${LANGS.map(l => `<button type="button" data-elang="${l}" class="${l === editLang ? "active" : ""}">${{ zh: "中文", en: "English", th: "ไทย", lo: "ລາວ" }[l]}</button>`).join("")}</div>
    <div class="row2"><div><label class="f">${t("fName")}</label><input class="in" name="name" value="${v(p.name)}" required></div>
      <div><label class="f">${t("fCategory")}</label><input class="in" name="category" value="${v(p.category)}"></div></div>
    <label class="f">${t("fTagline")}</label><input class="in" name="tagline" value="${v(p.tagline)}">
    <label class="f">${t("fDesc")}</label><textarea class="in" name="description">${v(p.description)}</textarea>
    <label class="f">${t("fFeatures")}</label><textarea class="in" name="features">${esc(feats)}</textarea>
    <div class="row3"><div><label class="f">${t("fKind")}</label><select class="in" name="kind">${["finance", "inventory", "restaurant", "generic"].map(k => `<option value="${k}" ${p.kind === k ? "selected" : ""}>${t("k" + k[0].toUpperCase() + k.slice(1))}</option>`).join("")}</select></div>
      <div><label class="f">${t("fColor1")}</label><input class="in" type="color" name="color1" value="${esc(p.color1)}"></div>
      <div><label class="f">${t("fColor2")}</label><input class="in" type="color" name="color2" value="${esc(p.color2)}"></div></div>
    <label class="f">${t("fPhoto")}</label><input class="in" name="photo" value="${esc(p.photo || "")}" placeholder="https://images.unsplash.com/...">
    <label class="f">${t("fImage")}</label>
    <div style="display:flex;gap:8px"><input class="in" name="image" value="${esc(editImage.startsWith("data:") ? "(uploaded)" : editImage)}"><label class="sbtn" style="white-space:nowrap;cursor:pointer">${t("fUpload")}<input type="file" accept="image/*" id="imgUpload" hidden></label></div>
    <div class="row3"><div><label class="f">${t("fPlatform")}</label><input class="in" name="platform" value="${esc(p.platform)}" list="plats"><datalist id="plats"><option>Android</option><option>Windows</option><option>iOS</option><option>macOS</option><option>Web</option></datalist></div>
      <div><label class="f">${t("fVersion")}</label><input class="in" name="version" value="${esc(p.version)}"></div>
      <div><label class="f">${t("fSize")}</label><input class="in" name="size" value="${esc(p.size)}"></div></div>
    <div class="row2"><div><label class="f">${t("fStatus")}</label><select class="in" name="status"><option value="released" ${p.status === "released" ? "selected" : ""}>${t("released")}</option><option value="soon" ${p.status !== "released" ? "selected" : ""}>${t("comingSoon")}</option></select></div>
      <div><label class="f">${t("fReq")}</label><input class="in" name="requirements" value="${esc(p.requirements)}"></div></div>
    <label class="f">${t("fUrl")}</label><input class="in" name="downloadUrl" value="${esc(p.downloadUrl)}" placeholder="downloads/app.apk  /  https://...">
    <label class="f">${t("fSha")}</label><input class="in" name="sha256" value="${esc(p.sha256)}" style="font-family:ui-monospace,monospace;font-size:12px">
    <div class="err" id="editErr"></div>
    <div class="formbtns" style="justify-content:space-between">
      <span style="display:flex;gap:10px">${editId ? `<button type="button" class="sbtn danger" id="delProduct">${t("del")}</button>` : ""}${editId && repo() ? `<a class="sbtn" href="${esc(newReleaseUrl(p))}" target="_blank" rel="noopener">⬆ ${t("publishNew")}</a>` : ""}</span>
      <span style="display:flex;gap:10px"><button type="button" class="sbtn" data-close>${t("cancel")}</button><button type="submit" class="sbtn pri">${t("save")}</button></span>
    </div>`;
}
function readEditor(base) {
  const f = $("#editForm"), g = n => f.elements[n]?.value ?? "";
  const p = clone(base);
  ["name", "category", "tagline", "description"].forEach(k => { p[k] = p[k] || {}; p[k][editLang] = g(k).trim(); });
  p.features = p.features || {}; p.features[editLang] = g("features").split("\n").map(s => s.trim()).filter(Boolean);
  ["photo", "kind", "color1", "color2", "platform", "version", "size", "status", "requirements", "downloadUrl", "sha256"].forEach(k => p[k] = g(k).trim());
  const img = g("image").trim(); p.image = img === "(uploaded)" ? editImage : img;
  return p;
}
let draftEdit = null;
$("#editForm").addEventListener("click", e => {
  const lb = e.target.closest("[data-elang]");
  if (lb) { draftEdit = readEditor(draftEdit || cfg.products.find(x => x.id === editId) || {}); editLang = lb.dataset.elang; drawEditor(draftEdit); return; }
  if (e.target.id === "delProduct") {
    if (!confirm(t("confirmDelete"))) return;
    cfg.products = cfg.products.filter(x => x.id !== editId); saveDraft(); closeModals(); draftEdit = null; renderAll(); toast(t("saved"));
  }
});
$("#editForm").addEventListener("change", e => {
  if (e.target.id !== "imgUpload") return;
  const file = e.target.files[0]; if (!file) return;
  if (file.size > 300 * 1024) return $("#editErr").textContent = t("imgTooBig");
  const rd = new FileReader(); rd.onload = () => { editImage = rd.result; $("#editForm").elements.image.value = "(uploaded)"; }; rd.readAsDataURL(file);
});
$("#editForm").addEventListener("submit", e => {
  e.preventDefault();
  const base = draftEdit || cfg.products.find(x => x.id === editId) || {};
  const p = readEditor(base);
  if (!editId) {
    const slug = (p.name[editLang] || "app").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "app";
    p.id = slug + "-" + Date.now().toString(36);
    cfg.products.push(p);
  } else { p.id = editId; cfg.products = cfg.products.map(x => x.id === editId ? p : x); }
  draftEdit = null; saveDraft(); closeModals(); renderAll(); toast(t("saved"));
});
$("#editModal").addEventListener("click", e => { if (e.target.closest("[data-close]") || e.target.id === "editModal") draftEdit = null; });

/* ---------------- publish ---------------- */
function configJs() {
  const out = clone(cfg); out.owner = { emailHash: cfg.owner?.emailHash || "", passwordHash: ownerHash() };
  out.updatedAt = cfg.updatedAt || new Date().toISOString();
  out.products.forEach(p => { delete p.history; delete p.files; delete p.releaseDate; });
  return "/*\n * CTX Management 网站内容配置（由设置模式发布 " + out.updatedAt.slice(0, 10) + "）\n * 业主在网站「登记 → 设置 → 发布」修改后会自动更新这个文件。\n */\nwindow.SITE_CONFIG = " + JSON.stringify(out, null, 2) + ";\n";
}
function updatePubState() {
  const el = $("#pubState"); if (!el) return;
  const d = hasDraft();
  el.className = "pubstate " + (d ? "warn" : "ok");
  el.textContent = d ? t("unpublished") : t("allPublished");
  const bb = $("#bannerPublish"); if (bb) bb.hidden = !d;
}
async function publishAll() {
  const token = localStorage.getItem(LS.token);
  if (!repo()) return toast("✕ repo");
  if (!token) { openDrawer("panePublish"); $("#tokenBox").open = true; return toast(t("needToken")); }
  const btns = [$("#publishBtn"), $("#bannerPublish")]; btns.forEach(b => b && (b.disabled = true));
  toast(t("publishing"));
  try {
    if (!cfg.updatedAt) cfg.updatedAt = new Date().toISOString();
    const url = `https://api.github.com/repos/${repo()}/contents/assets/js/site-config.js`;
    const h = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };
    const cur = await fetch(url + "?ref=main", { headers: h, cache: "no-store" });
    if (!cur.ok) throw new Error(cur.status === 401 ? t("badToken") : "GET " + cur.status);
    const { sha } = await cur.json();
    const bytes = new TextEncoder().encode(configJs()); let bin = ""; bytes.forEach(x => bin += String.fromCharCode(x));
    const put = await fetch(url, { method: "PUT", headers: h, body: JSON.stringify({ message: "Update site settings from owner panel", content: btoa(bin), sha, branch: "main" }) });
    if (!put.ok) throw new Error(put.status === 401 || put.status === 403 ? t("badToken") : "PUT " + put.status);
    localStorage.removeItem(LS.draft); updatePubState(); toast(t("published"));
  } catch (e) { toast("✕ " + t("publishFail") + " " + (e.message || "")); }
  finally { btns.forEach(b => b && (b.disabled = false)); }
}
$("#publishBtn").addEventListener("click", publishAll);
$("#bannerPublish").addEventListener("click", publishAll);
$("#saveToken").addEventListener("click", () => {
  const v = $("#ghToken").value.trim(); if (!v || v.startsWith("•")) return;
  localStorage.setItem(LS.token, v); $("#ghToken").value = "••••••••••••"; toast(t("tokenSaved"));
});
$("#exportCfg").addEventListener("click", () => {
  const js = configJs();
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([js], { type: "text/javascript" })); a.download = "site-config.js"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast(t("exported"));
});
$("#importCfg").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  file.text().then(txt => {
    const json = txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1);
    const c = JSON.parse(json); if (!c.products || !c.site) throw 0;
    c.site.reviews = c.site.reviews || published.site.reviews;
    cfg = c; saveDraft(); renderAll(); refreshOwnerUI(); toast(t("imported"));
  }).catch(() => toast("✕")); e.target.value = "";
});
$("#resetCfg").addEventListener("click", () => {
  if (!confirm(t("confirmReset"))) return;
  localStorage.removeItem(LS.draft); cfg = clone(published); applyTheme(); renderAll(); refreshOwnerUI(); loadUpdates(); toast(t("resetDone"));
});

/* ---------------- events ---------------- */
$("#products").addEventListener("click", e => {
  if (e.target.closest("[data-stop]")) return;
  const ed = e.target.closest("[data-edit]"); if (ed) { e.stopPropagation(); return openEditor(ed.dataset.edit); }
  if (e.target.closest("#addCard")) return openEditor(null);
  const c = e.target.closest(".pcard"); if (c) openDetail(c.dataset.id);
});
$("#products").addEventListener("keydown", e => { if (e.target.closest("[data-stop]")) return; const c = e.target.closest(".pcard"); if (c && e.key === "Enter") openDetail(c.dataset.id); });
$("#filters").addEventListener("click", e => { const b = e.target.closest("[data-filter]"); if (b) { filter = b.dataset.filter; renderFilters(); renderProducts(); } });
$("#plist").addEventListener("click", e => {
  const ed = e.target.closest("[data-edit]"); if (ed) return openEditor(ed.dataset.edit);
  const mv = e.target.closest("[data-move]"); if (mv) {
    const i = +mv.dataset.move, j = i + +mv.dataset.dir; [cfg.products[i], cfg.products[j]] = [cfg.products[j], cfg.products[i]];
    saveDraft(); renderAll();
  }
});
$("#addProduct").addEventListener("click", () => openEditor(null));
$("#settingsBtn").addEventListener("click", () => openDrawer("paneView"));
$("#drawerClose").addEventListener("click", closeDrawer);
$("#tabs").addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) switchPane(b.dataset.pane); });
const setLang = l => { lang = l; localStorage.setItem(LS.lang, l); renderAll(); };
$("#language").addEventListener("change", e => setLang(e.target.value));
$("#langSeg").addEventListener("click", e => { const b = e.target.closest("[data-lang-set]"); if (b) setLang(b.dataset.langSet); });
$("#themeSeg").addEventListener("click", e => { const b = e.target.closest("[data-theme-set]"); if (b) setLook({ theme: b.dataset.themeSet }); });
$("#iconSeg").addEventListener("click", e => { const b = e.target.closest("[data-icon-set]"); if (b) setLook({ iconSize: b.dataset.iconSet }); });
$("#presets").addEventListener("click", e => { const b = e.target.closest("[data-preset]"); if (b) { const [x, y] = b.dataset.preset.split(","); setLook({ accent1: x, accent2: y }); } });
$("#acc1").addEventListener("input", e => setLook({ accent1: e.target.value }));
$("#acc2").addEventListener("input", e => setLook({ accent2: e.target.value }));
$("#fxOrbs").addEventListener("change", e => setLook({ orbs: e.target.checked }));
$("#fxMotion").addEventListener("change", e => setLook({ motion: e.target.checked }));
$("#fxGlow").addEventListener("change", e => setLook({ glow: e.target.checked }));
matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", applyTheme);

/* ---------------- release manifests (updates/<id>.json, written by GitHub Actions) ---------------- */
async function loadUpdates() {
  if (!/^https?:/.test(location.protocol)) return;
  await Promise.all([...cfg.products, ...Object.values(COMPANIONS).flat()].map(async p => {
    try {
      const r = await fetch(`updates/${encodeURIComponent(p.id)}.json`, { cache: "no-cache" });
      if (!r.ok) return;
      const u = await r.json(); if (!u.version || !u.url) return;
      Object.assign(p, { version: u.version, downloadUrl: u.url, status: "released", releaseDate: u.date || "", history: u.history || [], files: u.files || [] });
      if (u.size) p.size = u.size;
      if (u.sha256) p.sha256 = u.sha256;
      if (u.icon) p.image = u.icon;
    } catch (e) {}
  }));
  renderAll();
}

/* Always read the newest published settings (avoids stale browser cache after the owner publishes). */
async function loadFreshConfig() {
  if (!/^https?:/.test(location.protocol)) return;
  try {
    const txt = await fetch("assets/js/site-config.js", { cache: "no-cache" }).then(r => r.ok ? r.text() : "");
    const c = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
    if (c && c.products && stamp(c) > stamp(published)) {
      Object.keys(published).forEach(k => delete published[k]); Object.assign(published, c);
      if (!hasDraft() || stamp(c) >= stamp(cfg)) { cfg = pickConfig(published); applyTheme(); renderAll(); refreshOwnerUI(); }
    }
  } catch (e) {}
}

const reviews = window.CTXReviews.init({
  cfg: () => cfg, lang: () => lang, t, L, esc, toast, openModal, closeModals, colorVars, iconHtml, isReleased,
  refresh: () => { renderProducts(); reviews.render(); },
});
applyTheme(); renderAll(); refreshOwnerUI();
loadFreshConfig().then(loadUpdates);
})();

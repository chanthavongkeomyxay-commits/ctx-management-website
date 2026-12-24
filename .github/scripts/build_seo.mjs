/* Builds the search-engine version of the site at deploy time (nothing here is committed):
 *   index.html, en/ th/ lo/            home page per language, with real text in the HTML
 *   apps/<id>/, <lang>/apps/<id>/      one page per app and language
 *   sitemap.xml, robots.txt
 * Content comes from site-config.js, i18n.js and updates/*.json, so it follows the owner's edits.
 * Usage: SITE_URL=https://... node .github/scripts/build_seo.mjs   (run from the site root)
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const read = f => fs.readFileSync(f, "utf8");
const ctx = vm.createContext({ window: {} });
for (const f of ["assets/js/site-config.js", "assets/js/companions.js", "assets/js/screenshots.js", "assets/js/i18n.js"]) vm.runInContext(read(f), ctx);
const { SITE_CONFIG: cfg, CTX_COMPANIONS: COMPANIONS = {}, CTX_SCREENSHOTS: SHOTS = {}, I18N } = ctx.window;
const site = cfg.site;

const SITE = (process.env.SITE_URL || "https://chanthavongkeomyxay-commits.github.io/ctx-management-website")
  .replace(/^http:/, "https:").replace(/\/+$/, "") + "/";
const LANGS = { zh: "zh-CN", en: "en", th: "th", lo: "lo" };
const LABEL = { zh: "中文", en: "English", th: "ไทย", lo: "ລາວ" };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const t = (l, k) => I18N[l]?.[k] || I18N.zh[k] || "";
const L = (o, l) => (o && typeof o === "object" ? o[l] || o.zh || o.en || "" : o || "");
const list = (o, l) => { const v = L(o, l); return Array.isArray(v) ? v : []; };
const safeUrl = u => (/^(https?:\/\/|[\w.-]+\/)/i.test(u || "") ? u : "");
const abs = u => new URL(u, SITE).href;
// "<" is escaped so that text from the config can never close the script element.
const jsonLd = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

const withRelease = p => {
  const f = `updates/${p.id}.json`;
  if (!fs.existsSync(f)) return p;
  const u = JSON.parse(read(f));
  if (!u.version || !u.url) return p;
  return { ...p, version: u.version, downloadUrl: u.url, size: u.size || p.size, sha256: u.sha256 || p.sha256, image: u.icon || p.image };
};
const products = cfg.products.filter(p => /^[a-z0-9][a-z0-9-]*$/.test(p.id)).map(withRelease)
  .map(p => ({ ...p, companions: (COMPANIONS[p.id] || []).map(withRelease) }));

const homePath = l => (l === "zh" ? "" : `${l}/`);
const appPath = (l, p) => `${homePath(l)}apps/${p.id}/`;
const icon = p => safeUrl(p.image) || "assets/img/my-money-reset.png";

function head(l, { title, desc, image, pathFor, ld }) {
  const url = SITE + pathFor(l);
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    ...Object.keys(LANGS).map(x => `<link rel="alternate" hreflang="${LANGS[x]}" href="${SITE + pathFor(x)}">`),
    `<link rel="alternate" hreflang="x-default" href="${SITE + pathFor("zh")}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${esc(abs(image))}">`,
    // One code or a list: Google issues a different code per property and account.
    ...[site.googleVerification].flat().filter(Boolean).map(c => `<meta name="google-site-verification" content="${esc(c)}">`),
    jsonLd(ld),
  ].join("\n  ");
}

const langLinks = (l, pathFor) => Object.keys(LANGS).filter(x => x !== l)
  .map(x => `<a href="${pathFor(x) || "./"}" hreflang="${LANGS[x]}" lang="${LANGS[x]}">${LABEL[x]}</a>`).join(" · ");
const appLinks = l => products.map(p => `<a href="${appPath(l, p)}">${esc(L(p.name, l))}</a>`).join(" · ");
const footLinks = (l, pathFor) => `<nav class="wrap foot-links">${appLinks(l)}<br>${langLinks(l, pathFor)}</nav>`;
const publisher = { "@type": "Organization", name: site.name, alternateName: site.aliases || [], url: SITE };

/* ---------- home pages ---------- */
const source = read("index.html");
function homePage(l) {
  const title = `${site.name} | ${t(l, "seoTitle")}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: site.name, alternateName: site.aliases || [], url: SITE, inLanguage: Object.values(LANGS) },
      { ...publisher, logo: abs("assets/img/my-money-reset.png"), description: L(site.about?.mission, l) },
      { "@type": "ItemList", itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: L(p.name, l), url: SITE + appPath(l, p) })) },
    ],
  };
  const cards = products.map(p => `<article class="pcard" style="--c1:${esc(p.color1)};--c2:${esc(p.color2)}"><div class="pbody"><div class="pcat">${esc(L(p.category, l))} · ${esc(p.platform)}</div><h3><a href="${appPath(l, p)}">${esc(L(p.name, l))}</a></h3><p class="desc">${esc(L(p.description, l))}</p></div></article>`).join("");
  const story = L(site.about?.story, l).split(/\n\s*\n/).map(x => `<p>${esc(x.trim())}</p>`).join("");
  // Every replacement must hit: a silent miss would publish a half-translated page.
  const swap = (html, re, to) => { if (!re.test(html)) throw new Error(`index.html: ${re} not found`); return html.replace(re, to); };
  let h = source;
  h = swap(h, /<html lang="[^"]*"/, () => `<html lang="${LANGS[l]}"${l === "zh" ? "" : ` data-page-lang="${l}"`}`);
  h = swap(h, /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, () => head(l, { title, desc: `${site.name}: ${t(l, "seoDesc")}`, image: "assets/img/my-money-reset.png", pathFor: homePath, ld }));
  h = h.replace(/(<[a-z0-9]+\b[^>]*\bdata-i18n="(\w+)"[^>]*>)[^<]*/g, (m, tag, k) => (t(l, k) ? tag + esc(t(l, k)) : m));
  h = swap(h, /<div class="products" id="products"><\/div>/, () => `<div class="products" id="products">${cards}</div>`);
  h = swap(h, /<h2 id="aboutTitle"><\/h2>/, () => `<h2 id="aboutTitle">${esc(L(site.about?.title, l))}</h2>`);
  h = swap(h, /(<div id="aboutStory" class="story">)/, m => m + story);
  h = swap(h, /(<blockquote id="aboutMission">)/, m => m + esc(L(site.about?.mission, l)));
  h = swap(h, /<\/footer>/, () => `${footLinks(l, homePath)}</footer>`);
  if (l !== "zh") {
    // <base> keeps every relative path in app.js working; "#x" links then need the page's own path.
    h = h.replace(/href="#/g, `href="${homePath(l)}#`);
    h = swap(h, /<meta charset="utf-8">/, m => `${m}\n  <base href="../">`);
  }
  return h;
}

/* ---------- app pages ---------- */
function appPage(l, p) {
  const shots = SHOTS[p.id] || [];
  const name = L(p.name, l), category = L(p.category, l), desc = L(p.description, l);
  const pathFor = x => appPath(x, p);
  const aliases = [p, ...p.companions].flatMap(x => x.aliases || []);
  const dl = safeUrl(p.downloadUrl);
  const home = homePath(l) || "./";
  const ld = {
    "@context": "https://schema.org", "@type": "SoftwareApplication",
    name, alternateName: aliases, description: desc, url: SITE + pathFor(l), image: abs(icon(p)),
    operatingSystem: p.requirements || p.platform,
    applicationCategory: { finance: "FinanceApplication", inventory: "BusinessApplication", restaurant: "BusinessApplication" }[p.kind] || "UtilitiesApplication",
    publisher,
    ...(shots.length ? { screenshot: shots.map(s => abs(`${s.src}.webp`)) } : {}),
    ...(dl ? { softwareVersion: p.version, downloadUrl: abs(dl) } : {}),
  };
  const theme = site.appearance?.theme === "light" ? "light" : "dark";
  const specs = [["platform", p.platform], ["version", p.version], ["size", p.size], ["requirements", p.requirements]];
  return `<!doctype html>
<html lang="${LANGS[l]}" data-theme="${theme}">
<head>
  <meta charset="utf-8">
  <base href="${l === "zh" ? "../../" : "../../../"}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${head(l, { title: `${name} – ${category} (${p.platform}) | ${site.name}`, desc: `${name} – ${L(p.tagline, l)} ${desc}`, image: icon(p), pathFor, ld })}
  <link rel="icon" href="${esc(icon(p))}">
  <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<header><div class="wrap nav">
  <a class="brand" href="${home}"><span class="logo">${esc(site.logoText || "CTX")}</span><span>${esc(site.name)}</span></a>
</div></header>
<main class="wrap app-page" style="--c1:${esc(p.color1 || "#6366f1")};--c2:${esc(p.color2 || "#06b6d4")}">
  <img class="app-page-icon" src="${esc(icon(p))}" alt="${esc(name)}" width="96" height="96">
  <div class="pcat">${esc(category)} · ${esc(p.platform)}</div>
  <h1>${esc(name)}</h1>
  <p class="ptag">${esc(L(p.tagline, l))}</p>
  <p class="lead">${esc(desc)}</p>
  <div class="actions">${dl ? `<a class="dl" href="${esc(dl)}">⬇ ${esc(t(l, "download"))}</a>` : `<span class="dl" aria-disabled="true">${esc(t(l, "comingSoon"))}</span>`}
    <a class="btn ghost" href="${home}#software">${esc(t(l, "navProducts"))}</a></div>
  ${shots.length ? `<section class="shots-block"><h2>${esc(t(l, "screenshots"))}</h2><div class="shots">${shots.map(s => `<a href="${esc(s.src)}.webp"${s.wide ? ' class="wide"' : ""}><img src="${esc(s.src)}-small.webp" alt="${esc(L(s.alt, l))}" ${s.wide ? 'width="960" height="540"' : 'width="480" height="853"'} loading="lazy"></a>`).join("")}</div></section>` : ""}
  <ul class="flist">${list(p.features, l).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
  <div class="specs">${specs.map(([k, v]) => `<div>${esc(t(l, k))}<b>${esc(v || "—")}</b></div>`).join("")}</div>
  ${p.companions.map(c => { const cdl = safeUrl(c.downloadUrl); return `<section class="comp-detail">
    <div class="comp"><img class="comp-icon" src="${esc(icon(c))}" alt=""><div class="grow"><h2>${esc(L(c.name, l))}</h2><small>${esc(L(c.tagline, l))}</small></div>${cdl ? `<a class="dl" href="${esc(cdl)}">⬇ ${esc(t(l, "download"))}</a>` : ""}</div>
    <p>${esc(L(c.description, l))}</p>
    <ul class="flist">${list(c.features, l).map(f => `<li>${esc(f)}</li>`).join("")}</ul>
    <p class="comp-note">${esc(L(c.note, l))}</p>
    <div class="specs">${[["platform", c.platform], ["version", c.version], ["size", c.size], ["requirements", c.requirements]].map(([k, v]) => `<div>${esc(t(l, k))}<b>${esc(v || "—")}</b></div>`).join("")}</div>
  </section>`; }).join("")}
  ${aliases.length ? `<p class="aka">${esc(t(l, "akaL"))}: ${esc(aliases.join(", "))}</p>` : ""}
</main>
<footer>${footLinks(l, pathFor)}</footer>
${shots.length ? `<script src="assets/js/gallery.js"></script>\n` : ""}</body>
</html>
`;
}

/* ---------- output: render everything first, so an error leaves the site untouched ---------- */
const out = new Map();
const groups = [homePath, ...products.map(p => l => appPath(l, p))];
for (const l of Object.keys(LANGS)) {
  out.set(`${homePath(l)}index.html`, homePage(l));
  for (const p of products) out.set(`${appPath(l, p)}index.html`, appPage(l, p));
}
out.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${groups.flatMap(f => Object.keys(LANGS).map(l => `<url><loc>${SITE + f(l)}</loc>${Object.keys(LANGS).map(x => `<xhtml:link rel="alternate" hreflang="${LANGS[x]}" href="${SITE + f(x)}"/>`).join("")}</url>`)).join("\n")}
</urlset>
`);
// Crawlers only read robots.txt at the root of a domain, so this one matters once a custom domain is set.
out.set("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
// Browsers keep files for a while. A new address for each changed script or style stops a new page from running an old script.
const stamped = html => html.replace(/(<(?:script|link)\b[^>]*\b(?:src|href)=")(assets\/[\w./-]+\.(?:js|css))"/g,
  (m, tag, f) => `${tag}${f}?v=${createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 10)}"`);
for (const [f, body] of out) if (f.endsWith(".html")) out.set(f, stamped(body));
for (const [f, body] of out) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); }
console.log(`${out.size} files written for ${SITE}`);

// scripts/capture-master.mjs
// Cattura screenshot Playwright + misurazione (nessuna valutazione visiva).
// Uso: node scripts/capture-master.mjs   (richiede `npx vite preview` su BASE_URL)
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8794";
const OUT = join(process.cwd(), ".artifacts/screenshots");
const VIEWPORTS = [
  { id: "320x568", width: 320, height: 568, kind: "phone-portrait" },
  { id: "360x640", width: 360, height: 640, kind: "phone-portrait" },
  { id: "375x667", width: 375, height: 667, kind: "phone-portrait" },
  { id: "390x844", width: 390, height: 844, kind: "phone-portrait" },
  { id: "414x896", width: 414, height: 896, kind: "phone-portrait" },
  { id: "430x932", width: 430, height: 932, kind: "phone-portrait" },
  { id: "568x320", width: 568, height: 320, kind: "phone-landscape" },
  { id: "667x375", width: 667, height: 375, kind: "phone-landscape" },
  { id: "768x1024", width: 768, height: 1024, kind: "tablet-portrait" },
  { id: "834x1194", width: 834, height: 1194, kind: "tablet-portrait" },
  { id: "844x390", width: 844, height: 390, kind: "phone-landscape" },
  { id: "932x430", width: 932, height: 430, kind: "phone-landscape" },
  { id: "1024x768", width: 1024, height: 768, kind: "tablet-landscape" },
  { id: "1194x834", width: 1194, height: 834, kind: "tablet-landscape" },
  { id: "1280x800", width: 1280, height: 800, kind: "desktop" },
  { id: "1440x900", width: 1440, height: 900, kind: "desktop" },
  { id: "1920x1080", width: 1920, height: 1080, kind: "desktop" },
  { id: "2560x1440", width: 2560, height: 1440, kind: "desktop-ultrawide" },
  { id: "640x400", width: 640, height: 400, kind: "zoom200-layout-equivalent" },
];
const MAIN_VIEWPORTS = ["375x667", "1440x900"];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const browserErrors = [];

// ---------------------------------------------------------------- misura
function collectMetrics(label) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const round = (n) => Math.round(n * 10) / 10;
  const parseColor = (str) => {
    if (!str || str === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
    const m = /rgba?\(([^)]+)\)/.exec(str);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (p.length < 3 || p.some((v) => Number.isNaN(v))) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const luminance = (c) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const contrast = (a, b) => {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  };
  const blend = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const className = (el) => (typeof el.className === "string" ? el.className : "");
  const sel = (el) => {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? "#" + el.id : "";
    const cls = className(el).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((c) => "." + c).join("");
    return tag + id + cls;
  };
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: round(r.x), y: round(r.y), w: round(r.width), h: round(r.height), right: round(r.right), bottom: round(r.bottom) };
  };
  const displayOf = (el) => (el ? getComputedStyle(el).display : null);
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility !== "visible" || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const effectiveBg = (el) => {
    const chain = [];
    let node = el;
    while (node) { chain.push(node); node = node.parentElement; }
    let bg = { r: 250, g: 247, b: 244, a: 1 };
    let uncertain = false;
    const gradientAncestors = [];
    for (let i = chain.length - 1; i >= 0; i -= 1) {
      const s = getComputedStyle(chain[i]);
      if (s.backgroundImage && s.backgroundImage !== "none") {
        uncertain = true;
        gradientAncestors.push(sel(chain[i]));
      }
      const c = parseColor(s.backgroundColor);
      if (c && c.a > 0) bg = blend(c, bg);
    }
    return { bg, uncertain, gradientAncestors };
  };
  const isVisible = (el) => visible(el);
  const rootStyle = getComputedStyle(document.documentElement);
  const app = document.querySelector(".app") || document.querySelector(".detail") || document.querySelector(".info-page");

  // overflow orizzontale
  const vwTol = vw + 0.5;
  const overflowing = [];
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility !== "visible") continue;
    if (r.right > vwTol || r.left < -0.5) {
      overflowing.push({ sel: sel(el), left: round(r.left), right: round(r.right), w: round(r.width) });
    }
  }
  const overflow = {
    viewportW: vw,
    docScrollWidth: document.documentElement.scrollWidth,
    docClientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    appScrollWidth: app ? app.scrollWidth : null,
    hasHorizontalScroll: document.documentElement.scrollWidth > vw + 0.5,
    offenders: overflowing.slice(0, 15),
    offenderCount: overflowing.length,
  };

  // tap target
  const targetSelectors = "button, a[href], input, select, textarea, [role=\"button\"], [role=\"link\"], summary";
  const smallTargets = [];
  let targetCount = 0;
  let knownExceptions = 0;
  const seenTargets = new Set();
  for (const el of document.querySelectorAll(targetSelectors)) {
    if (!isVisible(el)) continue;
    if (el.closest(".sr-only")) continue;
    targetCount += 1;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const isMapLibre = Boolean(el.closest(".maplibregl-ctrl"));
    const item = {
      sel: sel(el),
      w: round(r.width),
      h: round(r.height),
      label: (el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.textContent || "").trim().slice(0, 42),
      knownException: isMapLibre,
    };
    const key = item.sel + "|" + item.w + "x" + item.h;
    if (seenTargets.has(key)) continue;
    seenTargets.add(key);
    if (isMapLibre) { knownExceptions += 1; continue; }
    if (r.width < 44 || r.height < 44) smallTargets.push(item);
  }
  const targets = { total: targetCount, knownExceptions, below44: smallTargets.slice(0, 25), below44Count: smallTargets.length };

  // testo: dimensioni, line-height, contrasto
  const textEls = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("script, style, noscript, svg")) continue;
    const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!hasText) continue;
    if (!isVisible(el)) continue;
    textEls.push(el);
  }
  const minFont = { size: Infinity, sel: null, text: "" };
  const under12 = [];
  let minLineRatio = Infinity;
  let minLineSel = null;
  const lineUnder120 = [];
  const violations = [];
  let uncertainCount = 0;
  const pills = [];
  for (const el of textEls) {
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const text = (el.textContent || "").trim().slice(0, 60);
    if (fs < minFont.size) { minFont.size = fs; minFont.sel = sel(el); minFont.text = text; }
    if (fs < 12) under12.push({ sel: sel(el), size: round(fs), text });
    const lh = parseFloat(cs.lineHeight);
    if (Number.isFinite(lh) && fs > 0) {
      const ratio = lh / fs;
      if (ratio < minLineRatio) { minLineRatio = ratio; minLineSel = sel(el); }
      if (ratio < 1.2) lineUnder120.push({ sel: sel(el), ratio: round(ratio), size: round(fs) });
    }
    if (className(el).includes("pill")) {
      const bgInfo = effectiveBg(el);
      const fg = parseColor(cs.color);
      if (fg) pills.push({ sel: sel(el), fg: cs.color, bg: cs.backgroundColor, ratio: round(contrast(fg, bgInfo.bg)) });
    }
    const fg = parseColor(cs.color);
    if (!fg || fg.a === 0) continue;
    const bgInfo = effectiveBg(el);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = fs >= 24 || (fs >= 18.66 && weight >= 700);
    const ratio = contrast(fg, bgInfo.bg);
    const needs = large ? 3 : 4.5;
    if (bgInfo.uncertain) { uncertainCount += 1; continue; }
    if (ratio < needs) violations.push({ sel: sel(el), ratio: round(ratio), color: cs.color, bg: "rgb(" + [bgInfo.bg.r, bgInfo.bg.g, bgInfo.bg.b].map((v) => Math.round(v)).join(",") + ")", large, text });
  }
  const uniqViolations = [];
  const seenViol = new Set();
  for (const v of violations.sort((a, b) => a.ratio - b.ratio)) {
    if (seenViol.has(v.sel)) continue;
    seenViol.add(v.sel);
    uniqViolations.push(v);
  }
  const text = {
    checkedElements: textEls.length,
    minFontSize: minFont.size === Infinity ? null : round(minFont.size),
    minFontSel: minFont.sel,
    under12Count: under12.length,
    under12: under12.slice(0, 20),
    minLineRatio: minLineRatio === Infinity ? null : round(minLineRatio),
    minLineSel,
    lineUnder120Count: lineUnder120.length,
  };
  const contrastMetrics = { checked: textEls.length - uncertainCount, uncertain: uncertainCount, violationsCount: uniqViolations.length, violations: uniqViolations.slice(0, 20), pills };

  // geometria
  const geometrySelectors = ["#map", ".appbar", ".map-status", ".map-controls", "#map .maplibregl-ctrl-top-right", "#map .maplibregl-ctrl-group", ".sheet", ".tabbar", ".detail", ".detail-head", ".lightbox", ".info-page", ".panel", ".hero"];
  const geometry = {};
  for (const s of geometrySelectors) {
    const el = document.querySelector(s);
    const r = rect(el);
    geometry[s] = r ? { ...r, display: displayOf(el), zIndex: getComputedStyle(el).zIndex } : null;
  }
  geometry.sheetVar = rootStyle.getPropertyValue("--sheet-h").trim() || null;
  geometry.safeTopVar = rootStyle.getPropertyValue("--safe-t").trim();
  geometry.safeBottomVar = rootStyle.getPropertyValue("--safe-b").trim();

  // sovrapposizioni: elemento in cima al centro del controllo
  const centerCheck = [];
  const checkSel = [".maplibregl-ctrl-group button", ".map-controls .icon-btn", ".tabbar .tab", ".sheet .chip", ".sheet-grip", ".appbar .search input", ".map-status"];
  for (const s of checkSel) {
    for (const el of document.querySelectorAll(s)) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (cx < 0 || cy < 0 || cx > vw || cy > vh) continue;
      const top = document.elementFromPoint(cx, cy);
      const ok = Boolean(top && (el === top || el.contains(top) || top.contains(el)));
      centerCheck.push({ target: s, label: (el.getAttribute("aria-label") || "").slice(0, 32), ok, top: top ? sel(top) : null });
    }
  }
  const blocked = centerCheck.filter((c) => !c.ok);

  const intersect = (a, b) => {
    if (!a || !b) return null;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0.5 && h > 0.5 ? { w: round(w), h: round(h) } : null;
  };
  const pairs = [
    [".map-controls", ".sheet"],
    [".appbar", ".map-status"],
    ["#map .maplibregl-ctrl-group", ".sheet"],
    [".tabbar", ".sheet"],
    [".map-status", "#map .maplibregl-ctrl-group"],
    [".map-controls", "#map .maplibregl-ctrl-group"],
  ];
  const intersections = [];
  for (const [a, b] of pairs) {
    const ra = document.querySelector(a);
    const rb = document.querySelector(b);
    const i = ra && rb ? intersect(ra.getBoundingClientRect(), rb.getBoundingClientRect()) : null;
    if (i) intersections.push({ a, b, ...i });
  }

  // env() / safe-area e meta viewport
  let envRules = 0;
  const envRuleTexts = [];
  const walkRules = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules) { walkRules(rule.cssRules); continue; }
      const t = rule.cssText || "";
      if (t.includes("env(safe-area")) { envRules += 1; if (envRuleTexts.length < 8) envRuleTexts.push(t.slice(0, 120)); }
    }
  };
  for (const sheet of document.styleSheets) {
    try { walkRules(sheet.cssRules); } catch { /* cross-origin */ }
  }
  const meta = document.querySelector("meta[name=viewport]");
  const safeArea = { envRules, envRuleTexts, viewportMeta: meta ? meta.getAttribute("content") : null, rootSafeTop: rootStyle.getPropertyValue("--safe-t"), rootSafeBottom: rootStyle.getPropertyValue("--safe-b") };

  // stato a 320x568: controlli nascosti / stato mappa ritagliato
  const smallScreen = {
    controlsDisplay: document.querySelector(".map-controls") ? getComputedStyle(document.querySelector(".map-controls")).display : "assente",
    mapStatus: document.querySelector(".map-status") ? rect(document.querySelector(".map-status")) : "assente",
    mapStatusClip: document.querySelector(".map-status") ? getComputedStyle(document.querySelector(".map-status")).clipPath : null,
    mediaMatch: window.matchMedia("(max-height: 640px) and (max-width: 899px)").matches,
  };

  return { label, viewport: { w: vw, h: vh }, overflow, targets, text, contrast: contrastMetrics, geometry, overlaps: { checked: centerCheck.length, blockedCount: blocked.length, blocked, items: centerCheck }, intersections, safeArea, smallScreen };
}

async function shoot(page, vpId, view) {
  const file = join(OUT, vpId + "-" + view + ".png");
  await page.screenshot({ path: file, animations: "disabled" });
  return file;
}

async function newPage(browser, vp, extra = {}) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    isMobile: vp.width < 900,
    hasTouch: vp.width < 900,
    reducedMotion: "reduce",
    serviceWorkers: "block",
    ...extra,
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => browserErrors.push({ vp: vp.id, message: String(err).slice(0, 200) }));
  return { context, page };
}

async function stabilize(page) {
  await page.addStyleTag({
    content: "*,*::before,*::after{animation-duration:0.001s!important;animation-delay:0s!important;transition-duration:0s!important;caret-color:transparent!important}",
  });
}

async function openRoute(page, route, waitMap) {
  await page.goto(BASE + "/#/" + route, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#root > *", { timeout: 20000 });
  await stabilize(page);
  await delay(250);
  if (waitMap) {
    try {
      await page.waitForFunction(() => !document.querySelector(".map-status"), null, { timeout: 25000 });
    } catch { browserErrors.push({ vp: "n/a", message: "map-status ancora visibile su " + route }); }
    try { await page.waitForSelector("#map canvas.maplibregl-canvas", { timeout: 5000 }); } catch { /* no canvas */ }
    await delay(1400);
  }
  await delay(250);
}

async function measure(page, label) {
  return page.evaluate(collectMetrics, label);
}

// -------------------------------------------------------------- esecuzione
async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const results = { generatedAt: new Date().toISOString(), base: BASE, engine: "chromium", deviceScaleFactor: 1, viewports: {}, loading: {} };
  const files = [];
  const byId = new Map(VIEWPORTS.map((v) => [v.id, v]));
  results.viewportKinds = Object.fromEntries(VIEWPORTS.map((v) => [v.id, v.kind]));

  for (const vpId of VIEWPORTS.map((v) => v.id)) {
    const vp = byId.get(vpId);
    results.viewports[vpId] = { views: {} };
    const { context, page } = await newPage(browser, vp);
    try {
      await openRoute(page, "mappa", true);
      results.viewports[vpId].views["mappa-half"] = await measure(page, vpId + " mappa-half");
      files.push(await shoot(page, vpId, "mappa-half"));
      await page.locator(".sheet-head .chip").click();
      await delay(700);
      results.viewports[vpId].views["mappa-full"] = await measure(page, vpId + " mappa-full");
      files.push(await shoot(page, vpId, "mappa-full"));
      await page.locator(".sheet-head .chip").click();
      await delay(700);
      results.viewports[vpId].views["mappa-peek"] = await measure(page, vpId + " mappa-peek");
      files.push(await shoot(page, vpId, "mappa-peek"));
    } catch (error) {
      browserErrors.push({ vp: vpId, message: "mappa: " + String(error).slice(0, 300) });
    } finally {
      await context.close();
    }
  }

  const views = [
    { id: "aperto", route: "aperto", waitMap: true },
    { id: "info", route: "info", waitMap: true },
    { id: "sede-biblioteca-lettere", route: "sede/biblioteca-lettere", waitMap: true },
    { id: "admin-login", route: "admin", waitMap: false },
  ];
  for (const vpId of MAIN_VIEWPORTS) {
    const vp = byId.get(vpId);
    for (const view of views) {
      const { context, page } = await newPage(browser, vp);
      try {
        await openRoute(page, view.route, view.waitMap);
        if (view.id === "admin-login") {
          await page.waitForSelector(".admin-login", { timeout: 10000 });
        }
        results.viewports[vpId].views[view.id] = await measure(page, vpId + " " + view.id);
        files.push(await shoot(page, vpId, view.id));
      } catch (error) {
        browserErrors.push({ vp: vpId, message: view.id + ": " + String(error).slice(0, 300) });
      } finally {
        await context.close();
      }
    }
    // lightbox: dalla scheda sede con foto
    const { context, page } = await newPage(browser, vp);
    try {
      await openRoute(page, "sede/biblioteca-lettere", true);
      await page.locator(".hero-zoom").click();
      await page.waitForSelector(".lightbox", { timeout: 10000 });
      await delay(500);
      results.viewports[vpId].views["lightbox"] = await measure(page, vpId + " lightbox");
      files.push(await shoot(page, vpId, "lightbox"));
    } catch (error) {
      browserErrors.push({ vp: vpId, message: "lightbox: " + String(error).slice(0, 300) });
    } finally {
      await context.close();
    }
  }

  // stato di caricamento: richieste stile mappa bloccate
  for (const vpId of ["320x568", "375x667", "1440x900"]) {
    const vp = byId.get(vpId);
    const { context, page } = await newPage(browser, vp);
    try {
      await context.route(/openfreemap\.org/, (route) => route.abort());
      await page.goto(BASE + "/#/mappa", { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".map-status", { timeout: 15000 });
      await stabilize(page);
      await delay(2500);
      results.loading[vpId] = await measure(page, vpId + " caricamento");
      results.loading[vpId].statusText = await page.locator(".map-status").innerText().catch(() => null);
      files.push(await shoot(page, vpId, "mappa-caricamento"));
    } catch (error) {
      browserErrors.push({ vp: vpId, message: "caricamento: " + String(error).slice(0, 300) });
    } finally {
      await context.close();
    }
  }

  // testo zoomato al 200% su 320x568: emulazione del text-zoom via font-size radice raddoppiata.
  // Limite dichiarato: non e' il page-zoom nativo del browser (che amplia anche i px e riduce il viewport CSS).
  results.textZoom = {};
  {
    const vp = byId.get("320x568");
    const { context, page } = await newPage(browser, vp);
    try {
      await openRoute(page, "mappa", true);
      await page.addStyleTag({ content: "html{font-size:200% !important}" });
      await delay(500);
      results.textZoom["320x568-testo200-half"] = await measure(page, "320x568 testo200 mappa-half");
      files.push(await shoot(page, "320x568", "testo200-mappa-half"));
      await page.locator(".sheet-head .chip").click();
      await delay(700);
      results.textZoom["320x568-testo200-full"] = await measure(page, "320x568 testo200 mappa-full");
      files.push(await shoot(page, "320x568", "testo200-mappa-full"));
    } catch (error) {
      browserErrors.push({ vp: "320x568", message: "testo200: " + String(error).slice(0, 300) });
    } finally {
      await context.close();
    }
  }

  await browser.close();
  results.files = files;
  results.browserErrors = browserErrors;
  results.consoleErrorsCount = browserErrors.length;
  await writeFile(join(OUT, "metrics.json"), JSON.stringify(results, null, 1));
  const failedViews = [];
  for (const [vpId, vpData] of Object.entries(results.viewports)) {
    for (const [viewId, m] of Object.entries(vpData.views)) {
      const issues = [];
      if (m.overflow.hasHorizontalScroll) issues.push("overflow-x");
      if (m.targets.below44Count > 0) issues.push("target<44:" + m.targets.below44Count);
      if (m.text.under12Count > 0) issues.push("font<12:" + m.text.under12Count);
      if (m.contrast.violationsCount > 0) issues.push("contrasto:" + m.contrast.violationsCount);
      if (m.overlaps.blockedCount > 0) issues.push("overlap:" + m.overlaps.blockedCount);
      if (m.intersections.length > 0) issues.push("intersezioni:" + m.intersections.length);
      if (issues.length > 0) failedViews.push(vpId + " " + viewId + " -> " + issues.join(", "));
    }
  }
  for (const [viewId, m] of Object.entries(results.textZoom || {})) {
    const issues = [];
    if (m.overflow.hasHorizontalScroll) issues.push("overflow-x");
    if (m.targets.below44Count > 0) issues.push("target<44:" + m.targets.below44Count);
    if (m.text.under12Count > 0) issues.push("font<12:" + m.text.under12Count);
    if (m.contrast.violationsCount > 0) issues.push("contrasto:" + m.contrast.violationsCount);
    if (m.overlaps.blockedCount > 0) issues.push("overlap:" + m.overlaps.blockedCount);
    if (issues.length > 0) failedViews.push("ZOOM20O " + viewId + " -> " + issues.join(", "));
  }
  console.log("SCREENSHOT: " + files.length + " in " + OUT);
  console.log("VISTE CON RILIEVI: " + failedViews.length);
  for (const line of failedViews) console.log("  " + line);
  console.log("ERRORI PAGINA: " + browserErrors.length);
  for (const err of browserErrors.slice(0, 10)) console.log("  " + JSON.stringify(err));
}

main().catch((error) => { console.error("FATALE", error); process.exitCode = 1; });

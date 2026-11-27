/* Templates feature (prototype) — shared by templates.html and editor.html.
   Implements the Templates v1 PRD + v2 PRD (configurable fields, Fill & Use, Global sharing).
   State lives in localStorage (falls back to memory). Nothing here talks to a server. */
(function (w) {
  "use strict";

  /* ───────── constants ───────── */
  var ME = "Tanay";
  var TEAMS = [{ id: "t-ins", name: "Insurance Squad" }, { id: "t-home", name: "Home Services" }];
  var WORKSPACES = { "t-ins": ["Auto Insurance", "Medicare"], "t-home": ["Walk-in Tubs", "Gutters"] };
  var FORMATS = ["Advertorial", "Listicle", "Quiz", "Comparison", "Keyword block", "Pay-per-call", "Lead form", "Video"];
  var STYLES = ["Minimalist", "Editorial", "Bold", "Premium", "Playful", "Corporate"];
  var VERTICALS = ["Insurance", "Home services", "Health", "Finance", "Consumer"];
  var FIELD_TYPES = { text: "Text", paragraph: "Paragraph", list: "List", url: "Link (URL)", image: "Image", phone: "Phone" };
  var SOURCES = { input: "Input", ai: "✦ AI", fixed: "🔒 Fixed" };
  var PH_URL = "https://example.com";
  var PH_PHONE = "(202) 555-0100";

  /* Deals carry the context AI writes from (prototype: a canned "pack" stands in for the model). */
  var DEALS = [
    { id: "d-auto", name: "SelectQuote · Auto Insurance", advertiser: "SelectQuote", vertical: "Insurance", offer: "auto insurance quotes", payout: "$14 CPL", url: "https://trk.pmsrv.co/v2/trk?adid=SfAuto01&sub={{route}}",
      pack: { headline: ["Drivers Who Compare Quotes This Year Are Saving Hundreds", "Your Car Insurance Rate May Be Higher Than It Should Be", "Safe Drivers: Check If You Qualify for a Lower Auto Rate"],
        subheadline: ["Rates changed again this year. A 2-minute comparison shows whether you’re overpaying for the same coverage.", "Most drivers renew without checking. Comparing quotes side by side often finds a better price.", "Licensed agents compare top carriers for you — free, with no obligation."],
        body: ["Insurers price the same driver very differently. Comparing a few quotes is the fastest way to see if you could pay less.", "Your rate depends on your car, zip code and record — and on which carrier you ask. A quick check covers all of them."],
        cta_text: ["Compare My Rates", "Get My Quotes", "Check My Rate"], items: ["Bundle home and auto", "Raise your deductible", "Ask for a safe-driver credit", "Drop coverage you don’t use"],
        keywords: ["Cheap car insurance quotes", "Auto insurance for seniors", "Compare car insurance rates", "Low mileage car insurance"] } },
    { id: "d-wit", name: "HomeBuddy · Walk-in Tubs", advertiser: "HomeBuddy", vertical: "Home services", offer: "walk-in tubs", payout: "$38 CPL", url: "https://trk.pmsrv.co/v2/trk?adid=Xk9pLmTu&sub={{route}}",
      pack: { headline: ["Why Seniors Are Replacing Their Bathtubs With Walk-in Tubs", "Walk-in Tubs Now Install in One Day — See 2026 Prices", "Seniors: A Safer Bath Without the Step-Over Wall"],
        subheadline: ["Local installers fit a walk-in tub in about a day. See what it costs in your area.", "Low step-in entry, built-in seat and grab bars — compare local quotes free.", "Thousands of older homeowners switched this year. Here’s what it costs now."],
        body: ["Every year, millions of older adults are hurt stepping over a tub wall. A walk-in tub has a low door and a built-in seat.", "Prices depend on size, jets and installation. Local pros give free estimates with no obligation."],
        cta_text: ["Get My Free Estimate", "See Local Prices", "Check My Price"], items: ["Low step-in door", "Built-in safety seat", "Installs in one day", "Hydrotherapy jets"],
        keywords: ["Walk-in tubs for seniors", "Walk-in tub prices", "Walk-in tub installation", "Bathtub for elderly"] } },
    { id: "d-roof", name: "HomeBuddy · Roofing", advertiser: "HomeBuddy", vertical: "Home services", offer: "roof replacement", payout: "$45 CPL", url: "https://trk.pmsrv.co/v2/trk?adid=QwRoof01&sub={{route}}",
      pack: { headline: ["Homeowners: See What a New Roof Costs in Your Area", "Roof Replacement Prices Dropped in Many Zip Codes", "Is Your Roof Over 15 Years Old? Check This First"],
        subheadline: ["Compare free quotes from vetted local roofers in under a minute.", "Material and labour costs vary by zip code. See your local price before you call.", "Financing options available. No obligation to book."],
        body: ["Most roofs last 15–25 years. If yours is near the end, comparing quotes early avoids emergency pricing.", "Local roofers price the same job very differently. Comparing three quotes is the simplest way to save."],
        cta_text: ["Get My Roof Quote", "See Local Prices", "Compare Roofers"], items: ["Check your roof’s age", "Compare 3 local quotes", "Ask about financing", "Check warranty terms"],
        keywords: ["Roof replacement cost", "Roofers near me", "Metal roof prices", "Roof financing"] } },
    { id: "d-med", name: "Assurance · Medicare (call)", advertiser: "Assurance", vertical: "Health", offer: "Medicare plan review", payout: "$32 per call", url: "https://trk.pmsrv.co/v2/trk?adid=AsMed01&sub={{route}}", phone: "(866) 555-0142",
      disclaimer: "Licensed agents. Not connected with or endorsed by the U.S. government or the federal Medicare program.",
      pack: { headline: ["Seniors: Your Medicare Plan May Include More Benefits", "Turning 65? Compare Medicare Plans in One Call", "Check If You Qualify for Extra Medicare Benefits"],
        subheadline: ["Speak with a licensed agent about plans in your zip code.", "One free call compares plans from top carriers.", "Plans change every year. A quick review takes about 10 minutes."],
        body: ["Many plans now include dental, vision and hearing. A licensed agent can check what’s available where you live.", "Plans and benefits change every year. A free review makes sure you’re not missing out."],
        cta_text: ["Call Now", "Speak to an Agent", "Check My Benefits"], items: ["Dental and vision", "Hearing coverage", "Prescription savings", "$0 premium options"],
        keywords: ["Medicare Advantage plans", "Medicare dental coverage", "Compare Medicare plans", "Medicare for seniors"] } }
  ];

  /* Theme tokens (PRD §3.2 ④, §4.3) */
  var FONTS = { Georgia: "Georgia,serif", Arial: "Arial,Helvetica,sans-serif", Trebuchet: "'Trebuchet MS',Arial,sans-serif", Verdana: "Verdana,Geneva,sans-serif", Palatino: "Palatino,'Book Antiqua',serif", System: "-apple-system,'Segoe UI',Roboto,sans-serif" };
  var TOKENS = [{ key: "primary", label: "Primary", type: "color" }, { key: "accent", label: "Accent", type: "color" }, { key: "font_head", label: "Heading font", type: "font" }, { key: "font_body", label: "Body font", type: "font" }, { key: "radius", label: "Corner radius", type: "radius" }];
  var BRAND_KITS = {
    "t-ins": { name: "Insurance Squad brand kit", primary: "#1d4ed8", accent: "#f59e0b", font_head: "Arial", font_body: "Arial", radius: 6, publisher_name: "DriveSmart Daily" },
    "t-home": { name: "Home Services brand kit", primary: "#35746d", accent: "#e76d2f", font_head: "Georgia", font_body: "Arial", radius: 14, publisher_name: "HomeWise Report" }
  };
  var PRESETS = [
    { id: "clean", name: "Clean", primary: "#2563eb", accent: "#10b981", font_head: "System", font_body: "System", radius: 8 },
    { id: "bold", name: "Bold", primary: "#dc2626", accent: "#facc15", font_head: "Trebuchet", font_body: "Arial", radius: 16 },
    { id: "editorial", name: "Editorial", primary: "#111827", accent: "#b45309", font_head: "Georgia", font_body: "Georgia", radius: 2 },
    { id: "warm", name: "Warm", primary: "#c2410c", accent: "#0f766e", font_head: "Palatino", font_body: "Verdana", radius: 10 }
  ];
  function themeDef(primary, accent, head, body, radius) { return { primary: primary, accent: accent, font_head: head || "Georgia", font_body: body || "Georgia", radius: radius == null ? 10 : radius }; }
  function pickTokens(o) { var r = {}; TOKENS.forEach(function (t) { r[t.key] = o[t.key]; }); return r; }
  function hexRgb(hex) { var h = String(hex || "#000").replace("#", ""); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join(""); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) || 0; }); }
  function rgbHex(r) { return "#" + r.map(function (x) { return Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0"); }).join(""); }
  function lum(hex) { return hexRgb(hex).map(function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrastWhite(hex) { return 1.05 / (lum(hex) + 0.05); }
  function darken(hex, f) { return rgbHex(hexRgb(hex).map(function (c) { return c * (1 - f); })); }
  /** Bake theme tokens. Locked tokens are not written, so the template's own values stay. */
  function applyTheme(html, tokens, locked) {
    if (!tokens) return html;
    var doc = parse(html), parts = [];
    TOKENS.forEach(function (t) {
      if (locked === "all" || (locked || []).indexOf(t.key) >= 0) return;
      var v = tokens[t.key]; if (v == null || v === "") return;
      var css = t.type === "font" ? (FONTS[v] || v) : t.type === "radius" ? v + "px" : v;
      parts.push("--t-" + t.key.replace("_", "-") + ":" + css);
    });
    var old = doc.getElementById("tpl-theme"); if (old) old.remove();
    if (parts.length) { var st = doc.createElement("style"); st.id = "tpl-theme"; st.textContent = ":root{" + parts.join(";") + "}"; doc.head.appendChild(st); }
    return ser(doc);
  }

  /* Prototype stand-in for Gen's slot fill (PRD §4.2): context + slot schema → values within limits. */
  function cap(s) { s = String(s || "").trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function fit(s, max) { s = String(s); if (!max || s.length <= max) return s; var cut = s.slice(0, max + 1).replace(/[\s,;:—–-]+\S*$/, ""); return (cut.length > 10 ? cut : s.slice(0, max)).replace(/[\s,;:—–-]+$/, ""); }
  function briefPack(b) {
    var O = cap(b.offer || "your offer"), o = (b.offer || "this offer").toLowerCase(), about = String(b.about || "").trim();
    var s1 = about ? cap(about.split(/(?<=[.!?])\s/)[0]) : "Compare your options in under a minute — free, with no obligation.";
    return { headline: [O + ": What Most People Don’t Check First", "Why More People Are Switching to " + O, O + " — Compare Your Options in 60 Seconds"],
      subheadline: [s1, "A quick guide to " + o + ": what matters, and where people overpay.", "Prices vary more than you’d expect. A short check can make a real difference."],
      body: [about || "If you’re looking into " + o + ", the details matter more than the headline price.", "Here’s a simple way to compare " + o + ", based on what people usually need."],
      cta_text: ["See My Options", "Check Prices", "Get Started"], items: ["Compare prices", "Check eligibility", "Read the fine print", "Ask about discounts"],
      keywords: [O, O + " near me", "Best " + o, "Cheap " + o] };
  }
  function packKind(f) {
    if (f.type === "list") return /keyword/.test(f.key) ? "keywords" : "items";
    if (/headline/.test(f.key) && !/sub/.test(f.key)) return "headline";
    if (/sub/.test(f.key)) return "subheadline";
    if (/cta/.test(f.key)) return "cta_text";
    return (f.maxChars || 0) > 90 || f.type === "paragraph" ? "body" : "subheadline";
  }
  function aiValue(f, ctx, seed) {
    var pack = ctx.pack, kind = packKind(f), arr = (pack[kind] || pack.body).slice();
    if (ctx.angle && kind === "headline") arr.unshift(cap(ctx.angle) + ": " + cap(ctx.offer));
    if (f.type === "list") { var n = f.count || 3, out = []; for (var i = 0; i < n; i++) out.push(fit(arr[(i + seed) % arr.length], f.maxChars)); return out.join("\n"); }
    return fit(arr[seed % arr.length], f.maxChars);
  }
  var DAY = 864e5;

  /* ───────── helpers ───────── */
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid(p) { return (p || "id") + "-" + Math.random().toString(36).slice(2, 8); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function parse(html) { return new DOMParser().parseFromString(html, "text/html"); }
  function ser(doc) { return "<!doctype html>" + doc.documentElement.outerHTML; }
  function ago(t) { var d = Math.round((Date.now() - t) / DAY); return d <= 0 ? "today" : d === 1 ? "yesterday" : d + "d ago"; }
  function teamName(id) { var t = TEAMS.find(function (x) { return x.id === id; }); return t ? t.name : "—"; }
  function today() { var d = new Date(); return String(d.getDate()).padStart(2, "0") + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + d.getFullYear(); }
  function toast(html, ms) {
    var el = document.createElement("div"); el.className = "tpl-toast"; el.innerHTML = html;
    document.body.appendChild(el); setTimeout(function () { el.remove(); }, ms || 3200);
  }
  function logo(text, color) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40"><rect rx="9" width="40" height="40" fill="' + color + '"/><text x="20" y="27" font-family="Arial" font-weight="700" font-size="19" fill="#fff" text-anchor="middle">' + text.charAt(0) + '</text><text x="50" y="27" font-family="Arial" font-weight="700" font-size="16" fill="#222">' + text + "</text></svg>";
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }
  var LOGO_PH = logo("Your logo", "#b9b1a0");

  /* ───────── field engine (PRD v2 §4.1, §4.2) ───────── */
  function markersOf(el) { return (el.getAttribute("data-field") || "").split(/\s+/).filter(Boolean); }
  function addMarker(el, key) { var m = markersOf(el); if (m.indexOf(key) < 0) m.push(key); el.setAttribute("data-field", m.join(" ")); }
  function removeMarker(doc, key) {
    doc.querySelectorAll('[data-field~="' + key + '"]').forEach(function (el) {
      var m = markersOf(el).filter(function (k) { return k !== key; });
      if (m.length) el.setAttribute("data-field", m.join(" ")); else el.removeAttribute("data-field");
    });
  }

  /** Bake field values into HTML. Deterministic; used for preview and for the created variant. */
  function applyFields(html, fields, values) {
    var doc = parse(html), vars = [];
    (fields || []).forEach(function (f) {
      var v = values && values[f.key] != null && values[f.key] !== "" ? values[f.key] : f.default;
      if (v == null || v === "") return;
      if (f.type === "color") { vars.push("--field-" + f.key + ":" + v); return; }
      var items = f.type === "list" ? String(v).split("\n") : null;
      doc.querySelectorAll('[data-field~="' + f.key + '"]').forEach(function (el, i) {
        if (items) { if (items[i] != null && items[i].trim()) el.textContent = items[i].trim(); }
        else if (f.type === "url") { if (el.tagName === "A") el.setAttribute("href", v); else el.setAttribute("data-href", v); }
        else if (f.type === "image") { if (el.tagName === "IMG") el.setAttribute("src", v); else el.style.backgroundImage = 'url("' + v + '")'; }
        else if (f.type === "phone") { el.textContent = v; if (el.tagName === "A") el.setAttribute("href", "tel:+" + String(v).replace(/\D/g, "")); }
        else el.textContent = v;
      });
    });
    var old = doc.getElementById("tpl-field-vars"); if (old) old.remove();
    if (vars.length) { var st = doc.createElement("style"); st.id = "tpl-field-vars"; st.textContent = ":root{" + vars.join(";") + "}"; doc.head.appendChild(st); }
    return ser(doc);
  }

  function isNeutral(hex) {
    var h = hex.slice(1); if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return Math.max(r, g, b) - Math.min(r, g, b) < 18;
  }

  /** v1 §4.1 context removal + v2 §4.1 field detection. Returns {html, fields, removed}. */
  function convertAndDetect(html) {
    var doc = parse(html), removed = [], fields = [];
    // — context removal —
    var scripts = Array.prototype.filter.call(doc.querySelectorAll("script"), function (s) {
      var t = (s.getAttribute("src") || "") + s.textContent; return /fbq\(|gtag\(|googletagmanager|connect\.facebook|pixel|tiktok/i.test(t);
    });
    if (scripts.length) { scripts.forEach(function (s) { s.remove(); }); removed.push(scripts.length + " tracking script" + (scripts.length > 1 ? "s" : "")); }
    var metas = doc.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], link[rel=canonical]');
    if (metas.length) { metas.forEach(function (m) { m.remove(); }); removed.push("canonical & social tags"); }
    var offers = [], linkCount = 0;
    doc.querySelectorAll("a[href], [data-href]").forEach(function (a) {
      var attr = a.hasAttribute("href") ? "href" : "data-href", h = a.getAttribute(attr) || "";
      if (!h || h.charAt(0) === "#" || /^tel:/.test(h) || h.indexOf(PH_URL) === 0) return;
      var isCta = a.matches('.cta, .nx-cta, .preview-cta, [data-field~="cta"], [data-field~="cta_url"]');
      if (isCta) { var base = h.split("?")[0]; if (offers.indexOf(base) < 0) offers.push(base); a.setAttribute(attr, "__CTA__" + offers.indexOf(base)); }
      else a.setAttribute(attr, PH_URL);
      linkCount++;
    });
    doc.querySelectorAll("[href^='__CTA__'], [data-href^='__CTA__']").forEach(function (a) {
      var attr = a.hasAttribute("href") ? "href" : "data-href", i = +a.getAttribute(attr).slice(7);
      a.setAttribute(attr, offers.length > 1 ? PH_URL + "/?offer=" + (i + 1) : PH_URL);
    });
    if (linkCount) removed.push(linkCount + " real link" + (linkCount > 1 ? "s" : "") + " → example.com (deal, tracking params, macros)");
    var phones = doc.querySelectorAll('a[href^="tel:"]');
    var realPhones = Array.prototype.filter.call(phones, function (p) { return p.textContent.trim() !== PH_PHONE; });
    realPhones.forEach(function (p) { p.setAttribute("href", "tel:+12025550100"); p.textContent = PH_PHONE; });
    if (realPhones.length) removed.push("phone number → " + PH_PHONE);
    var widgets = doc.querySelectorAll("[data-lander-embed], [data-widget-id]");
    widgets.forEach(function (wd) { var id = wd.getAttribute("data-widget-id"); wd.removeAttribute("data-widget-id"); wd.setAttribute("data-template-slot", "kb_" + (id || "1")); });
    if (widgets.length) removed.push(widgets.length + " widget → widget slot");
    removed.push("deal, domain, route, integrations & pixels (never stored)");

    function push(f) { if (!fields.some(function (x) { return x.key === f.key; })) fields.push(f); }
    // — CTA —
    var ctas = Array.prototype.slice.call(doc.querySelectorAll('a.cta, a.nx-cta, [data-field~="cta"], [data-field~="cta_url"], .preview-cta'));
    if (ctas.length) {
      ctas.forEach(function (a) { addMarker(a, "cta_url"); });
      push({ key: "cta_url", label: "CTA URL", type: "url", default: ctas[0].getAttribute("href") || ctas[0].getAttribute("data-href") || PH_URL, required: true, help: "Only CTA links get this. Macros like {{route}} are kept." });
      var t0 = ctas[0].textContent.trim();
      ctas.filter(function (a) { return a.textContent.trim() === t0; }).forEach(function (a) { addMarker(a, "cta_text"); });
      push({ key: "cta_text", label: "CTA button text", type: "text", default: t0 });
    }
    // — logo —
    var lg = Array.prototype.find.call(doc.querySelectorAll("img"), function (i) { return /logo|brand|wordmark/i.test((i.getAttribute("src") || "").slice(0, 80) + " " + (i.alt || "") + " " + i.className) || markersOf(i).indexOf("logo") >= 0; });
    if (lg) { addMarker(lg, "logo"); lg.setAttribute("src", LOGO_PH); push({ key: "logo", label: "Logo", type: "image", default: LOGO_PH }); removed.push("logo → placeholder"); }
    // — publisher —
    var pubs = Array.prototype.filter.call(doc.querySelectorAll('[class*="brand"],[class*="publisher"],[class*="site-name"],[data-field~="publisher_name"]'), function (e) { return !e.querySelector("*") && e.textContent.trim(); });
    if (pubs.length) { var pv = pubs[0].textContent.trim(); pubs.filter(function (e) { return e.textContent.trim() === pv; }).forEach(function (e) { addMarker(e, "publisher_name"); }); push({ key: "publisher_name", label: "Publisher name", type: "text", default: pv, required: true }); }
    // — phone —
    var tels = doc.querySelectorAll('a[href^="tel:"]');
    if (tels.length) { tels.forEach(function (a) { addMarker(a, "phone"); }); push({ key: "phone", label: "Phone number", type: "phone", default: PH_PHONE, required: true }); }
    // — headline / subheadline —
    var h1 = doc.querySelector('[data-field~="heroHeadline"]') || doc.querySelector("h1");
    if (h1) { addMarker(h1, "headline"); push({ key: "headline", label: "Headline", type: "paragraph", default: h1.textContent.trim() }); }
    var sub = doc.querySelector('[data-field~="heroSubheadline"], .preview-sub');
    if (sub) { addMarker(sub, "subheadline"); push({ key: "subheadline", label: "Subheadline", type: "paragraph", default: sub.textContent.trim() }); }
    // — look → theme tokens (PRD §4.1) —
    var theme = { defaults: themeDef("#1f6feb", "#b45309", "Georgia", "Georgia", 10), locked: [] }, tokenised = [];
    var full = doc.documentElement.outerHTML, m = full.match(/var\(--t-primary,\s*(#[0-9a-fA-F]{3,6})\)/);
    if (m) { theme.defaults.primary = m[1]; tokenised.push("primary"); }
    else {
      var css = Array.prototype.map.call(doc.querySelectorAll("style"), function (s) { return s.textContent; }).join("\n"), counts = {};
      (css.match(/background(?:-color)?\s*:\s*#[0-9a-fA-F]{3,6}\b/g) || []).forEach(function (x) { var hx = x.match(/#[0-9a-fA-F]{3,6}/)[0].toLowerCase(); if (!isNeutral(hx)) counts[hx] = (counts[hx] || 0) + 1; });
      var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      if (top) {
        var re = new RegExp(top, "gi");
        doc.querySelectorAll("style").forEach(function (s) { s.textContent = s.textContent.replace(re, "var(--t-primary," + top + ")"); });
        theme.defaults.primary = top; tokenised.push("primary");
      }
    }
    var ma = full.match(/var\(--t-accent,\s*(#[0-9a-fA-F]{3,6})\)/); if (ma) { theme.defaults.accent = ma[1]; tokenised.push("accent"); }
    var st0 = doc.createElement("style"); st0.id = "tpl-tokenised";
    var bodyFont = doc.body ? doc.body.style.fontFamily : "";
    st0.textContent = "body{font-family:var(--t-font-body" + (bodyFont ? "," + bodyFont : ",inherit") + ")}h1,h2,h3{font-family:var(--t-font-head,inherit)}";
    if (!/--t-font-body/.test(full)) { doc.head.appendChild(st0); tokenised.push("font_body", "font_head"); }
    removed.push("look → theme tokens (" + (tokenised.length ? tokenised.join(", ") : "none found") + ")");
    fields.forEach(function (f) { f.enabled = true; withDefaults(f); });
    return { html: ser(doc), fields: fields, removed: removed, theme: theme };
  }

  /** Default slot source and AI limits by key (PRD §3.3). */
  function slotDefaults(f) {
    if (f.locked || f.key === "disclaimer") return { source: "fixed" };
    if (f.key === "cta_url") return { source: "input" };
    if (/^(logo|publisher_name|phone|author_name|call_hours)$/.test(f.key) || f.type === "image" || f.type === "phone" || f.type === "url") return { source: "input" };
    var len = String(f.default || "").length;
    var lim = { headline: 70, subheadline: 140, cta_text: 24, body: 220 }[f.key] || Math.max(20, Math.round(len * 1.3));
    var hint = { headline: "Lead with the main benefit for the deal’s audience", subheadline: "One sentence; concrete and specific", cta_text: "Action verb, 2–4 words", body: "Two short sentences, plain language" }[f.key] || "";
    return { source: "ai", maxChars: f.type === "list" ? 30 : lim, hint: hint };
  }
  function withDefaults(f) { var d = slotDefaults(f); Object.keys(d).forEach(function (k) { if (f[k] == null) f[k] = d[k]; }); return f; }
  function srcOf(f) { return f.locked ? "fixed" : (f.source || slotDefaults(f).source); }

  function placeholderIssues(html) {
    var out = [];
    if (/https?:\/\/example\.com/i.test(html)) out.push({ code: "template_placeholder_links", msg: "This page still has template placeholder links — set real destinations before publishing", fix: "Set destination" });
    if (html.indexOf(PH_PHONE) >= 0 || html.indexOf("tel:+12025550100") >= 0) out.push({ code: "template_placeholder_phone", msg: "This page still has the sample phone number", fix: "Edit page" });
    if (/data-template-slot=/.test(html)) out.push({ code: "unbound_template_slots", msg: "Choose a widget for the template widget slot", fix: "Choose widget" });
    return out;
  }

  /* ───────── seed templates (fictional brands, placeholders only) ───────── */
  var BASE = "body{margin:0;font-family:var(--t-font-body,Georgia,serif);color:#222;background:#fff}.wrap{max-width:760px;margin:0 auto;padding:0 20px}header{border-bottom:1px solid #eee;padding:14px 0}header .wrap{display:flex;align-items:center;gap:12px}.brand{font-family:Arial;font-weight:700;font-size:18px}h1,h2,h3{font-family:var(--t-font-head,Georgia,serif)}h1{font-size:34px;line-height:1.15;margin:26px 0 10px}.by{font-family:Arial;font-size:13px;color:#777}p{font-size:18px;line-height:1.6}.hero{width:100%;height:220px;border-radius:var(--t-radius,10px);background:linear-gradient(135deg,#dfe7e5,#f4f1ea);margin:18px 0}.cta{display:block;text-align:center;font-family:Arial;font-weight:700;font-size:20px;color:#fff;text-decoration:none;padding:16px;border-radius:var(--t-radius,10px);margin:24px 0;background:var(--t-primary,#1f6feb)}footer{font-family:Arial;font-size:12px;color:#888;border-top:1px solid #eee;padding:18px 0;margin-top:30px}";
  function page(css, body) { return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + BASE + css + "</style></head><body>" + body + "</body></html>"; }
  var F = {
    publisher_name: function (d) { return { key: "publisher_name", label: "Publisher name", type: "text", source: "input", default: d, required: true }; },
    logo: function (d) { return { key: "logo", label: "Logo", type: "image", source: "input", default: d }; },
    author_name: function (d) { return { key: "author_name", label: "Author byline", type: "text", source: "input", default: d }; },
    cta_url: function () { return { key: "cta_url", label: "CTA URL", type: "url", source: "input", default: PH_URL, required: true, help: "Comes from the deal or brief. Only CTA links get it; macros like {{route}} are kept." }; },
    phone: function () { return { key: "phone", label: "Phone number", type: "phone", source: "input", default: PH_PHONE, required: true, help: "Pre-filled when the deal has a call number." }; },
    headline: function (d) { return { key: "headline", label: "Headline", type: "paragraph", source: "ai", default: d, maxChars: 70, hint: "Lead with the main benefit for the deal’s audience" }; },
    subheadline: function (d) { return { key: "subheadline", label: "Subheadline", type: "paragraph", source: "ai", default: d, maxChars: 140, hint: "One sentence; concrete and specific" }; },
    body: function (d) { return { key: "body", label: "Body paragraph", type: "paragraph", source: "ai", default: d, maxChars: 220, hint: "Two short sentences, plain language" }; },
    cta_text: function (d) { return { key: "cta_text", label: "CTA button text", type: "text", source: "ai", default: d, maxChars: 24, hint: "Action verb, 2–4 words" }; },
    items: function (d) { return { key: "items", label: "List titles", type: "list", source: "ai", default: d, count: 3, maxChars: 30, hint: "Short noun phrases, one tip each" }; },
    keywords: function (d) { return { key: "keywords", label: "Keywords", type: "list", source: "ai", default: d, count: 3, maxChars: 34, hint: "High-intent search phrases for the offer" }; },
    disclaimer: function (d) { return { key: "disclaimer", label: "Disclaimer", type: "paragraph", source: "fixed", default: d, fromDeal: true }; }
  };

  var H_NEWS = page(".tag{display:inline-block;font-family:Arial;font-size:12px;font-weight:700;color:var(--t-accent,#b45309);text-transform:uppercase;letter-spacing:.06em;margin-top:22px}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("The Daily Ledger", "#1f6feb") + '" height="32" alt="logo"></div></header><div class="wrap"><span class="tag">Consumer report</span><h1 data-field="headline heroHeadline">Homeowners Who Compare Every Year Pay Far Less — Here\'s Why</h1><div class="by">By <span data-field="author_name">Mara Ellison</span> · Updated today</div><div class="hero"></div><p data-field="subheadline heroSubheadline">Most households renew without checking. A two-minute comparison is often enough to find a better price.</p><p data-field="body">Here is what changed this year, and how to check in under two minutes.</p><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Compare Prices →</a></div><footer><div class="wrap">© 2026 <span data-field="publisher_name">The Daily Ledger</span> · Advertisement</div></footer>');
  var H_QUIZ = page(".q{background:#f6f8fb;border-radius:14px;padding:24px;margin:24px 0;font-family:Arial}.q h2{margin:0 0 14px;font-size:20px}.opt{display:block;width:100%;text-align:left;padding:14px;margin:8px 0;border:2px solid #dde3ea;border-radius:var(--t-radius,10px);background:#fff;font-size:16px}.bar{height:6px;background:#e3e8ee;border-radius:4px;margin-bottom:16px}.bar i{display:block;width:50%;height:100%;background:var(--t-primary,#0e9f6e);border-radius:4px}.cta{background:var(--t-primary,#0e9f6e)}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Clearpath Guides</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Answer 2 Quick Questions to See Your Options</h1><div class="q"><div class="bar"><i></i></div><h2>Do you own your home?</h2><button class="opt">Yes, I own</button><button class="opt">No, I rent</button></div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See My Options</a></div><footer><div class="wrap">© <span data-field="publisher_name">Clearpath Guides</span></div></footer>');
  var H_PPC = page("body{background:#f4f7f9}.panel{background:#fff;border-radius:14px;padding:26px;margin:24px 0;box-shadow:0 2px 12px rgba(0,0,0,.06);text-align:center}.call{display:inline-block;background:var(--t-primary,#c2410c);color:#fff;font:700 24px Arial;padding:18px 30px;border-radius:50px;text-decoration:none}.hours{font-family:Arial;font-size:13px;color:#777;margin-top:10px}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("BenefitLine", "#c2410c") + '" height="32" alt="logo"></div></header><div class="wrap"><div class="panel"><h1 data-field="headline heroHeadline">Seniors: Check If You Qualify for Extra Benefits This Year</h1><p>Speak with a licensed agent about plans in your zip code.</p><a class="call" data-field="phone" href="tel:+12025550100">' + PH_PHONE + '</a><div class="hours" data-field="call_hours">Mon–Fri 8am–8pm ET · TTY 711</div></div></div><footer><div class="wrap"><span data-field="disclaimer">Not affiliated with any government agency.</span> © <span data-field="publisher_name">BenefitLine</span></div></footer>');
  var H_LIST = page(".item{display:flex;gap:16px;border-bottom:1px solid #eee;padding:18px 0}.num{flex:none;width:44px;height:44px;border-radius:50%;background:var(--t-primary,#7c3aed);color:#fff;font:700 20px Arial;display:flex;align-items:center;justify-content:center}.item h3{margin:0 0 4px;font-size:20px}.item p{margin:0;font-size:16px}.cta{background:var(--t-primary,#7c3aed)}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Northwind Notes</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">5 Monthly Bills Most Households Can Lower</h1><div class="item"><div class="num">1</div><div><h3 data-field="items">Home insurance</h3><p>Prices vary widely between carriers.</p></div></div><div class="item"><div class="num">2</div><div><h3 data-field="items">Internet</h3><p>New-customer pricing beats loyalty.</p></div></div><div class="item"><div class="num">3</div><div><h3 data-field="items">Phone plan</h3><p>Prepaid plans cost far less.</p></div></div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Start Saving →</a></div><footer><div class="wrap">© <span data-field="publisher_name">Northwind Notes</span></div></footer>');
  var H_KB = page(".kb{border:1px solid #e5e7eb;border-radius:var(--t-radius,12px);overflow:hidden;margin:20px 0;font-family:Arial}.kb a{display:flex;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #eee;color:#111;text-decoration:none;font-size:17px}.kb a:after{content:'›';color:var(--t-primary,#2563eb);font-size:22px}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Searchwise</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Popular Searches This Week</h1><p data-field="heroSubheadline">Tap a topic to see current options.</p><div class="kb" data-template-slot="kb_1" data-template-sample=\'{"keywords":["Sample topic one","Sample topic two","Sample topic three"]}\'><a data-field="keywords" href="' + PH_URL + '/?offer=1">Sample topic one</a><a data-field="keywords" href="' + PH_URL + '/?offer=2">Sample topic two</a><a data-field="keywords" href="' + PH_URL + '/?offer=3">Sample topic three</a></div></div><footer><div class="wrap">© <span data-field="publisher_name">Searchwise</span></div></footer>');
  var H_CMP = page("table{width:100%;border-collapse:collapse;font-family:Arial;margin:20px 0}td,th{border-bottom:1px solid #eee;padding:12px;text-align:left}th{background:#f7f7f7}.win{background:color-mix(in srgb,var(--t-primary,#0f766e) 12%,#fff);font-weight:700}.cta{background:var(--t-primary,#0f766e)}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("Fairview Review", "#0f766e") + '" height="32" alt="logo"></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Plan A vs Plan B: Which One Saves More?</h1><table><tr><th></th><th>Plan A</th><th>Plan B</th></tr><tr><td>Monthly price</td><td class="win">$29</td><td>$41</td></tr><tr><td>Setup fee</td><td class="win">$0</td><td>$99</td></tr><tr><td>Contract</td><td class="win">None</td><td>12 months</td></tr></table><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See Plan A Pricing</a></div><footer><div class="wrap">© <span data-field="publisher_name">Fairview Review</span></div></footer>');
  var H_TUB = page(".box{border:2px solid var(--t-primary,#b5532a);border-radius:10px;padding:16px 18px;margin:22px 0;font-family:Arial}.cta{background:var(--t-primary,#b5532a)}",
    '<header><div class="wrap"><img data-field="logo" src="' + LOGO_PH + '" height="32" alt="logo"></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Why Seniors Are Replacing Their Bathtubs With This</h1><div class="by">From the editors of <span data-field="publisher_name">Senior Living Today</span></div><div class="hero"></div><p data-field="body">Every year, millions of older adults are hurt stepping over a tub wall. New walk-in tubs install in a day.</p><div class="box"><b>Who qualifies?</b> Homeowners 60+ in participating zip codes.</div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Get My Free Estimate</a></div><footer><div class="wrap"><span data-field="disclaimer">This is an advertisement and not a news publication.</span></div></footer>');
  var H_GUT = page(".hero2{background:var(--t-primary,#0f5c4f);color:#fff;padding:40px 24px;text-align:center;font-family:Arial}.hero2 h1{color:#fff;margin:0 0 10px}.cta{background:var(--t-accent,#f59f00);color:#1d2a2a;display:inline-block;padding:14px 28px}",
    '<header><div class="wrap"><span class="site-name brand" data-field="publisher_name">HomeGuard Report</span></div></header><div class="hero2"><h1 data-field="headline heroHeadline">Gutter Guards Cost Less Than Most Homeowners Think</h1><p data-field="subheadline">See the 2026 price for your home size in 60 seconds.</p><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See My Price</a></div><div class="wrap"><p>No more ladder cleaning. Installed in one day by local pros.</p></div>');
  var H_TX = H_NEWS.replace("Homeowners Who Compare Every Year Pay Far Less — Here's Why", "Texas Drivers: New Rule Lowers Car Insurance for Safe Drivers").replace(logo("The Daily Ledger", "#1f6feb"), LOGO_PH).replace(/The Daily Ledger/g, "DriveSmart Daily");

  function T(o) {
    var now = Date.now();
    var base = { description: "", scope: "team", visibility: "team", globalStatus: null, approvedVersion: null, review: null, teamId: null, owner: null, editPolicy: "owner", formats: [], click: "single", colors: [], style: [], vertical: [], version: 1, uses: { deal: 0, brief: 0, manual: 0 }, theme: { defaults: themeDef("#1f6feb", "#b45309"), locked: [] }, createdAt: now - 20 * DAY, updatedAt: now - 3 * DAY };
    var t = Object.assign(base, o);
    t.versions = t.versions || [{ version: t.version, html: t.html, fields: clone(t.fields), theme: clone(t.theme), savedAt: t.updatedAt, savedBy: t.owner || "Seed" }];
    return t;
  }
  function th(p, a, h, b, r, locked) { return { defaults: themeDef(p, a, h, b, r), locked: locked || [] }; }
  function seed() {
    var NEWS_SUB = "Most households renew without checking. A two-minute comparison is often enough to find a better price.", NEWS_BODY = "Here is what changed this year, and how to check in under two minutes.";
    var fNews = [F.logo(logo("The Daily Ledger", "#1f6feb")), F.publisher_name("The Daily Ledger"), F.author_name("Mara Ellison"), F.cta_url(), F.headline("Homeowners Who Compare Every Year Pay Far Less — Here's Why"), F.subheadline(NEWS_SUB), F.body(NEWS_BODY), F.cta_text("Compare Prices →")];
    var txFields = [F.logo(LOGO_PH), F.publisher_name("DriveSmart Daily"), F.author_name("Mara Ellison"), F.cta_url(), F.headline("Texas Drivers: New Rule Lowers Car Insurance for Safe Drivers"), F.subheadline(NEWS_SUB), F.body(NEWS_BODY), F.cta_text("Compare Prices →")];
    var tx = T({ id: "tm-tx", name: "TX safe-driver rate alert", teamId: "t-ins", owner: ME, editPolicy: "team", formats: ["Advertorial"], colors: ["Blue"], style: ["Editorial"], vertical: ["Insurance"], html: H_TX, version: 2, uses: { deal: 6, brief: 1, manual: 1 }, updatedAt: Date.now() - DAY, clonedFrom: { id: "sys-news", name: "Advertorial · News", version: 1 },
      fields: txFields, theme: th("#1f6feb", "#b45309", "Georgia", "Georgia", 10) });
    tx.versions = [{ version: 1, html: H_TX.replace("Texas Drivers", "TX Drivers"), fields: clone(txFields), theme: clone(tx.theme), savedAt: Date.now() - 6 * DAY, savedBy: ME }, { version: 2, html: H_TX, fields: clone(txFields), theme: clone(tx.theme), savedAt: Date.now() - DAY, savedBy: "Raj" }];
    return [
      T({ id: "sys-news", name: "Advertorial · News", scope: "system", formats: ["Advertorial"], colors: ["Blue"], style: ["Editorial"], html: H_NEWS, fields: fNews, uses: { deal: 48, brief: 22, manual: 15 }, theme: th("#1f6feb", "#b45309", "Georgia", "Georgia", 10) }),
      T({ id: "sys-quiz", name: "Quiz · 2-step with progress", scope: "system", formats: ["Quiz"], click: "multi", colors: ["Green"], style: ["Minimalist"], html: H_QUIZ, uses: { deal: 30, brief: 12, manual: 7 }, theme: th("#0e9f6e", "#f59e0b", "Georgia", "Georgia", 10),
        fields: [F.publisher_name("Clearpath Guides"), F.cta_url(), F.headline("Answer 2 Quick Questions to See Your Options"), F.cta_text("See My Options")] }),
      T({ id: "sys-ppc", name: "Pay-per-call · Urgency hero", scope: "system", formats: ["Pay-per-call"], colors: ["Orange"], style: ["Bold"], vertical: ["Health"], html: H_PPC, uses: { deal: 19, brief: 2, manual: 4 }, theme: th("#c2410c", "#0f766e", "Georgia", "Georgia", 10, "all"),
        description: "Compliance-reviewed call layout. The look is locked.",
        fields: [F.logo(logo("BenefitLine", "#c2410c")), F.publisher_name("BenefitLine"), F.phone(), { key: "call_hours", label: "Call hours", type: "text", source: "input", default: "Mon–Fri 8am–8pm ET · TTY 711" }, F.headline("Seniors: Check If You Qualify for Extra Benefits This Year"), F.disclaimer("Not affiliated with any government agency.")] }),
      T({ id: "sys-list", name: "Listicle · Ranked cards", scope: "system", formats: ["Listicle"], colors: ["Purple"], style: ["Playful"], html: H_LIST, uses: { deal: 14, brief: 9, manual: 3 }, theme: th("#7c3aed", "#f59e0b", "Georgia", "Georgia", 10),
        fields: [F.publisher_name("Northwind Notes"), F.cta_url(), F.headline("5 Monthly Bills Most Households Can Lower"), F.items("Home insurance\nInternet\nPhone plan"), F.cta_text("Start Saving →")] }),
      T({ id: "sys-kb", name: "Keyword block · Multi-keyword list", scope: "system", formats: ["Keyword block"], click: "multi", colors: ["Blue"], style: ["Minimalist"], html: H_KB, uses: { deal: 15, brief: 4, manual: 2 }, theme: th("#2563eb", "#f59e0b", "Georgia", "Georgia", 12),
        fields: [F.publisher_name("Searchwise"), F.headline("Popular Searches This Week"), F.keywords("Sample topic one\nSample topic two\nSample topic three")] }),
      T({ id: "sys-cmp", name: "Comparison · This vs that", scope: "system", formats: ["Comparison"], colors: ["Teal"], style: ["Corporate"], html: H_CMP, uses: { deal: 6, brief: 3, manual: 2 }, theme: th("#0f766e", "#b45309", "Georgia", "Georgia", 10),
        fields: [F.logo(logo("Fairview Review", "#0f766e")), F.publisher_name("Fairview Review"), F.cta_url(), F.headline("Plan A vs Plan B: Which One Saves More?"), F.cta_text("See Plan A Pricing")] }),
      T({ id: "gl-tub", name: "Walk-in tub advertorial", teamId: "t-home", owner: "Irfan", visibility: "global", globalStatus: "approved", approvedVersion: 1, formats: ["Advertorial"], colors: ["Orange"], style: ["Editorial"], vertical: ["Home services"], html: H_TUB, uses: { deal: 16, brief: 2, manual: 4 }, theme: th("#b5532a", "#0f766e", "Georgia", "Georgia", 10),
        fields: [F.logo(LOGO_PH), F.publisher_name("Senior Living Today"), F.cta_url(), F.headline("Why Seniors Are Replacing Their Bathtubs With This"), F.body("Every year, millions of older adults are hurt stepping over a tub wall. New walk-in tubs install in a day."), F.cta_text("Get My Free Estimate"), F.disclaimer("This is an advertisement and not a news publication.")] }),
      T({ id: "gl-gut", name: "Gutter price reveal", teamId: "t-home", owner: "Irfan", visibility: "global", globalStatus: "pending", review: { requestedBy: "Irfan", note: "Our best gutter page — 2.1% CTR on 400k impressions" }, formats: ["Advertorial"], colors: ["Green"], style: ["Bold"], vertical: ["Home services"], html: H_GUT, uses: { deal: 3, brief: 0, manual: 0 }, updatedAt: Date.now() - 2 * DAY, theme: th("#0f5c4f", "#f59f00", "Georgia", "Georgia", 10),
        fields: [F.publisher_name("HomeGuard Report"), F.cta_url(), F.headline("Gutter Guards Cost Less Than Most Homeowners Think"), F.subheadline("See the 2026 price for your home size in 60 seconds."), F.cta_text("See My Price")] }),
      tx
    ];
  }

  /* ───────── store ───────── */
  var KEY = "nexus.templates.proto.v3", mem = null;
  function load() { try { var r = localStorage.getItem(KEY); if (r) return JSON.parse(r); } catch (e) {} return mem; }
  function fresh() { return { team: "t-ins", role: "member", templates: seed(), landers: [], editorVariants: {} }; }
  var S = load() || fresh();
  function save() { mem = S; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function reset() { S = fresh(); save(); }
  save();

  function get(id) { return S.templates.find(function (t) { return t.id === id; }); }
  function isAdmin() { return S.role === "admin"; }
  /** Which version of a template the current team sees (Global: other teams see the approved version). */
  function viewOf(t) {
    if (t.scope === "team" && t.visibility === "global" && t.teamId !== S.team && t.approvedVersion) {
      var v = t.versions.find(function (x) { return x.version === t.approvedVersion; });
      if (v) return { html: v.html, fields: v.fields, theme: v.theme || t.theme, version: v.version };
    }
    return { html: t.html, fields: t.fields, theme: t.theme, version: t.version };
  }
  function canSee(t) {
    if (t.scope === "system") return true;
    if (t.teamId === S.team) return true;
    if (t.visibility === "global" && t.globalStatus === "approved") return true;
    if (t.visibility === "global" && t.globalStatus === "pending" && isAdmin()) return true;
    return false;
  }
  function canEdit(t) {
    if (t.scope === "system") return isAdmin();
    return t.teamId === S.team && (t.owner === ME || t.editPolicy === "team");
  }
  function canDelete(t) { return t.scope === "system" ? isAdmin() : (t.teamId === S.team && t.owner === ME) || isAdmin(); }

  /* ───────── modal shell ───────── */
  var stack = [];
  function modal(opts) {
    var ov = document.createElement("div"); ov.className = "tpl-overlay";
    ov.innerHTML = '<div class="tpl-modal ' + (opts.small ? "tpl-modal--sm" : "") + '"><div class="tpl-modal__head"><div><h2>' + opts.title + "</h2>" + (opts.sub ? '<div class="tpl-meta">' + opts.sub + "</div>" : "") + '</div><button class="tpl-x" data-close aria-label="Close">✕</button></div><div class="tpl-modal__body">' + opts.body + "</div>" + (opts.foot ? '<div class="tpl-modal__foot">' + opts.foot + "</div>" : "") + "</div>";
    document.body.appendChild(ov); stack.push(ov);
    function close() { ov.remove(); stack = stack.filter(function (x) { return x !== ov; }); if (opts.onClose) opts.onClose(); }
    ov.querySelectorAll("[data-close]").forEach(function (b) { b.onclick = close; });
    ov.addEventListener("mousedown", function (e) { if (e.target === ov) close(); });
    ov._close = close;
    return ov;
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && stack.length) stack[stack.length - 1]._close(); });
  function previewPane(extraBar) {
    return '<div class="tpl-pv"><div class="tpl-pv__bar"><span data-pvlabel>Live preview</span>' + (extraBar || "") + '<span style="flex:1"></span><div class="tpl-seg"><button class="is-on" data-dev="desktop">Desktop</button><button data-dev="mobile">Mobile</button></div></div><div class="tpl-pv__wrap" data-pvwrap><iframe data-pv title="Preview"></iframe></div></div>';
  }
  function wireDevice(root) {
    root.querySelectorAll("[data-dev]").forEach(function (b) {
      b.onclick = function () { root.querySelectorAll("[data-dev]").forEach(function (x) { x.classList.toggle("is-on", x === b); }); root.querySelector("[data-pvwrap]").classList.toggle("is-mobile", b.dataset.dev === "mobile"); };
    });
  }

  /* ───────── slot inputs ───────── */
  function fieldInput(f, value, dataAttr, disabled, note) {
    var v = esc(value == null ? "" : value), a = dataAttr + (disabled ? " disabled" : ""), req = f.required ? " *" : "";
    var help = note || f.help ? '<span class="tpl-hint">' + esc(note || f.help) + "</span>" : "";
    if (f.type === "paragraph") return '<div class="tpl-field"><label>' + esc(f.label) + req + "</label><textarea " + a + ">" + v + "</textarea>" + help + "</div>";
    if (f.type === "image") return '<div class="tpl-field"><label>' + esc(f.label) + req + '</label><div class="tpl-colorrow"><img src="' + v + '" data-thumb style="height:34px;max-width:150px;border:1px solid var(--border-strong);border-radius:6px;background:#fff"><input type="file" accept="image/*" ' + a + ' style="font-size:12px"></div><span class="tpl-hint">Uploads go to workspace assets. Swaps every place it appears.</span></div>';
    return '<div class="tpl-field"><label>' + esc(f.label) + req + '</label><input type="' + (f.type === "url" ? "url" : "text") + '" ' + a + ' value="' + v + '">' + help + "</div>";
  }
  function validate(f, v) {
    var s = String(v == null ? "" : v).trim();
    if (f.required && !s) return f.label + " is required";
    if (!s) return null;
    if (f.type === "url" && !/^https?:\/\//i.test(s)) return f.label + " must start with http:// or https://";
    if (f.type === "phone" && s.replace(/\D/g, "").length < 7) return f.label + " doesn't look like a phone number";
    return null;
  }
  function logoColor(src, cb) {
    var img = new Image();
    img.onload = function () {
      try {
        var c = document.createElement("canvas"), W = c.width = 80, H = c.height = 40, x = c.getContext("2d");
        x.drawImage(img, 0, 0, W, H); var d = x.getImageData(0, 0, W, H).data, bins = {};
        for (var i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 200) continue; var r = d[i], g = d[i + 1], b = d[i + 2];
          if (Math.max(r, g, b) - Math.min(r, g, b) < 40) continue;
          var k = [r, g, b].map(function (q) { return Math.round(q / 24) * 24; }).join(","); bins[k] = (bins[k] || 0) + 1;
        }
        var top = Object.keys(bins).sort(function (a, b) { return bins[b] - bins[a]; })[0];
        cb(top ? rgbHex(top.split(",").map(Number)) : null);
      } catch (e) { cb(null); }
    };
    img.onerror = function () { cb(null); }; img.src = src;
  }

  /* ───────── Use dialog (PRD v2 §3.2) ───────── */
  /** opts: {ids:[...], target:{type:'new'} | {type:'existing', landerName, existingCount}, initial: sourceTemplate (re-fill), onDone(result)} */
  function openUse(opts) {
    var temps = opts.ids.map(get).filter(Boolean);
    var target = opts.target || { type: "new" };
    var maxVariants = target.type === "existing" ? Math.max(0, 5 - (target.existingCount || 0)) : 5;
    if (target.type === "existing" && temps.length > maxVariants) { toast("This lander has room for " + maxVariants + " more variant(s). Pick fewer templates."); return; }
    var init = opts.initial || null, ws = WORKSPACES[S.team], kit = BRAND_KITS[S.team];
    var views = temps.map(viewOf);
    function slots(i, src) { return views[i].fields.filter(function (f) { return srcOf(f) === src; }); }

    // — state —
    var src = init ? init.contentSource || "deal" : "deal";
    var vert = (temps[0].vertical || [])[0];
    var dealId = init && init.dealId ? init.dealId : ((DEALS.find(function (d) { return d.vertical === vert; }) || DEALS[0]).id);
    var brief = init && init.brief ? clone(init.brief) : { offer: "", url: "", vertical: vert || VERTICALS[0], about: "" };
    var angle = init ? init.angle || "" : "", count = 1, activeIdx = 0;
    var inputs = {}, inputEdited = {};
    views.forEach(function (v) { v.fields.forEach(function (f) { if (srcOf(f) === "input" && !(f.key in inputs)) inputs[f.key] = f.default; }); });
    if (kit.publisher_name && "publisher_name" in inputs) inputs.publisher_name = kit.publisher_name;
    if ("cta_url" in inputs) inputs.cta_url = "";
    var ai = views.map(function () { return {}; }), rot = views.map(function () { return {}; });
    if (init && init.values) {
      Object.keys(init.values).forEach(function (k) { if (k in inputs && k !== "cta_url") { inputs[k] = init.values[k]; inputEdited[k] = true; } });
      if (init.contentSource === "manual" && init.values.cta_url) inputs.cta_url = init.values.cta_url;
      (init.editedKeys || []).forEach(function (k) { if (init.values[k] != null) ai[0][k] = { value: init.values[k], edited: true }; });
    }
    var allLocked = views.every(function (v) { return v.theme && v.theme.locked === "all"; });
    var hasInitTheme = init && init.theme && init.theme.tokens;
    var themeSel = hasInitTheme ? ({ brand_kit: "brand" }[init.theme.preset] || init.theme.preset) : (allLocked ? "template" : "brand");
    var tokens = hasInitTheme ? clone(init.theme.tokens) : pickTokens(allLocked ? views[0].theme.defaults : kit);

    function deal() { return DEALS.find(function (d) { return d.id === dealId; }); }
    function ctx() {
      if (src === "deal") { var d = deal(); return { pack: d.pack, offer: d.offer, angle: angle }; }
      if (src === "brief" && brief.offer.trim()) return { pack: briefPack(brief), offer: brief.offer, angle: angle };
      return null;
    }
    function fillAI() {
      var c = ctx();
      views.forEach(function (v, i) {
        slots(i, "ai").forEach(function (f) {
          var cur = ai[i][f.key]; if (cur && cur.edited) return;
          ai[i][f.key] = { value: src === "manual" || !c ? f.default : aiValue(f, c, (rot[i][f.key] || 0) + i), edited: false };
        });
      });
      if (src === "deal" && deal().phone && "phone" in inputs && !inputEdited.phone) inputs.phone = deal().phone;
    }
    function ctaUrl() { return src === "deal" ? deal().url : src === "brief" ? brief.url : inputs.cta_url; }
    function valuesFor(i, k) {
      var v = {}, c = ctx();
      views[i].fields.forEach(function (f) {
        var s = srcOf(f);
        if (f.key === "cta_url") v.cta_url = ctaUrl();
        else if (s === "input") v[f.key] = inputs[f.key];
        else if (s === "ai") { var a = ai[i][f.key]; v[f.key] = k && c && !a.edited ? aiValue(f, c, (rot[i][f.key] || 0) + i + k) : a.value; }
        else v[f.key] = f.fromDeal && src === "deal" && deal().disclaimer ? deal().disclaimer : f.default;
      });
      return v;
    }
    function render(i, k) { return applyTheme(applyFields(views[i].html, views[i].fields, valuesFor(i, k)), tokens, views[i].theme && views[i].theme.locked); }

    // — shell —
    var root = modal({ title: temps.length === 1 ? "Use “" + esc(temps[0].name) + "”" : "Use " + temps.length + " templates", sub: target.type === "existing" ? "Adding variants to <b>" + esc(target.landerName) + "</b> · existing variants and settings are not touched" : "Creates a new lander in " + esc(teamName(S.team)),
      body: previewPane('<span class="tpl-seg" data-ptabs style="margin-left:8px"></span>') + '<div class="tpl-side" data-side></div>',
      foot: '<span class="tpl-meta" data-footnote style="margin-right:auto"></span><button class="btn" data-close>Cancel</button><button class="btn btn--black" data-go>Create</button>' });
    wireDevice(root);
    var pv = root.querySelector("[data-pv]"), side = root.querySelector("[data-side]");
    var timer; function refresh() { clearTimeout(timer); timer = setTimeout(function () { pv.srcdoc = render(activeIdx, 0); }, 120); }
    function renderTabs() {
      var tabs = root.querySelector("[data-ptabs]"); tabs.style.display = temps.length > 1 ? "" : "none";
      tabs.innerHTML = temps.map(function (t, i) { return '<button data-ti="' + i + '" class="' + (i === activeIdx ? "is-on" : "") + '">' + (i + 1) + ". " + esc(t.name.split("·")[0].trim().slice(0, 18)) + "</button>"; }).join("");
      tabs.querySelectorAll("[data-ti]").forEach(function (b) { b.onclick = function () { activeIdx = +b.dataset.ti; renderTabs(); refresh(); }; });
    }

    function swatch(t) { return '<span class="tpl-sw"><i style="background:' + t.primary + '"></i><i style="background:' + t.accent + '"></i></span>'; }
    function themeCards() {
      var cards = [{ id: "brand", name: "Brand kit", t: kit, sub: kit.name.replace(" brand kit", "") }, { id: "template", name: "Template original", t: views[activeIdx].theme.defaults }]
        .concat(PRESETS.map(function (p) { return { id: p.id, name: p.name, t: p }; }))
        .concat([{ id: "logo", name: "From logo", t: null }, { id: "custom", name: "Custom", t: themeSel === "custom" ? tokens : null }]);
      return '<div class="tpl-themes">' + cards.map(function (c) {
        return '<button class="tpl-theme' + (themeSel === c.id ? " is-on" : "") + '" data-theme="' + c.id + '">' + (c.t ? swatch(c.t) : '<span class="tpl-sw tpl-sw--icon">' + (c.id === "logo" ? "◐" : "✎") + "</span>") + "<b>" + esc(c.name) + "</b>" + (c.id === "brand" ? '<small>default</small>' : "") + "</button>";
      }).join("") + "</div>";
    }
    function tokenEditor() {
      var lk = views[activeIdx].theme.locked || [];
      return TOKENS.map(function (t) {
        var dis = lk === "all" || lk.indexOf(t.key) >= 0, v = tokens[t.key], lab = '<label>' + (dis ? "🔒 " : "") + t.label + "</label>";
        if (t.type === "color") return '<div class="tpl-field">' + lab + '<div class="tpl-colorrow"><input type="color" data-tok="' + t.key + '" value="' + esc(v) + '"' + (dis ? " disabled" : "") + '><input type="text" data-tok="' + t.key + '" value="' + esc(v) + '"' + (dis ? " disabled" : "") + ' style="flex:1"></div></div>';
        if (t.type === "font") return '<div class="tpl-field">' + lab + '<select data-tok="' + t.key + '"' + (dis ? " disabled" : "") + ">" + Object.keys(FONTS).map(function (f) { return "<option" + (f === v ? " selected" : "") + ">" + f + "</option>"; }).join("") + "</select></div>";
        return '<div class="tpl-field">' + lab + '<div class="tpl-colorrow"><input type="range" min="0" max="24" data-tok="' + t.key + '" value="' + v + '"' + (dis ? " disabled" : "") + ' style="flex:1"><span class="tpl-meta" data-radv>' + v + "px</span></div></div>";
      }).join("");
    }

    function aiSlot(i, f) {
      var a = ai[i][f.key], v = a ? a.value : "", n = f.type === "list" ? Math.max.apply(null, String(v).split("\n").map(function (x) { return x.length; })) : String(v).length;
      var over = f.maxChars && n > f.maxChars, isAI = src !== "manual";
      var tag = !isAI ? "" : a && a.edited ? '<span class="tpl-ai tpl-ai--edited">Edited · kept</span>' : '<span class="tpl-ai">✦ AI</span>';
      var input = f.type === "text" ? '<input type="text" data-ai="' + f.key + '" data-ti="' + i + '" value="' + esc(v) + '">' : '<textarea data-ai="' + f.key + '" data-ti="' + i + '" rows="' + (f.type === "list" ? (f.count || 3) : 2) + '">' + esc(v) + "</textarea>";
      return '<div class="tpl-field tpl-aislot"><div class="tpl-aislot__head"><label>' + esc(f.label) + "</label>" + tag + '<span class="tpl-count' + (over ? " is-over" : "") + '" data-cnt="' + i + ":" + f.key + '">' + (f.maxChars ? n + " / " + f.maxChars + (f.type === "list" ? " per line" : "") : "") + "</span>" +
        (isAI ? '<button class="tpl-mini" data-regen="' + i + ":" + f.key + '" title="Regenerate this slot">↻</button>' : "") + (isAI && a && a.edited ? '<button class="tpl-mini" data-unedit="' + i + ":" + f.key + '" title="Go back to the AI value">↺ Use AI</button>' : "") + "</div>" + input +
        (f.hint && isAI ? '<span class="tpl-hint">Rule: ' + esc(f.hint) + "</span>" : "") + "</div>";
    }

    function renderSide() {
      fillAI();
      var h = '<div class="tpl-tchips">' + temps.map(function (t, i) { return '<span class="tpl-tchip">' + esc(t.name) + ' <small class="tpl-meta">v' + views[i].version + "</small></span>"; }).join("") + "</div>";
      if (target.type === "new") {
        h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="tpl-field"><label>Lander name *</label><input type="text" data-lname value="' + esc(ME + "-" + today()) + '"></div><div class="tpl-field"><label>Workspace</label><select data-ws>' + ws.map(function (x) { return "<option>" + esc(x) + "</option>"; }).join("") + "</select></div></div>";
      } else h += '<div class="tpl-note tpl-note--ok">Room for ' + maxVariants + " more variant(s) on this lander.</div>";

      // ① content source
      h += '<div class="tpl-sec"><span>1 · Content source</span></div><div class="tpl-seg tpl-seg--full">' +
        [["deal", "🤝 Deal"], ["brief", "✎ Custom brief"], ["manual", "⌨ Manual"]].map(function (x) { return '<button data-src="' + x[0] + '" class="' + (src === x[0] ? "is-on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div>";
      if (src === "deal") {
        var d = deal();
        h += '<div class="tpl-field"><select data-deal>' + DEALS.map(function (x) { return '<option value="' + x.id + '"' + (x.id === dealId ? " selected" : "") + ">" + esc(x.name) + "</option>"; }).join("") + "</select>" +
          '<div class="tpl-dealcard"><b>' + esc(d.advertiser) + "</b> · " + esc(d.vertical) + " · " + esc(d.payout) + (d.phone ? " · 📞 " + esc(d.phone) : "") + (d.disclaimer ? " · has disclaimer" : "") + '<br><span class="tpl-meta">AI writes the content slots from this deal’s offer and funnel. CTA links point to the deal.</span></div></div>';
      } else if (src === "brief") {
        h += '<div class="tpl-group"><div class="tpl-field"><label>Offer name *</label><input type="text" data-brief="offer" value="' + esc(brief.offer) + '" placeholder="e.g. Solar panels"></div>' +
          '<div class="tpl-field"><label>CTA URL *</label><input type="url" data-brief="url" value="' + esc(brief.url) + '" placeholder="https://…"></div>' +
          '<div class="tpl-field"><label>Vertical</label><select data-brief="vertical">' + VERTICALS.map(function (x) { return "<option" + (x === brief.vertical ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div>" +
          '<div class="tpl-field"><label>What is the offer? *</label><textarea data-brief="about" placeholder="1–2 lines: who it’s for and why it’s good">' + esc(brief.about) + "</textarea></div></div>" +
          '<div class="tpl-note tpl-note--warn">Not linked to a deal — reports won’t tie this lander to one.</div>';
      } else h += '<div class="tpl-note">No AI. The content slots start with the template’s own copy; type what you need.</div>';
      if (src !== "manual") h += '<div class="tpl-field"><label>Angle (optional)</label><input type="text" data-angle value="' + esc(angle) + '" placeholder="e.g. seniors on a fixed income"><span class="tpl-hint">Steers the AI copy. Not a prompt — one line is enough.</span></div>';

      // ② details
      var inKeys = Object.keys(inputs).filter(function (k) { return k !== "cta_url" || src === "manual"; });
      h += '<div class="tpl-sec"><span>2 · Your details</span></div>';
      h += inKeys.map(function (k) {
        var f = null; views.some(function (v) { f = v.fields.find(function (x) { return x.key === k; }); return f; });
        var note = k === "publisher_name" && inputs[k] === kit.publisher_name && !inputEdited[k] ? "From your brand kit" : k === "phone" && src === "deal" && deal().phone && !inputEdited[k] ? "From the deal" : null;
        return fieldInput(f, inputs[k], 'data-in="' + k + '"', false, note);
      }).join("") || '<div class="tpl-meta">Nothing to enter.</div>';

      // ③ content
      h += '<div class="tpl-sec"><span>3 · Content</span>' + (src !== "manual" ? '<button class="btn btn--sm" data-regenall>↻ Regenerate all</button>' : "") + "</div>";
      if (src === "brief" && !brief.offer.trim()) h += '<div class="tpl-note">Enter the offer name and AI fills these.</div>';
      temps.forEach(function (t, i) {
        var s = slots(i, "ai"); if (!s.length) return;
        h += (temps.length > 1 ? '<div class="tpl-group"><div class="tpl-group__title">' + esc(t.name) + "</div>" : "") + s.map(function (f) { return aiSlot(i, f); }).join("") + (temps.length > 1 ? "</div>" : "");
      });
      if (temps.length === 1 && src !== "manual") h += '<div class="tpl-field"><label>Variants</label><select data-count>' + [1, 2, 3, 4, 5].filter(function (n) { return n <= maxVariants; }).map(function (n) { return '<option value="' + n + '"' + (n === count ? " selected" : "") + ">" + n + (n > 1 ? " variants — a different AI fill each" : " variant") + "</option>"; }).join("") + '</select><span class="tpl-hint">Edited slots stay the same in every variant.</span></div>';

      // ④ look
      h += '<div class="tpl-sec"><span>4 · Look</span></div>';
      if (allLocked) h += '<div class="tpl-note">🔒 Look locked by the template owner. Colours, fonts and shapes stay as designed.</div>';
      else {
        h += themeCards();
        var cr = contrastWhite(tokens.primary);
        if (cr < 3) h += '<div class="tpl-note tpl-note--warn">White button text on ' + esc(tokens.primary) + " is hard to read (" + cr.toFixed(1) + ':1, needs 3:1). <button class="btn btn--sm" data-darken>Darken primary</button></div>';
        h += '<details class="tpl-finetune"' + (themeSel === "custom" ? " open" : "") + '><summary>Fine-tune tokens</summary><div class="tpl-tokens">' + tokenEditor() + "</div></details>";
        if (views.some(function (v) { return v.theme.locked && v.theme.locked.length; })) h += '<span class="tpl-hint">Some tokens are locked by the template owner and won’t change.</span>';
      }

      // fixed
      var fixed = []; views.forEach(function (v, i) { slots(i, "fixed").forEach(function (f) { fixed.push(f); }); });
      h += '<details class="tpl-note tpl-note--plain"><summary><b>🔒 Fixed by the template</b> (' + (fixed.length + 1) + ')</summary><ul class="tpl-removed">' + fixed.map(function (f) { var fromD = f.fromDeal && src === "deal" && deal().disclaimer; return "<li><b>" + esc(f.label) + ":</b> " + esc(fromD ? deal().disclaimer : f.default) + (fromD ? " <i>(from deal)</i>" : "") + "</li>"; }).join("") + "<li>Layout, section order and click flow</li></ul></details>";
      h += '<div class="tpl-note tpl-note--warn">Not copied: tracking pixels, integrations and page settings. They come from your workspace defaults.</div>';
      side.innerHTML = h;
      wire(); updateFoot(); refresh();
    }

    function updateCount(i, key) {
      var f = views[i].fields.find(function (x) { return x.key === key; }), el = side.querySelector('[data-cnt="' + i + ":" + key + '"]'); if (!el || !f.maxChars) return;
      var v = ai[i][key].value, n = f.type === "list" ? Math.max.apply(null, String(v).split("\n").map(function (x) { return x.length; })) : String(v).length;
      el.textContent = n + " / " + f.maxChars + (f.type === "list" ? " per line" : ""); el.classList.toggle("is-over", n > f.maxChars);
    }
    function setTheme(id) {
      themeSel = id;
      if (id === "brand") tokens = pickTokens(kit);
      else if (id === "template") tokens = pickTokens(views[activeIdx].theme.defaults);
      else if (id === "logo") {
        var lg = inputs.logo;
        if (!lg || lg === LOGO_PH) { toast("Upload a logo in “Your details” first — the theme takes its colours from it."); themeSel = "brand"; return; }
        logoColor(lg, function (c) {
          if (!c) { toast("Couldn’t read colours from that logo."); return; }
          tokens = Object.assign({}, tokens, { primary: c, accent: darken(c, 0.4) }); renderSide(); toast("Primary " + c + " taken from your logo.");
        });
        return;
      } else if (id !== "custom") tokens = pickTokens(PRESETS.find(function (p) { return p.id === id; }));
      renderSide();
    }
    function wire() {
      side.querySelectorAll("[data-src]").forEach(function (b) { b.onclick = function () { src = b.dataset.src; renderSide(); }; });
      var dl = side.querySelector("[data-deal]"); if (dl) dl.onchange = function () { dealId = dl.value; renderSide(); toast("Content refilled from " + esc(deal().name) + ". Edited slots kept."); };
      var an = side.querySelector("[data-angle]"); if (an) an.onchange = function () { angle = an.value.trim(); renderSide(); };
      side.querySelectorAll("[data-brief]").forEach(function (inp) {
        inp.oninput = function () { brief[inp.dataset.brief] = inp.value; inp.closest(".tpl-field").classList.remove("is-err"); };
        inp.onchange = function () { brief[inp.dataset.brief] = inp.value; renderSide(); };
      });
      var cn = side.querySelector("[data-count]"); if (cn) cn.onchange = function () { count = +cn.value; updateFoot(); };
      side.querySelectorAll("[data-in]").forEach(function (inp) {
        var k = inp.dataset.in;
        if (inp.type === "file") { inp.onchange = function () { var file = inp.files[0]; if (!file) return; var r = new FileReader(); r.onload = function () { inputs[k] = r.result; inputEdited[k] = true; inp.parentNode.querySelector("[data-thumb]").src = r.result; refresh(); }; r.readAsDataURL(file); }; return; }
        inp.oninput = function () { inputs[k] = inp.value; inputEdited[k] = true; inp.closest(".tpl-field").classList.remove("is-err"); refresh(); };
      });
      side.querySelectorAll("[data-ai]").forEach(function (inp) {
        var i = +inp.dataset.ti, k = inp.dataset.ai;
        inp.oninput = function () {
          ai[i][k] = { value: inp.value, edited: true }; updateCount(i, k); inp.closest(".tpl-field").classList.remove("is-err");
          var head = inp.closest(".tpl-aislot").querySelector(".tpl-ai"); if (head && src !== "manual") { head.className = "tpl-ai tpl-ai--edited"; head.textContent = "Edited · kept"; }
          refresh();
        };
      });
      side.querySelectorAll("[data-regen]").forEach(function (b) { b.onclick = function () { var p = b.dataset.regen.split(":"), i = +p[0]; rot[i][p[1]] = (rot[i][p[1]] || 0) + 1; ai[i][p[1]] = null; renderSide(); }; });
      side.querySelectorAll("[data-unedit]").forEach(function (b) { b.onclick = function () { var p = b.dataset.unedit.split(":"); ai[+p[0]][p[1]] = null; renderSide(); }; });
      var ra = side.querySelector("[data-regenall]"); if (ra) ra.onclick = function () { views.forEach(function (v, i) { slots(i, "ai").forEach(function (f) { if (ai[i][f.key] && ai[i][f.key].edited) return; rot[i][f.key] = (rot[i][f.key] || 0) + 1; ai[i][f.key] = null; }); }); renderSide(); };
      side.querySelectorAll("[data-theme]").forEach(function (b) { b.onclick = function () { setTheme(b.dataset.theme); }; });
      var dk = side.querySelector("[data-darken]"); if (dk) dk.onclick = function () { var p = tokens.primary; while (contrastWhite(p) < 3) p = darken(p, 0.08); tokens.primary = p; themeSel = "custom"; renderSide(); };
      side.querySelectorAll("[data-tok]").forEach(function (inp) {
        var ev = inp.tagName === "SELECT" ? "onchange" : "oninput";
        inp[ev] = function () {
          var k = inp.dataset.tok, v = inp.type === "range" ? +inp.value : inp.value;
          if (TOKENS.find(function (t) { return t.key === k; }).type === "color" && !/^#[0-9a-fA-F]{6}$/.test(v)) return;
          tokens[k] = v; side.querySelectorAll('[data-tok="' + k + '"]').forEach(function (o) { if (o !== inp) o.value = v; });
          if (inp.type === "range") inp.parentNode.querySelector("[data-radv]").textContent = v + "px";
          if (themeSel !== "custom") { themeSel = "custom"; side.querySelectorAll("[data-theme]").forEach(function (b) { b.classList.toggle("is-on", b.dataset.theme === "custom"); }); }
          refresh();
        };
        if (inp.dataset.tok === "primary") inp.onchange = function () { renderSide(); };
      });
    }
    function updateFoot() {
      var n = temps.length === 1 && src !== "manual" ? count : temps.length;
      root.querySelector("[data-footnote]").textContent = n + " variant" + (n > 1 ? "s" : "") + " · " + (src === "deal" ? "AI fill from " + deal().name : src === "brief" ? "AI fill from your brief" : "manual, no AI") + " · look: " + (allLocked ? "locked" : themeSel === "brand" ? "brand kit" : themeSel);
      root.querySelector("[data-go]").textContent = target.type === "new" ? "Create lander" : "Add variant" + (n > 1 ? "s" : "");
    }

    root.querySelector("[data-go]").onclick = function () {
      var errors = [];
      function err(msg, sel) { errors.push(msg); side.querySelectorAll(sel).forEach(function (x) { var f = x.closest(".tpl-field"); if (f) f.classList.add("is-err"); }); }
      side.querySelectorAll(".tpl-field").forEach(function (f) { f.classList.remove("is-err"); });
      var lname = side.querySelector("[data-lname]"); if (lname && !lname.value.trim()) err("Lander name is required", "[data-lname]");
      if (src === "brief") {
        if (!brief.offer.trim()) err("Offer name is required", '[data-brief="offer"]');
        if (!/^https?:\/\//i.test(brief.url.trim())) err("CTA URL must start with http:// or https://", '[data-brief="url"]');
        if (!brief.about.trim()) err("Describe the offer in 1–2 lines", '[data-brief="about"]');
      }
      Object.keys(inputs).forEach(function (k) {
        if (k === "cta_url" && src !== "manual") return;
        var f = null; views.some(function (v) { f = v.fields.find(function (x) { return x.key === k; }); return f; });
        var e = validate(f, inputs[k]); if (e) err(e, '[data-in="' + k + '"]');
      });
      views.forEach(function (v, i) { slots(i, "ai").forEach(function (f) { if (!String(ai[i][f.key].value || "").trim()) err(f.label + " is empty", '[data-ai="' + f.key + '"][data-ti="' + i + '"]'); }); });
      if (errors.length) { toast(esc(errors.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3).join(" · "))); return; }

      var startN = target.type === "existing" ? (target.existingCount || 0) + 1 : 1;
      var result = { landerName: lname ? lname.value.trim() : target.landerName, workspace: side.querySelector("[data-ws]") ? side.querySelector("[data-ws]").value : null, mode: src, variants: [] };
      var jobs = []; temps.forEach(function (t, i) { var n = temps.length === 1 && src !== "manual" ? count : 1; for (var k = 0; k < n; k++) jobs.push({ t: t, i: i, k: k }); });
      var themeRec = allLocked ? { preset: "locked", tokens: null } : { preset: themeSel === "brand" ? "brand_kit" : themeSel, tokens: clone(tokens) };
      jobs.forEach(function (j, n) {
        var vals = valuesFor(j.i, j.k), edited = Object.keys(ai[j.i]).filter(function (k) { return ai[j.i][k] && ai[j.i][k].edited; });
        result.variants.push({ id: uid("v"), name: "Variant " + (startN + n) + (temps.length > 1 ? " · " + j.t.name : ""), html: render(j.i, j.k),
          sourceTemplate: { templateId: j.t.id, templateName: j.t.name, templateVersion: views[j.i].version, mode: src, contentSource: src, dealId: src === "deal" ? dealId : null, dealName: src === "deal" ? deal().name : null, brief: src === "brief" ? clone(brief) : null, angle: angle || null, values: vals, editedKeys: edited, theme: themeRec } });
        j.t.uses[src] = (j.t.uses[src] || 0) + 1;
      });
      save(); root._close(); opts.onDone && opts.onDone(result);
    };
    renderTabs(); renderSide();
  }

  /* ───────── Save as template / Edit fields (v1 §3.4–3.5, v2 §3.4–3.7) ───────── */
  /** opts: {mode:'create', html, landerName, variantName, onSaved} | {mode:'edit', id, onSaved} */
  function openFieldsEditor(opts) {
    var editing = opts.mode === "edit", t = editing ? get(opts.id) : null;
    var html, fields, removed = [];
    var theme;
    if (editing) { html = t.html; fields = clone(t.fields).map(function (f) { f.enabled = true; return withDefaults(f); }); theme = clone(t.theme); }
    else { var r = convertAndDetect(opts.html); html = r.html; fields = r.fields; removed = r.removed; theme = r.theme; }
    var picking = false, customN = fields.filter(function (f) { return /^custom_|^image_/.test(f.key); }).length;
    var visibility = editing ? t.visibility : "team", editPolicy = editing ? t.editPolicy : "owner";
    var found = fields.map(function (f) { return f.label.toLowerCase(); });

    var side = "";
    if (!editing) {
      side += '<div class="tpl-note">We scanned this variant and found: <b>' + (found.length ? esc(found.join(", ")) : "nothing obvious") + "</b>. Turn off what shouldn’t be editable, or pick more on the page.</div>";
      side += '<details class="tpl-note tpl-note--warn"><summary><b>Removed from the template</b> (' + removed.length + ")</summary><ul class=\"tpl-removed\">" + removed.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></details>";
    }
    side += '<div class="tpl-field"><label>Template name *</label><input type="text" data-name value="' + esc(editing ? t.name : opts.landerName + " — " + opts.variantName) + '"></div>';
    side += '<div class="tpl-field"><label>Description</label><textarea data-desc placeholder="What it’s good for">' + esc(editing ? t.description : "") + "</textarea></div>";
    side += '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><div class="tpl-field"><label>Format</label><select data-format>' + FORMATS.map(function (x) { return "<option" + (editing && t.formats[0] === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + '</select></div><div class="tpl-field"><label>Style</label><select data-style>' + STYLES.map(function (x) { return "<option" + (editing && t.style[0] === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + '</select></div><div class="tpl-field"><label>Vertical</label><select data-vertical><option value="">—</option>' + VERTICALS.map(function (x) { return "<option" + (editing && t.vertical[0] === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></div></div>";
    if (!editing || t.scope === "team") {
      side += '<div class="tpl-field"><label>Who can use it</label><div class="tpl-seg tpl-seg--full"><button data-vis="team" class="' + (visibility === "team" ? "is-on" : "") + '"' + (editing ? " disabled" : "") + ">👥 " + esc(teamName(editing ? t.teamId : S.team)) + '</button><button data-vis="global" class="' + (visibility === "global" ? "is-on" : "") + '"' + (editing ? " disabled" : "") + ">🌐 Global" + (isAdmin() ? "" : " (needs review)") + '</button></div><span class="tpl-hint">' + (editing ? "Change it with Request Global / Withdraw on the card." : "Global templates appear in every team’s gallery after a template admin approves them.") + "</span></div>";
      side += '<div class="tpl-field"><label>Who can edit</label><div class="tpl-seg tpl-seg--full"><button data-pol="owner" class="' + (editPolicy === "owner" ? "is-on" : "") + '">Only me</button><button data-pol="team" class="' + (editPolicy === "team" ? "is-on" : "") + '">Anyone in the team</button></div></div>';
    }
    side += '<div class="tpl-sec"><span>Slots</span><button class="btn btn--sm" data-pick>⊕ Pick on page</button></div><div class="tpl-hint">Input = the user types it · ✦ AI = filled from the deal or brief within your limits · 🔒 Fixed = never editable.</div><div data-list></div>';
    side += '<div class="tpl-sec"><span>Look — theme tokens</span></div><div data-look></div>';
    if (editing) side += '<div class="tpl-sec"><span>Version history</span></div><div class="tpl-vlist">' + t.versions.slice().reverse().map(function (v) { return '<div class="tpl-vrow"><span><b>v' + v.version + "</b> · " + esc(v.savedBy) + " · " + ago(v.savedAt) + (v.version === t.version ? " · current" : "") + (t.approvedVersion === v.version ? ' · <span class="tpl-badge tpl-badge--global">approved</span>' : "") + "</span>" + (v.version !== t.version ? '<button class="btn btn--sm" data-restore="' + v.version + '">Restore</button>' : "") + "</div>"; }).join("") + "</div>";

    var root = modal({ title: editing ? "Edit template — " + esc(t.name) : "Save “" + esc(opts.variantName) + "” as a template", sub: editing ? "v" + t.version + " → saving creates v" + (t.version + 1) + (t.visibility === "global" && t.globalStatus === "approved" ? " · other teams keep seeing v" + t.approvedVersion + " until it’s approved again" : "") : "From " + esc(opts.landerName) + " · snapshot of the latest version",
      body: previewPane('<label class="tpl-meta" style="margin-left:10px"><input type="checkbox" data-hl checked> Highlight fields</label>') + '<div class="tpl-side">' + side + "</div>",
      foot: '<span class="tpl-meta" data-count style="margin-right:auto"></span><button class="btn" data-close>Cancel</button><button class="btn btn--black" data-save>' + (editing ? "Save template (v" + (t.version + 1) + ")" : "Save template") + "</button>" });
    wireDevice(root);
    var pv = root.querySelector("[data-pv]");
    root.querySelectorAll("[data-vis]").forEach(function (b) { b.onclick = function () { if (b.disabled) return; visibility = b.dataset.vis; root.querySelectorAll("[data-vis]").forEach(function (x) { x.classList.toggle("is-on", x === b); }); }; });
    root.querySelectorAll("[data-pol]").forEach(function (b) { b.onclick = function () { editPolicy = b.dataset.pol; root.querySelectorAll("[data-pol]").forEach(function (x) { x.classList.toggle("is-on", x === b); }); }; });
    root.querySelectorAll("[data-restore]").forEach(function (b) { b.onclick = function () {
      var v = t.versions.find(function (x) { return x.version === +b.dataset.restore; });
      t.version++; t.html = v.html; t.fields = clone(v.fields); if (v.theme) t.theme = clone(v.theme); t.updatedAt = Date.now();
      t.versions.push({ version: t.version, html: v.html, fields: clone(v.fields), theme: clone(t.theme), savedAt: Date.now(), savedBy: ME });
      save(); root._close(); toast("Restored v" + v.version + " as a new version, v" + t.version + "."); opts.onSaved && opts.onSaved(t);
    }; });

    var HL = "[data-field]{outline:2px dashed #1d61c9!important;outline-offset:2px}";
    function load() {
      pv.onload = function () {
        var d = pv.contentDocument; if (!d) return;
        var st = d.createElement("style"); st.id = "__tplhl"; st.textContent = root.querySelector("[data-hl]").checked ? HL : ""; d.head.appendChild(st);
        d.addEventListener("click", function (e) { var a = e.target.closest("a,button"); if (a) e.preventDefault(); if (!picking) return; e.preventDefault(); e.stopPropagation(); pick(e.target); }, true);
        d.addEventListener("mouseover", function (e) { if (picking) e.target.style.outline = "2px solid #e76d2f"; }, true);
        d.addEventListener("mouseout", function (e) { if (picking) e.target.style.outline = ""; }, true);
      };
      pv.srcdoc = html;
    }
    root.querySelector("[data-hl]").onchange = function (e) { var s = pv.contentDocument && pv.contentDocument.getElementById("__tplhl"); if (s) s.textContent = e.target.checked ? HL : ""; };
    function snapshot() { var c = pv.contentDocument.documentElement.cloneNode(true); var s = c.querySelector("#__tplhl"); if (s) s.remove(); return "<!doctype html>" + c.outerHTML; }
    function pick(el) {
      el.style.outline = ""; if (!el.getAttribute("style")) el.removeAttribute("style");
      var isImg = el.tagName === "IMG", txt = el.textContent.trim();
      if (!isImg && txt.length > 200) { toast("That block is too big — pick a single heading, paragraph or button."); return; }
      if (!isImg && !txt) { toast("Nothing to edit there — pick text or an image."); return; }
      if (fields.length >= 25) { toast("A template can have at most 25 fields."); return; }
      customN++; var key = (isImg ? "image_" : "custom_text_") + customN;
      addMarker(el, key);
      fields.push(withDefaults({ key: key, label: isImg ? "Image " + customN : "Text: “" + txt.slice(0, 26) + (txt.length > 26 ? "…" : "") + "”", type: isImg ? "image" : (txt.length > 80 ? "paragraph" : "text"), default: isImg ? el.getAttribute("src") : txt, enabled: true }));
      html = snapshot(); setPicking(false); renderList(); toast("Field added — rename it in the list.");
    }
    function setPicking(on) { picking = on; var b = root.querySelector("[data-pick]"); b.textContent = on ? "✕ Stop picking" : "⊕ Pick on page"; b.classList.toggle("btn--black", on); root.querySelector("[data-pvlabel]").textContent = on ? "Click any text, button or image to make it a field" : "Live preview"; }
    root.querySelector("[data-pick]").onclick = function () { setPicking(!picking); };

    function onPage(f) { if (f.type === "color") return html.indexOf("--field-" + f.key) >= 0; return parse(html).querySelector('[data-field~="' + f.key + '"]') != null; }
    function renderList() {
      var list = root.querySelector("[data-list]");
      list.innerHTML = fields.map(function (f, i) {
        var missing = !onPage(f);
        return '<div class="tpl-slot' + (f.enabled ? "" : " is-off") + (missing ? " is-missing" : "") + '" data-i="' + i + '"><div class="tpl-slot__row"><input type="checkbox" data-f="enabled"' + (f.enabled ? " checked" : "") + ' title="Editable"><input type="text" data-f="label" value="' + esc(f.label) + '" style="flex:1"><select data-f="type">' + Object.keys(FIELD_TYPES).map(function (k) { return '<option value="' + k + '"' + (f.type === k ? " selected" : "") + ">" + FIELD_TYPES[k] + "</option>"; }).join("") + "</select></div>" +
          '<div class="tpl-slot__row"><span class="tpl-slot__key">' + f.key + (missing ? " · not on page" : "") + '</span><span style="flex:1"></span><select data-f="source" title="Who fills it">' + Object.keys(SOURCES).map(function (k) { return '<option value="' + k + '"' + (srcOf(f) === k ? " selected" : "") + ">" + SOURCES[k] + "</option>"; }).join("") + "</select>" + (srcOf(f) === "input" ? '<label><input type="checkbox" data-f="required"' + (f.required ? " checked" : "") + "> required</label>" : "") + '<button class="btn btn--ghost btn--sm" data-rm="' + i + '" title="Remove">✕</button></div>' +
          (srcOf(f) === "ai" ? '<div class="tpl-slot__row"><label>max</label><input type="text" data-f="maxChars" value="' + esc(f.maxChars || "") + '" style="width:44px" title="Max characters"><label>chars</label>' + (f.type === "list" ? '<label>× </label><input type="text" data-f="count" value="' + esc(f.count || 3) + '" style="width:30px" title="Items">' : "") + '<input type="text" data-f="hint" value="' + esc(f.hint || "") + '" placeholder="Rule for AI, e.g. question form" style="flex:1"></div>' : "") +
          (srcOf(f) === "fixed" && f.key === "disclaimer" ? '<div class="tpl-slot__row"><label><input type="checkbox" data-f="fromDeal"' + (f.fromDeal ? " checked" : "") + "> use the deal’s disclaimer when it has one</label></div>" : "") +
          '<div class="tpl-slot__row">' + (f.type === "color" ? '<input type="color" data-f="default" value="' + esc(f.default) + '"><span class="tpl-meta">default ' + esc(f.default) + "</span>" : f.type === "image" ? '<img src="' + esc(f.default) + '" style="height:24px;max-width:150px;border:1px solid var(--border);border-radius:4px"><span class="tpl-meta">current image is the default</span>' : '<input type="text" data-f="default" value="' + esc(f.default) + '" style="flex:1" placeholder="default">') + "</div></div>";
      }).join("") || '<div class="tpl-meta">No fields yet. Use “Pick on page” to add one.</div>';
      list.querySelectorAll(".tpl-slot").forEach(function (card) {
        var f = fields[+card.dataset.i];
        card.querySelectorAll("[data-f]").forEach(function (inp) {
          inp.onchange = function () {
            var k = inp.dataset.f; f[k] = inp.type === "checkbox" ? inp.checked : (k === "maxChars" || k === "count") ? (+inp.value || null) : inp.value;
            if (k === "enabled") card.classList.toggle("is-off", !f.enabled);
            if (k === "source") { delete f.locked; if (f.source === "ai") { var d = slotDefaults(Object.assign({}, f, { source: null, locked: false, key: f.key === "disclaimer" ? "custom" : f.key })); f.maxChars = f.maxChars || d.maxChars; f.hint = f.hint || d.hint; } }
            if (k === "type" || k === "source") renderList();
            if (k === "default") {
              if (f.type === "color") html = html.replace(new RegExp("var\\(--field-" + f.key + ",\\s*#[0-9a-fA-F]{3,8}\\)", "g"), "var(--field-" + f.key + "," + f.default + ")");
              else html = applyFields(html, [f], {});
              load();
            }
            count();
          };
        });
      });
      list.querySelectorAll("[data-rm]").forEach(function (b) { b.onclick = function () { var f = fields[+b.dataset.rm], d = parse(html); removeMarker(d, f.key); html = ser(d); fields.splice(+b.dataset.rm, 1); renderList(); load(); }; });
      count();
    }
    function count() { var on = fields.filter(function (f) { return f.enabled; }); root.querySelector("[data-count]").textContent = on.length + " slot(s): " + ["input", "ai", "fixed"].map(function (s) { return on.filter(function (f) { return srcOf(f) === s; }).length + " " + SOURCES[s].replace(/^\W+ /, "").toLowerCase(); }).join(" · ") + " · look " + (theme.locked === "all" ? "locked" : "themable"); }
    function renderLook() {
      var box = root.querySelector("[data-look]"), all = theme.locked === "all", lk = all ? [] : theme.locked || [];
      box.innerHTML = '<div class="tpl-hint">Detected from the page. Users can swap these with a brand kit or theme; layout never changes. Lock what must stay.</div>' +
        '<label class="tpl-meta" style="display:flex;gap:6px;align-items:center;margin:6px 0"><input type="checkbox" data-lockall' + (all ? " checked" : "") + "> 🔒 Lock the whole look (e.g. compliance-reviewed pages)</label>" +
        '<div class="tpl-tokrows">' + TOKENS.map(function (t) {
          var v = theme.defaults[t.key];
          return '<div class="tpl-vrow"><span>' + (t.type === "color" ? '<i class="tpl-dot" style="background:' + esc(v) + '"></i>' : "") + "<b>" + t.label + "</b> · " + esc(t.type === "radius" ? v + "px" : v) + ' <code class="tpl-slot__key">--t-' + t.key.replace("_", "-") + "</code></span>" + '<label class="tpl-meta"><input type="checkbox" data-locktok="' + t.key + '"' + (all || lk.indexOf(t.key) >= 0 ? " checked" : "") + (all ? " disabled" : "") + "> lock</label></div>";
        }).join("") + "</div>";
      box.querySelector("[data-lockall]").onchange = function (e) { theme.locked = e.target.checked ? "all" : []; renderLook(); count(); };
      box.querySelectorAll("[data-locktok]").forEach(function (c) { c.onchange = function () { var l = theme.locked === "all" ? [] : (theme.locked || []).slice(), k = c.dataset.locktok; if (c.checked) { if (l.indexOf(k) < 0) l.push(k); } else l = l.filter(function (x) { return x !== k; }); theme.locked = l; }; });
    }
    renderList(); renderLook(); load();

    root.querySelector("[data-save]").onclick = function () {
      var name = root.querySelector("[data-name]").value.trim(); if (!name) { toast("Template name is required"); return; }
      var missing = fields.filter(function (f) { return f.enabled && !onPage(f); });
      if (missing.length) { toast("Not on page: " + esc(missing.map(function (f) { return f.label; }).join(", ")) + ". Remove those fields first."); return; }
      var dup = S.templates.find(function (x) { return x.name.toLowerCase() === name.toLowerCase() && x !== t && canSee(x); });
      if (dup && !root._dupOk) { root._dupOk = true; toast("Heads up: “" + esc(dup.name) + "” already exists. Click Save again to keep both."); return; }
      var d = parse(html); fields.filter(function (f) { return !f.enabled; }).forEach(function (f) { removeMarker(d, f.key); });
      var finalHtml = ser(d), finalFields = fields.filter(function (f) { return f.enabled; }).map(function (f) { var o = Object.assign({}, f); delete o.enabled; return o; });
      var meta = { name: name, description: root.querySelector("[data-desc]").value.trim(), formats: [root.querySelector("[data-format]").value], style: [root.querySelector("[data-style]").value], vertical: root.querySelector("[data-vertical]").value ? [root.querySelector("[data-vertical]").value] : [] };
      if (editing) {
        Object.assign(t, meta, { editPolicy: editPolicy });
        t.version++; t.html = finalHtml; t.fields = finalFields; t.theme = clone(theme); t.updatedAt = Date.now();
        t.versions.push({ version: t.version, html: finalHtml, fields: clone(finalFields), theme: clone(theme), savedAt: Date.now(), savedBy: ME });
        var reReview = t.visibility === "global" && t.globalStatus === "approved" && !isAdmin();
        if (t.visibility === "global" && isAdmin()) t.approvedVersion = t.version;
        save(); root._close();
        toast("Saved v" + t.version + "." + (reReview ? " Other teams keep seeing v" + t.approvedVersion + " until a template admin approves it." : " Landers already made from it keep their copy."), 4200);
        if (reReview) { t.globalStatus = "pending"; t.review = { requestedBy: ME, note: "Updated to v" + t.version }; save(); }
        opts.onSaved && opts.onSaved(t); return;
      }
      var goGlobal = visibility === "global";
      var nt = T(Object.assign(meta, { id: uid("tm"), teamId: S.team, owner: ME, editPolicy: editPolicy, html: finalHtml, fields: finalFields, theme: clone(theme), colors: [], createdAt: Date.now(), updatedAt: Date.now(), visibility: goGlobal ? "global" : "team", globalStatus: goGlobal ? (isAdmin() ? "approved" : "pending") : null, approvedVersion: goGlobal && isAdmin() ? 1 : null, review: goGlobal && !isAdmin() ? { requestedBy: ME, note: "" } : null, source: { lander: opts.landerName, variant: opts.variantName } }));
      S.templates.push(nt); save(); root._close();
      toast((goGlobal && !isAdmin() ? "Template saved to your team and sent for Global review." : "Template saved.") + ' <a href="templates.html">Open Templates →</a>', 4500);
      opts.onSaved && opts.onSaved(nt);
    };
  }

  /* ───────── template actions shared by gallery + preview ───────── */
  function cloneTo(t) {
    var v = viewOf(t);
    var c = T({ id: uid("tm"), name: t.name + " (copy)", description: t.description, teamId: S.team, owner: ME, html: v.html, fields: clone(v.fields), theme: clone(v.theme), formats: t.formats.slice(), click: t.click, colors: t.colors.slice(), style: t.style.slice(), vertical: t.vertical.slice(), createdAt: Date.now(), updatedAt: Date.now(), clonedFrom: { id: t.id, name: t.name, version: v.version } });
    S.templates.push(c); save(); return c;
  }
  function requestGlobal(t, note) {
    t.visibility = "global";
    if (isAdmin()) { t.globalStatus = "approved"; t.approvedVersion = t.version; t.review = null; }
    else { t.globalStatus = "pending"; t.review = { requestedBy: ME, note: note || "" }; }
    save();
  }
  function review(t, approve, reason) {
    if (approve) { t.globalStatus = "approved"; t.approvedVersion = t.version; t.review = Object.assign({}, t.review, { reviewedBy: ME }); }
    else { t.globalStatus = "rejected"; t.review = Object.assign({}, t.review, { reviewedBy: ME, reason: reason }); if (!t.approvedVersion) t.visibility = "team"; }
    save();
  }
  function withdraw(t) { t.visibility = "team"; t.globalStatus = null; t.approvedVersion = null; t.review = null; save(); }
  function remove(t) { S.templates = S.templates.filter(function (x) { return x !== t; }); save(); }
  function setState(p) { Object.assign(S, p); save(); }

  w.NexusTemplates = {
    ME: ME, TEAMS: TEAMS, FORMATS: FORMATS, FIELD_TYPES: FIELD_TYPES, SOURCES: SOURCES, TOKENS: TOKENS, BRAND_KITS: BRAND_KITS, PH_URL: PH_URL, srcOf: srcOf, applyTheme: applyTheme,
    state: function () { return S; }, setState: setState, save: save, reset: reset,
    get: get, viewOf: viewOf, canSee: canSee, canEdit: canEdit, canDelete: canDelete, isAdmin: isAdmin, teamName: teamName,
    applyFields: applyFields, convertAndDetect: convertAndDetect, placeholderIssues: placeholderIssues,
    openUse: openUse, openFieldsEditor: openFieldsEditor, modal: modal, previewPane: previewPane, wireDevice: wireDevice,
    cloneTo: cloneTo, requestGlobal: requestGlobal, review: review, withdraw: withdraw, remove: remove,
    esc: esc, ago: ago, toast: toast, uid: uid
  };
})(window);

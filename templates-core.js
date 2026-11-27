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
  var FIELD_TYPES = { text: "Text", paragraph: "Paragraph", url: "Link (URL)", image: "Image", color: "Colour", phone: "Phone" };
  var BRAND_KEYS = ["publisher_name", "theme_color", "logo", "cta_url", "phone"];
  var PH_URL = "https://example.com";
  var PH_PHONE = "(202) 555-0100";
  var DEALS = [
    { id: "", name: "No deal (use CTA URL field)" },
    { id: "d-auto", name: "SelectQuote · Auto Insurance", url: "https://trk.pmsrv.co/v2/trk?adid=SfAuto01&sub={{route}}" },
    { id: "d-wit", name: "HomeBuddy · Walk-in Tubs", url: "https://trk.pmsrv.co/v2/trk?adid=Xk9pLmTu&sub={{route}}" },
    { id: "d-roof", name: "HomeBuddy · Roofing", url: "https://trk.pmsrv.co/v2/trk?adid=QwRoof01&sub={{route}}" }
  ];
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
      doc.querySelectorAll('[data-field~="' + f.key + '"]').forEach(function (el) {
        if (f.type === "url") { if (el.tagName === "A") el.setAttribute("href", v); else el.setAttribute("data-href", v); }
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
    // — theme colour —
    var full = doc.documentElement.outerHTML, m = full.match(/var\(--field-theme_color,\s*(#[0-9a-fA-F]{3,6})\)/);
    if (m) push({ key: "theme_color", label: "Theme colour", type: "color", default: m[1] });
    else {
      var css = Array.prototype.map.call(doc.querySelectorAll("style"), function (s) { return s.textContent; }).join("\n"), counts = {};
      (css.match(/background(?:-color)?\s*:\s*#[0-9a-fA-F]{3,6}\b/g) || []).forEach(function (x) { var hx = x.match(/#[0-9a-fA-F]{3,6}/)[0].toLowerCase(); if (!isNeutral(hx)) counts[hx] = (counts[hx] || 0) + 1; });
      var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      if (top) {
        var re = new RegExp(top, "gi");
        doc.querySelectorAll("style").forEach(function (s) { s.textContent = s.textContent.replace(re, "var(--field-theme_color," + top + ")"); });
        push({ key: "theme_color", label: "Theme colour", type: "color", default: top });
      }
    }
    fields.forEach(function (f) { f.enabled = true; });
    return { html: ser(doc), fields: fields, removed: removed };
  }

  function placeholderIssues(html) {
    var out = [];
    if (/https?:\/\/example\.com/i.test(html)) out.push({ code: "template_placeholder_links", msg: "This page still has template placeholder links — set real destinations before publishing", fix: "Set destination" });
    if (html.indexOf(PH_PHONE) >= 0 || html.indexOf("tel:+12025550100") >= 0) out.push({ code: "template_placeholder_phone", msg: "This page still has the sample phone number", fix: "Edit page" });
    if (/data-template-slot=/.test(html)) out.push({ code: "unbound_template_slots", msg: "Choose a widget for the template widget slot", fix: "Choose widget" });
    return out;
  }

  /* ───────── seed templates (fictional brands, placeholders only) ───────── */
  var BASE = "body{margin:0;font-family:Georgia,serif;color:#222;background:#fff}.wrap{max-width:760px;margin:0 auto;padding:0 20px}header{border-bottom:1px solid #eee;padding:14px 0}header .wrap{display:flex;align-items:center;gap:12px}.brand{font-family:Arial;font-weight:700;font-size:18px}h1{font-size:34px;line-height:1.15;margin:26px 0 10px}.by{font-family:Arial;font-size:13px;color:#777}p{font-size:18px;line-height:1.6}.hero{width:100%;height:220px;border-radius:10px;background:linear-gradient(135deg,#dfe7e5,#f4f1ea);margin:18px 0}.cta{display:block;text-align:center;font-family:Arial;font-weight:700;font-size:20px;color:#fff;text-decoration:none;padding:16px;border-radius:10px;margin:24px 0;background:var(--field-theme_color,#1f6feb)}footer{font-family:Arial;font-size:12px;color:#888;border-top:1px solid #eee;padding:18px 0;margin-top:30px}";
  function page(css, body) { return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + BASE + css + "</style></head><body>" + body + "</body></html>"; }
  var F = {
    publisher_name: function (d) { return { key: "publisher_name", label: "Publisher name", type: "text", default: d, required: true }; },
    logo: function (d) { return { key: "logo", label: "Logo", type: "image", default: d }; },
    cta_url: function () { return { key: "cta_url", label: "CTA URL", type: "url", default: PH_URL, required: true, help: "Only CTA links get this. Macros like {{route}} are kept." }; },
    cta_text: function (d) { return { key: "cta_text", label: "CTA button text", type: "text", default: d }; },
    theme_color: function (d) { return { key: "theme_color", label: "Theme colour", type: "color", default: d }; },
    headline: function (d) { return { key: "headline", label: "Headline", type: "paragraph", default: d }; },
    phone: function () { return { key: "phone", label: "Phone number", type: "phone", default: PH_PHONE, required: true }; }
  };

  var H_NEWS = page(".tag{display:inline-block;font-family:Arial;font-size:12px;font-weight:700;color:var(--field-theme_color,#1f6feb);text-transform:uppercase;letter-spacing:.06em;margin-top:22px}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("The Daily Ledger", "#1f6feb") + '" height="32" alt="logo"></div></header><div class="wrap"><span class="tag">Consumer report</span><h1 data-field="headline heroHeadline">Homeowners Who Compare Every Year Pay Far Less — Here\'s Why</h1><div class="by">By <span data-field="author_name">Mara Ellison</span> · Updated today</div><div class="hero"></div><p data-field="heroSubheadline">Most households renew without checking. A two-minute comparison is often enough to find a better price.</p><p>Here is what changed this year, and how to check in under two minutes.</p><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Compare Prices →</a></div><footer><div class="wrap">© 2026 <span data-field="publisher_name">The Daily Ledger</span> · Advertisement</div></footer>');
  var H_QUIZ = page(".q{background:#f6f8fb;border-radius:14px;padding:24px;margin:24px 0;font-family:Arial}.q h2{margin:0 0 14px;font-size:20px}.opt{display:block;width:100%;text-align:left;padding:14px;margin:8px 0;border:2px solid #dde3ea;border-radius:10px;background:#fff;font-size:16px}.bar{height:6px;background:#e3e8ee;border-radius:4px;margin-bottom:16px}.bar i{display:block;width:50%;height:100%;background:var(--field-theme_color,#0e9f6e);border-radius:4px}.cta{background:var(--field-theme_color,#0e9f6e)}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Clearpath Guides</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Answer 2 Quick Questions to See Your Options</h1><div class="q"><div class="bar"><i></i></div><h2>Do you own your home?</h2><button class="opt">Yes, I own</button><button class="opt">No, I rent</button></div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See My Options</a></div><footer><div class="wrap">© <span data-field="publisher_name">Clearpath Guides</span></div></footer>');
  var H_PPC = page("body{background:#f4f7f9}.panel{background:#fff;border-radius:14px;padding:26px;margin:24px 0;box-shadow:0 2px 12px rgba(0,0,0,.06);text-align:center}.call{display:inline-block;background:var(--field-theme_color,#c2410c);color:#fff;font:700 24px Arial;padding:18px 30px;border-radius:50px;text-decoration:none}.hours{font-family:Arial;font-size:13px;color:#777;margin-top:10px}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("BenefitLine", "#c2410c") + '" height="32" alt="logo"></div></header><div class="wrap"><div class="panel"><h1 data-field="headline heroHeadline">Seniors: Check If You Qualify for Extra Benefits This Year</h1><p>Speak with a licensed agent about plans in your zip code.</p><a class="call" data-field="phone" href="tel:+12025550100">' + PH_PHONE + '</a><div class="hours" data-field="call_hours">Mon–Fri 8am–8pm ET · TTY 711</div></div></div><footer><div class="wrap"><span data-field="disclaimer">Not affiliated with any government agency.</span> © <span data-field="publisher_name">BenefitLine</span></div></footer>');
  var H_LIST = page(".item{display:flex;gap:16px;border-bottom:1px solid #eee;padding:18px 0}.num{flex:none;width:44px;height:44px;border-radius:50%;background:var(--field-theme_color,#7c3aed);color:#fff;font:700 20px Arial;display:flex;align-items:center;justify-content:center}.item h3{margin:0 0 4px;font-size:20px}.item p{margin:0;font-size:16px}.cta{background:var(--field-theme_color,#7c3aed)}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Northwind Notes</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">5 Monthly Bills Most Households Can Lower</h1><div class="item"><div class="num">1</div><div><h3>Home insurance</h3><p>Prices vary widely between carriers.</p></div></div><div class="item"><div class="num">2</div><div><h3>Internet</h3><p>New-customer pricing beats loyalty.</p></div></div><div class="item"><div class="num">3</div><div><h3>Phone plan</h3><p>Prepaid plans cost far less.</p></div></div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Start Saving →</a></div><footer><div class="wrap">© <span data-field="publisher_name">Northwind Notes</span></div></footer>');
  var H_KB = page(".kb{border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;margin:20px 0;font-family:Arial}.kb a{display:flex;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #eee;color:#111;text-decoration:none;font-size:17px}.kb a:after{content:'›';color:var(--field-theme_color,#2563eb);font-size:22px}",
    '<header><div class="wrap"><span class="brand" data-field="publisher_name">Searchwise</span></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Popular Searches This Week</h1><p data-field="heroSubheadline">Tap a topic to see current options.</p><div class="kb" data-template-slot="kb_1" data-template-sample=\'{"keywords":["Sample topic one","Sample topic two","Sample topic three"]}\'><a href="' + PH_URL + '/?offer=1">Sample topic one</a><a href="' + PH_URL + '/?offer=2">Sample topic two</a><a href="' + PH_URL + '/?offer=3">Sample topic three</a></div></div><footer><div class="wrap">© <span data-field="publisher_name">Searchwise</span></div></footer>');
  var H_CMP = page("table{width:100%;border-collapse:collapse;font-family:Arial;margin:20px 0}td,th{border-bottom:1px solid #eee;padding:12px;text-align:left}th{background:#f7f7f7}.win{background:color-mix(in srgb,var(--field-theme_color,#0f766e) 12%,#fff);font-weight:700}.cta{background:var(--field-theme_color,#0f766e)}",
    '<header><div class="wrap"><img data-field="logo" src="' + logo("Fairview Review", "#0f766e") + '" height="32" alt="logo"></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Plan A vs Plan B: Which One Saves More?</h1><table><tr><th></th><th>Plan A</th><th>Plan B</th></tr><tr><td>Monthly price</td><td class="win">$29</td><td>$41</td></tr><tr><td>Setup fee</td><td class="win">$0</td><td>$99</td></tr><tr><td>Contract</td><td class="win">None</td><td>12 months</td></tr></table><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See Plan A Pricing</a></div><footer><div class="wrap">© <span data-field="publisher_name">Fairview Review</span></div></footer>');
  var H_TUB = page(".box{border:2px solid var(--field-theme_color,#b5532a);border-radius:10px;padding:16px 18px;margin:22px 0;font-family:Arial}.cta{background:var(--field-theme_color,#b5532a)}",
    '<header><div class="wrap"><img data-field="logo" src="' + LOGO_PH + '" height="32" alt="logo"></div></header><div class="wrap"><h1 data-field="headline heroHeadline">Why Seniors Are Replacing Their Bathtubs With This</h1><div class="by">From the editors of <span data-field="publisher_name">Senior Living Today</span></div><div class="hero"></div><p>Every year, millions of older adults are hurt stepping over a tub wall. New walk-in tubs install in a day.</p><div class="box"><b>Who qualifies?</b> Homeowners 60+ in participating zip codes.</div><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">Get My Free Estimate</a></div><footer><div class="wrap"><span data-field="disclaimer">This is an advertisement and not a news publication.</span></div></footer>');
  var H_GUT = page(".hero2{background:var(--field-theme_color,#0f5c4f);color:#fff;padding:40px 24px;text-align:center;font-family:Arial}.hero2 h1{color:#fff;margin:0 0 10px}.cta{background:#f59f00;color:#1d2a2a;display:inline-block;padding:14px 28px}",
    '<header><div class="wrap"><span class="site-name brand" data-field="publisher_name">HomeGuard Report</span></div></header><div class="hero2"><h1 data-field="headline heroHeadline">Gutter Guards Cost Less Than Most Homeowners Think</h1><p data-field="subheadline">See the 2026 price for your home size in 60 seconds.</p><a class="cta" data-field="cta_url cta_text" href="' + PH_URL + '">See My Price</a></div><div class="wrap"><p>No more ladder cleaning. Installed in one day by local pros.</p></div>');
  var H_TX = H_NEWS.replace("Homeowners Who Compare Every Year Pay Far Less — Here's Why", "Texas Drivers: New Rule Lowers Car Insurance for Safe Drivers").replace(logo("The Daily Ledger", "#1f6feb"), LOGO_PH).replace(/The Daily Ledger/g, "DriveSmart Daily");

  function T(o) {
    var now = Date.now();
    var base = { description: "", scope: "team", visibility: "team", globalStatus: null, approvedVersion: null, review: null, teamId: null, owner: null, editPolicy: "owner", formats: [], click: "single", colors: [], style: [], vertical: [], version: 1, uses: { fill: 0, generate: 0 }, createdAt: now - 20 * DAY, updatedAt: now - 3 * DAY };
    var t = Object.assign(base, o);
    t.versions = t.versions || [{ version: t.version, html: t.html, fields: clone(t.fields), savedAt: t.updatedAt, savedBy: t.owner || "Seed" }];
    return t;
  }
  function seed() {
    var fNews = [F.publisher_name("The Daily Ledger"), F.logo(logo("The Daily Ledger", "#1f6feb")), F.cta_url(), F.cta_text("Compare Prices →"), F.theme_color("#1f6feb"), F.headline("Homeowners Who Compare Every Year Pay Far Less — Here's Why"), { key: "author_name", label: "Author byline", type: "text", default: "Mara Ellison" }];
    var tx = T({ id: "tm-tx", name: "TX safe-driver rate alert", teamId: "t-ins", owner: ME, editPolicy: "team", formats: ["Advertorial"], colors: ["Blue"], style: ["Editorial"], vertical: ["Insurance"], html: H_TX, version: 2, uses: { fill: 6, generate: 2 }, updatedAt: Date.now() - DAY, clonedFrom: { id: "sys-news", name: "Advertorial · News", version: 1 },
      fields: [F.publisher_name("DriveSmart Daily"), F.logo(LOGO_PH), F.cta_url(), F.cta_text("Compare Prices →"), F.theme_color("#1f6feb"), F.headline("Texas Drivers: New Rule Lowers Car Insurance for Safe Drivers")] });
    tx.versions = [{ version: 1, html: H_TX.replace("Texas Drivers", "TX Drivers"), fields: clone(tx.fields), savedAt: Date.now() - 6 * DAY, savedBy: ME }, { version: 2, html: H_TX, fields: clone(tx.fields), savedAt: Date.now() - DAY, savedBy: "Raj" }];
    return [
      T({ id: "sys-news", name: "Advertorial · News", scope: "system", formats: ["Advertorial"], colors: ["Blue"], style: ["Editorial"], html: H_NEWS, fields: fNews, uses: { fill: 31, generate: 54 } }),
      T({ id: "sys-quiz", name: "Quiz · 2-step with progress", scope: "system", formats: ["Quiz"], click: "multi", colors: ["Green"], style: ["Minimalist"], html: H_QUIZ, uses: { fill: 9, generate: 40 },
        fields: [F.publisher_name("Clearpath Guides"), F.cta_url(), F.cta_text("See My Options"), F.theme_color("#0e9f6e"), F.headline("Answer 2 Quick Questions to See Your Options")] }),
      T({ id: "sys-ppc", name: "Pay-per-call · Urgency hero", scope: "system", formats: ["Pay-per-call"], colors: ["Orange"], style: ["Bold"], vertical: ["Health"], html: H_PPC, uses: { fill: 14, generate: 11 },
        fields: [F.publisher_name("BenefitLine"), F.logo(logo("BenefitLine", "#c2410c")), F.phone(), F.theme_color("#c2410c"), F.headline("Seniors: Check If You Qualify for Extra Benefits This Year"), { key: "call_hours", label: "Call hours", type: "text", default: "Mon–Fri 8am–8pm ET · TTY 711" }, { key: "disclaimer", label: "Disclaimer", type: "paragraph", default: "Not affiliated with any government agency.", locked: true }] }),
      T({ id: "sys-list", name: "Listicle · Ranked cards", scope: "system", formats: ["Listicle"], colors: ["Purple"], style: ["Playful"], html: H_LIST, uses: { fill: 4, generate: 22 },
        fields: [F.publisher_name("Northwind Notes"), F.cta_url(), F.cta_text("Start Saving →"), F.theme_color("#7c3aed"), F.headline("5 Monthly Bills Most Households Can Lower")] }),
      T({ id: "sys-kb", name: "Keyword block · Multi-keyword list", scope: "system", formats: ["Keyword block"], click: "multi", colors: ["Blue"], style: ["Minimalist"], html: H_KB, uses: { fill: 2, generate: 19 },
        fields: [F.publisher_name("Searchwise"), F.theme_color("#2563eb"), F.headline("Popular Searches This Week")] }),
      T({ id: "sys-cmp", name: "Comparison · This vs that", scope: "system", formats: ["Comparison"], colors: ["Teal"], style: ["Corporate"], html: H_CMP, uses: { fill: 3, generate: 8 },
        fields: [F.publisher_name("Fairview Review"), F.logo(logo("Fairview Review", "#0f766e")), F.cta_url(), F.cta_text("See Plan A Pricing"), F.theme_color("#0f766e"), F.headline("Plan A vs Plan B: Which One Saves More?")] }),
      T({ id: "gl-tub", name: "Walk-in tub advertorial", teamId: "t-home", owner: "Irfan", visibility: "global", globalStatus: "approved", approvedVersion: 1, formats: ["Advertorial"], colors: ["Orange"], style: ["Editorial"], vertical: ["Home services"], html: H_TUB, uses: { fill: 17, generate: 5 },
        fields: [F.publisher_name("Senior Living Today"), F.logo(LOGO_PH), F.cta_url(), F.cta_text("Get My Free Estimate"), F.theme_color("#b5532a"), F.headline("Why Seniors Are Replacing Their Bathtubs With This"), { key: "disclaimer", label: "Disclaimer", type: "paragraph", default: "This is an advertisement and not a news publication.", locked: true }] }),
      T({ id: "gl-gut", name: "Gutter price reveal", teamId: "t-home", owner: "Irfan", visibility: "global", globalStatus: "pending", review: { requestedBy: "Irfan", note: "Our best gutter page — 2.1% CTR on 400k impressions" }, formats: ["Advertorial"], colors: ["Green"], style: ["Bold"], vertical: ["Home services"], html: H_GUT, uses: { fill: 3, generate: 0 }, updatedAt: Date.now() - 2 * DAY,
        fields: [F.publisher_name("HomeGuard Report"), F.cta_url(), F.cta_text("See My Price"), F.theme_color("#0f5c4f"), F.headline("Gutter Guards Cost Less Than Most Homeowners Think"), { key: "subheadline", label: "Subheadline", type: "paragraph", default: "See the 2026 price for your home size in 60 seconds." }] }),
      tx
    ];
  }

  /* ───────── store ───────── */
  var KEY = "nexus.templates.proto.v2", mem = null;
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
      if (v) return { html: v.html, fields: v.fields, version: v.version };
    }
    return { html: t.html, fields: t.fields, version: t.version };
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

  /* ───────── field inputs ───────── */
  function fieldInput(f, value, dataAttr, disabled) {
    var v = esc(value == null ? "" : value), a = dataAttr + (disabled ? " disabled" : ""), req = f.required ? " *" : "";
    var help = f.help ? '<span class="tpl-hint">' + esc(f.help) + "</span>" : "";
    if (f.locked) return '<div class="tpl-field"><label>🔒 ' + esc(f.label) + '</label><textarea disabled>' + v + '</textarea><span class="tpl-hint">Locked by the template owner. Kept word for word.</span></div>';
    if (f.type === "color") return '<div class="tpl-field"><label>' + esc(f.label) + req + '</label><div class="tpl-colorrow"><input type="color" ' + a + ' value="' + v + '"><input type="text" ' + a + ' value="' + v + '" style="flex:1"></div>' + help + "</div>";
    if (f.type === "paragraph") return '<div class="tpl-field"><label>' + esc(f.label) + req + "</label><textarea " + a + ">" + v + "</textarea>" + help + "</div>";
    if (f.type === "image") return '<div class="tpl-field"><label>' + esc(f.label) + req + '</label><div class="tpl-colorrow"><img src="' + v + '" data-thumb style="height:34px;max-width:150px;border:1px solid var(--border-strong);border-radius:6px;background:#fff"><input type="file" accept="image/*" ' + a + ' style="font-size:12px"></div><span class="tpl-hint">Uploads go to workspace assets. Swaps every place it appears.</span></div>';
    return '<div class="tpl-field"><label>' + esc(f.label) + req + '</label><input type="' + (f.type === "url" ? "url" : "text") + '" ' + a + ' value="' + v + '">' + help + "</div>";
  }
  function validate(f, v) {
    if (f.locked) return null;
    var s = String(v == null ? "" : v).trim();
    if (f.required && !s) return f.label + " is required";
    if (!s) return null;
    if (f.type === "url" && !/^https?:\/\//i.test(s)) return f.label + " must start with http:// or https://";
    if (f.type === "phone" && s.replace(/\D/g, "").length < 7) return f.label + " doesn't look like a phone number";
    if (f.type === "color" && !/^#[0-9a-fA-F]{3,8}$|^rgb|^hsl/.test(s)) return f.label + " must be a colour like #1f6feb";
    return null;
  }

  /* ───────── Use dialog (v1 §3.2 + v2 §3.2) ───────── */
  /** opts: {ids:[...], target:{type:'new'} | {type:'existing', landerName, existingCount}, onDone(result)} */
  function openUse(opts) {
    var temps = opts.ids.map(get).filter(Boolean);
    var target = opts.target || { type: "new" };
    var maxVariants = target.type === "existing" ? Math.max(0, 5 - (target.existingCount || 0)) : 5;
    if (target.type === "existing" && temps.length > maxVariants) { toast("This lander has room for " + maxVariants + " more variant(s). Pick fewer templates."); return; }
    var mode = temps.length === 1 ? "fill" : "generate", deal = "", activeIdx = 0, count = 1;
    var views = temps.map(viewOf);
    var values = temps.map(function (t, i) { var o = {}; views[i].fields.forEach(function (f) { o[f.key] = f.default; }); return o; });
    if (opts.initialValues && temps.length === 1) { Object.keys(opts.initialValues).forEach(function (k) { if (k in values[0]) values[0][k] = opts.initialValues[k]; }); }
    if (opts.mode) mode = opts.mode;
    var keyCount = {}; views.forEach(function (v) { v.fields.forEach(function (f) { keyCount[f.key] = (keyCount[f.key] || 0) + 1; }); });
    function isShared(k) { return temps.length > 1 && keyCount[k] > 1; }
    var ws = WORKSPACES[S.team];

    var body = previewPane('<span class="tpl-seg" data-ptabs style="margin-left:8px"></span>') + '<div class="tpl-side" data-side></div>';
    var root = modal({ title: temps.length === 1 ? "Use “" + esc(temps[0].name) + "”" : "Use " + temps.length + " templates", sub: target.type === "existing" ? "Adding variants to <b>" + esc(target.landerName) + "</b> · existing variants and settings are not touched" : "Creates a new lander in " + esc(teamName(S.team)),
      body: body, foot: '<span class="tpl-meta" data-footnote style="margin-right:auto"></span><button class="btn" data-close>Cancel</button><button class="btn btn--black" data-go>Create</button>' });
    wireDevice(root);
    var pv = root.querySelector("[data-pv]"), side = root.querySelector("[data-side]"), wrap = root.querySelector("[data-pvwrap]");

    function brandFields(view) { return view.fields.filter(function (f) { return BRAND_KEYS.indexOf(f.key) >= 0 || f.locked; }); }
    function shownFields(i) { return mode === "fill" ? views[i].fields : brandFields(views[i]); }
    function dealUrl() { var d = DEALS.find(function (x) { return x.id === deal; }); return d && d.url; }
    function effective(i) { var v = Object.assign({}, values[i]); if (dealUrl()) v.cta_url = dealUrl(); return v; }

    function renderPreview() {
      pv.srcdoc = applyFields(views[activeIdx].html, views[activeIdx].fields, effective(activeIdx));
      wrap.classList.toggle("is-dim", mode === "generate");
      root.querySelector("[data-pvlabel]").textContent = mode === "fill" ? "Live preview" : "Design reference — Gen writes new copy for your concept";
    }
    var timer; function refresh() { clearTimeout(timer); timer = setTimeout(renderPreview, 120); }

    function renderTabs() {
      var tabs = root.querySelector("[data-ptabs]");
      tabs.style.display = temps.length > 1 ? "" : "none";
      tabs.innerHTML = temps.map(function (t, i) { return '<button data-ti="' + i + '" class="' + (i === activeIdx ? "is-on" : "") + '">' + (i + 1) + ". " + esc(t.name.split("·")[0].trim().slice(0, 18)) + "</button>"; }).join("");
      tabs.querySelectorAll("[data-ti]").forEach(function (b) { b.onclick = function () { activeIdx = +b.dataset.ti; renderTabs(); renderPreview(); }; });
    }

    function renderSide() {
      var h = '<div class="tpl-seg tpl-seg--full"><button data-mode="fill" class="' + (mode === "fill" ? "is-on" : "") + '">✎ Fill &amp; Use</button><button data-mode="generate" class="' + (mode === "generate" ? "is-on" : "") + '">✦ Generate for a concept</button></div>';
      h += '<div class="tpl-note">' + (mode === "fill" ? "Keeps the template’s page and copy. Fill in what makes it yours — no AI runs. You can still edit everything in the builder." : "Uses the template’s design. Gen writes new copy for your concept, using your brand fields below as fixed inputs.") + "</div>";
      h += '<div class="tpl-tchips">' + temps.map(function (t) { return '<span class="tpl-tchip">' + esc(t.name) + " <small class=\"tpl-meta\">v" + viewOf(t).version + "</small></span>"; }).join("") + "</div>";
      if (target.type === "new") {
        h += '<div class="tpl-field"><label>Lander name *</label><input type="text" data-lname value="' + esc(ME + "-" + today()) + '"></div>';
        h += '<div class="tpl-field"><label>Workspace</label><select data-ws>' + ws.map(function (x) { return "<option>" + esc(x) + "</option>"; }).join("") + '</select><span class="tpl-hint">Team: ' + esc(teamName(S.team)) + "</span></div>";
      } else {
        h += '<div class="tpl-note tpl-note--ok">Room for ' + maxVariants + " more variant(s) on this lander.</div>";
      }
      if (mode === "generate") {
        h += '<div class="tpl-field"><label>Concept *</label><textarea data-concept placeholder="e.g. walk-in tubs for seniors on a fixed income"></textarea><span class="tpl-hint">One prompt runs on every selected template.</span></div>';
        if (temps.length === 1) h += '<div class="tpl-field"><label>Variants</label><select data-count>' + [1, 2, 3, 4, 5].filter(function (n) { return n <= maxVariants; }).map(function (n) { return '<option value="' + n + '"' + (n === count ? " selected" : "") + ">" + n + " copy variant" + (n > 1 ? "s" : "") + "</option>"; }).join("") + "</select></div>";
      }
      h += '<div class="tpl-field"><label>Deal (optional)</label><select data-deal>' + DEALS.map(function (d) { return '<option value="' + d.id + '"' + (d.id === deal ? " selected" : "") + ">" + esc(d.name) + "</option>"; }).join("") + '</select><span class="tpl-hint">A deal sets every CTA link and wins over the CTA URL field.</span></div>';
      var kbCount = views.filter(function (v) { return /data-template-slot=/.test(v.html); }).length;
      if (kbCount) h += '<div class="tpl-field"><label>Keyword-block widget (optional)</label><select><option>Leave the keyword block out</option><option>Auto insurance KB · 6 keywords</option><option>Walk-in tubs KB · 4 keywords</option></select><span class="tpl-hint">Picked widget goes into the template’s keyword block, keeping its design.</span></div>';

      // fields
      var sharedKeys = [], sharedDone = {};
      if (temps.length > 1) temps.forEach(function (t, i) { shownFields(i).forEach(function (f) { if (isShared(f.key) && !sharedDone[f.key]) { sharedDone[f.key] = 1; sharedKeys.push({ f: f, i: i }); } }); });
      h += '<div class="tpl-sec"><span>' + (mode === "fill" ? "Template fields" : "Brand fields") + "</span></div>";
      if (sharedKeys.length) h += '<div class="tpl-group"><div class="tpl-group__title">Shared by all selected templates</div>' + sharedKeys.map(function (x) { return fieldInput(x.f, values[x.i][x.f.key], 'data-fk="' + x.f.key + '" data-ft="*"', x.f.key === "cta_url" && !!deal); }).join("") + "</div>";
      temps.forEach(function (t, i) {
        var own = shownFields(i).filter(function (f) { return !isShared(f.key); });
        if (!own.length) return;
        h += (temps.length > 1 ? '<div class="tpl-group"><div class="tpl-group__title">' + esc(t.name) + "</div>" : "") + own.map(function (f) { return fieldInput(f, values[i][f.key], 'data-fk="' + f.key + '" data-ft="' + i + '"', f.key === "cta_url" && !!deal); }).join("") + (temps.length > 1 ? "</div>" : "");
      });
      if (!sharedKeys.length && !temps.some(function (t, i) { return shownFields(i).length; })) h += '<div class="tpl-meta">This template has no fields.</div>';
      h += '<div class="tpl-note tpl-note--warn">Not copied: tracking pixels, integrations, deals and page settings. They come from your workspace defaults, like any new lander.</div>';
      side.innerHTML = h;

      side.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { mode = b.dataset.mode; renderSide(); renderPreview(); }; });
      var dl = side.querySelector("[data-deal]"); dl.onchange = function () { deal = dl.value; renderSide(); refresh(); };
      var cn = side.querySelector("[data-count]"); if (cn) cn.onchange = function () { count = +cn.value; updateFoot(); };
      side.querySelectorAll("[data-fk]").forEach(function (inp) {
        var k = inp.dataset.fk, ti = inp.dataset.ft;
        function setVal(v) { temps.forEach(function (t, i) { if (ti === "*" ? views[i].fields.some(function (f) { return f.key === k; }) : String(i) === ti) values[i][k] = v; }); }
        if (inp.type === "file") {
          inp.onchange = function () { var file = inp.files[0]; if (!file) return; var r = new FileReader(); r.onload = function () { setVal(r.result); inp.parentNode.querySelector("[data-thumb]").src = r.result; refresh(); }; r.readAsDataURL(file); };
          return;
        }
        inp.oninput = function () {
          setVal(inp.value);
          side.querySelectorAll('[data-fk="' + k + '"][data-ft="' + ti + '"]').forEach(function (o) { if (o !== inp && o.type !== "file") o.value = inp.value; });
          inp.closest(".tpl-field").classList.remove("is-err"); refresh();
        };
      });
      updateFoot();
    }
    function updateFoot() {
      var n = mode === "generate" && temps.length === 1 ? count : temps.length;
      root.querySelector("[data-footnote]").textContent = n + " variant" + (n > 1 ? "s" : "") + " will be created · " + (mode === "fill" ? "no AI" : "generated by Gen");
      root.querySelector("[data-go]").textContent = mode === "fill" ? (target.type === "new" ? "Create lander" : "Add variants") : "Generate";
    }

    root.querySelector("[data-go]").onclick = function () {
      var errors = [];
      side.querySelectorAll(".tpl-field").forEach(function (f) { f.classList.remove("is-err"); });
      var lname = side.querySelector("[data-lname]"); if (lname && !lname.value.trim()) { errors.push("Lander name is required"); lname.closest(".tpl-field").classList.add("is-err"); }
      var concept = side.querySelector("[data-concept]"); if (concept && !concept.value.trim()) { errors.push("Concept is required"); concept.closest(".tpl-field").classList.add("is-err"); }
      temps.forEach(function (t, i) {
        shownFields(i).forEach(function (f) {
          if (f.key === "cta_url" && deal) return;
          var e = validate(f, values[i][f.key]);
          if (e) { errors.push(e); side.querySelectorAll('[data-fk="' + f.key + '"]').forEach(function (x) { x.closest(".tpl-field").classList.add("is-err"); }); }
        });
      });
      if (errors.length) { toast(esc(errors.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 3).join(" · "))); return; }
      var startN = target.type === "existing" ? (target.existingCount || 0) + 1 : 1;
      var result = { landerName: lname ? lname.value.trim() : target.landerName, workspace: side.querySelector("[data-ws]") ? side.querySelector("[data-ws]").value : null, mode: mode, variants: [] };
      if (mode === "fill") {
        temps.forEach(function (t, i) {
          result.variants.push({ id: uid("v"), name: "Variant " + (startN + i) + (temps.length > 1 ? " · " + t.name : ""), html: applyFields(views[i].html, views[i].fields, effective(i)),
            sourceTemplate: { templateId: t.id, templateName: t.name, templateVersion: views[i].version, mode: "fill", fieldValues: effective(i) } });
          t.uses.fill++;
        });
        save(); root._close(); opts.onDone && opts.onDone(result); return;
      }
      // generate (simulated)
      var jobs = [];
      temps.forEach(function (t, i) { var n = temps.length === 1 ? count : 1; for (var k = 0; k < n; k++) jobs.push({ t: t, i: i, k: k }); });
      side.innerHTML = '<div class="tpl-note">Generating ' + jobs.length + " variant(s) for “" + esc(concept.value.trim()) + '”. The template’s copy is never reused.</div><div class="tpl-progress">' + jobs.map(function (j, n) { return '<div class="tpl-progress__row"><span style="width:150px">Variant ' + (startN + n) + '</span><div class="tpl-progress__bar"><i data-bar="' + n + '"></i></div></div>'; }).join("") + "</div>";
      root.querySelector("[data-go]").disabled = true;
      var pct = 0, iv = setInterval(function () {
        pct += 12; side.querySelectorAll("[data-bar]").forEach(function (b, n) { b.style.width = Math.min(100, pct - n * 10) + "%"; });
        if (pct - jobs.length * 10 < 100) return;
        clearInterval(iv);
        jobs.forEach(function (j, n) {
          result.variants.push({ id: uid("v"), name: "Variant " + (startN + n) + (temps.length > 1 ? " · " + j.t.name : ""), html: simulateGen(views[j.i], effective(j.i), concept.value.trim(), j.k),
            sourceTemplate: { templateId: j.t.id, templateName: j.t.name, templateVersion: views[j.i].version, mode: "generate", fieldValues: effective(j.i) } });
          j.t.uses.generate++;
        });
        save(); root._close(); opts.onDone && opts.onDone(result);
      }, 140);
    };
    renderTabs(); renderSide(); renderPreview();
  }

  /** Prototype stand-in for Gen: keeps the design, writes new copy for the concept, applies brand fields. */
  function simulateGen(view, vals, concept, k) {
    var C = concept.charAt(0).toUpperCase() + concept.slice(1);
    var heads = [C + ": What Most People Don’t Check Before Buying", "Why More People Are Switching — " + C, C + " Prices Just Changed. Here’s What to Know", "The 60-Second Check Before You Commit to " + C, C + ": An Honest Look at Your Options"];
    var subs = ["We compared the most common options so you don’t have to. Here’s what stood out.", "A quick guide to what matters, what doesn’t, and where people overpay.", "Prices vary more than you’d expect. A short check can make a real difference."];
    var brand = BRAND_KEYS.concat(view.fields.filter(function (f) { return f.locked; }).map(function (f) { return f.key; }));
    var doc = parse(applyFields(view.html, view.fields.filter(function (f) { return brand.indexOf(f.key) >= 0; }), vals));
    doc.querySelectorAll('[data-field~="headline"]').forEach(function (e) { e.textContent = heads[k % heads.length]; });
    doc.querySelectorAll('[data-field~="subheadline"],[data-field~="heroSubheadline"]').forEach(function (e) { e.textContent = subs[k % subs.length]; });
    doc.querySelectorAll('[data-field~="cta_text"]').forEach(function (e) { e.textContent = ["See My Options →", "Check Prices", "Get Started"][k % 3]; });
    doc.querySelectorAll("p:not([data-field])").forEach(function (p, n) { if (n < 2) p.textContent = n === 0 ? "If you’re looking into " + concept + ", the details matter more than the headline price." : "Here’s a simple way to compare, based on what people in your situation usually need."; });
    return ser(doc);
  }

  /* ───────── Save as template / Edit fields (v1 §3.4–3.5, v2 §3.4–3.7) ───────── */
  /** opts: {mode:'create', html, landerName, variantName, onSaved} | {mode:'edit', id, onSaved} */
  function openFieldsEditor(opts) {
    var editing = opts.mode === "edit", t = editing ? get(opts.id) : null;
    var html, fields, removed = [];
    if (editing) { html = t.html; fields = clone(t.fields).map(function (f) { f.enabled = true; return f; }); }
    else { var r = convertAndDetect(opts.html); html = r.html; fields = r.fields; removed = r.removed; }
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
    side += '<div class="tpl-sec"><span>Configurable fields</span><button class="btn btn--sm" data-pick>⊕ Pick on page</button></div><div data-list></div>';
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
      t.version++; t.html = v.html; t.fields = clone(v.fields); t.updatedAt = Date.now();
      t.versions.push({ version: t.version, html: v.html, fields: clone(v.fields), savedAt: Date.now(), savedBy: ME });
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
      fields.push({ key: key, label: isImg ? "Image " + customN : "Text: “" + txt.slice(0, 26) + (txt.length > 26 ? "…" : "") + "”", type: isImg ? "image" : (txt.length > 80 ? "paragraph" : "text"), default: isImg ? el.getAttribute("src") : txt, enabled: true });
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
          '<div class="tpl-slot__row"><span class="tpl-slot__key">' + f.key + (missing ? " · not on page" : "") + '</span><span style="flex:1"></span><label><input type="checkbox" data-f="required"' + (f.required ? " checked" : "") + '> required</label><label><input type="checkbox" data-f="locked"' + (f.locked ? " checked" : "") + '> lock</label><button class="btn btn--ghost btn--sm" data-rm="' + i + '" title="Remove">✕</button></div>' +
          '<div class="tpl-slot__row">' + (f.type === "color" ? '<input type="color" data-f="default" value="' + esc(f.default) + '"><span class="tpl-meta">default ' + esc(f.default) + "</span>" : f.type === "image" ? '<img src="' + esc(f.default) + '" style="height:24px;max-width:150px;border:1px solid var(--border);border-radius:4px"><span class="tpl-meta">current image is the default</span>' : '<input type="text" data-f="default" value="' + esc(f.default) + '" style="flex:1" placeholder="default">') + "</div></div>";
      }).join("") || '<div class="tpl-meta">No fields yet. Use “Pick on page” to add one.</div>';
      list.querySelectorAll(".tpl-slot").forEach(function (card) {
        var f = fields[+card.dataset.i];
        card.querySelectorAll("[data-f]").forEach(function (inp) {
          inp.onchange = function () {
            var k = inp.dataset.f; f[k] = inp.type === "checkbox" ? inp.checked : inp.value;
            if (k === "enabled") card.classList.toggle("is-off", !f.enabled);
            if (k === "type") renderList();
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
    function count() { root.querySelector("[data-count]").textContent = fields.filter(function (f) { return f.enabled; }).length + " editable field(s)"; }
    renderList(); load();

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
        t.version++; t.html = finalHtml; t.fields = finalFields; t.updatedAt = Date.now();
        t.versions.push({ version: t.version, html: finalHtml, fields: clone(finalFields), savedAt: Date.now(), savedBy: ME });
        var reReview = t.visibility === "global" && t.globalStatus === "approved" && !isAdmin();
        if (t.visibility === "global" && isAdmin()) t.approvedVersion = t.version;
        save(); root._close();
        toast("Saved v" + t.version + "." + (reReview ? " Other teams keep seeing v" + t.approvedVersion + " until a template admin approves it." : " Landers already made from it keep their copy."), 4200);
        if (reReview) { t.globalStatus = "pending"; t.review = { requestedBy: ME, note: "Updated to v" + t.version }; save(); }
        opts.onSaved && opts.onSaved(t); return;
      }
      var goGlobal = visibility === "global";
      var nt = T(Object.assign(meta, { id: uid("tm"), teamId: S.team, owner: ME, editPolicy: editPolicy, html: finalHtml, fields: finalFields, colors: [], createdAt: Date.now(), updatedAt: Date.now(), visibility: goGlobal ? "global" : "team", globalStatus: goGlobal ? (isAdmin() ? "approved" : "pending") : null, approvedVersion: goGlobal && isAdmin() ? 1 : null, review: goGlobal && !isAdmin() ? { requestedBy: ME, note: "" } : null, source: { lander: opts.landerName, variant: opts.variantName } }));
      S.templates.push(nt); save(); root._close();
      toast((goGlobal && !isAdmin() ? "Template saved to your team and sent for Global review." : "Template saved.") + ' <a href="templates.html">Open Templates →</a>', 4500);
      opts.onSaved && opts.onSaved(nt);
    };
  }

  /* ───────── template actions shared by gallery + preview ───────── */
  function cloneTo(t) {
    var v = viewOf(t);
    var c = T({ id: uid("tm"), name: t.name + " (copy)", description: t.description, teamId: S.team, owner: ME, html: v.html, fields: clone(v.fields), formats: t.formats.slice(), click: t.click, colors: t.colors.slice(), style: t.style.slice(), vertical: t.vertical.slice(), createdAt: Date.now(), updatedAt: Date.now(), clonedFrom: { id: t.id, name: t.name, version: v.version } });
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
    ME: ME, TEAMS: TEAMS, FORMATS: FORMATS, FIELD_TYPES: FIELD_TYPES, PH_URL: PH_URL,
    state: function () { return S; }, setState: setState, save: save, reset: reset,
    get: get, viewOf: viewOf, canSee: canSee, canEdit: canEdit, canDelete: canDelete, isAdmin: isAdmin, teamName: teamName,
    applyFields: applyFields, convertAndDetect: convertAndDetect, placeholderIssues: placeholderIssues,
    openUse: openUse, openFieldsEditor: openFieldsEditor, modal: modal, previewPane: previewPane, wireDevice: wireDevice,
    cloneTo: cloneTo, requestGlobal: requestGlobal, review: review, withdraw: withdraw, remove: remove,
    esc: esc, ago: ago, toast: toast, uid: uid
  };
})(window);

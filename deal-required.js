/**
 * Deal on every variant and CTA (prototype).
 * The deal says who the click belongs to; the URL says where it goes. A custom URL never removes the deal.
 * Shared by index.html (Generate) and editor.html (Call to Action + Publish check).
 */
(function (global) {
  "use strict";
  var DRAFTS_KEY = "nexus.deals.drafts.v1", MAP_KEY = "nexus.variant.deals.v2", OLD_KEY = "nexus.variant.teamOffer.v1";
  var T = "https://trk.pmsrv.co/v2/trk?adid=";
  var DEALS = [
    { id: "to-hb-wis", adv: "HomeBuddy", name: "Walk-in showers", url: T + "RmWGqVoe&akey=cac2c3c0-d6d7-45b7-b3f0-3d107b37584f" },
    { id: "to-hb-wit", adv: "HomeBuddy", name: "Walk-in Tubs", url: T + "Xk9pLmTu&akey=b1c2d3e4-f5a6-7890-abcd-ef1234567890" },
    { id: "to-hb-roof", adv: "HomeBuddy", name: "Roofing", url: T + "QwRoof01&akey=a1b2c3d4" },
    { id: "to-bv-vin", adv: "BeenVerified", name: "VIN Search", url: T + "BvVin01&akey=z9y8x7w6" },
    { id: "to-sf-auto", adv: "SelectQuote", name: "Auto Insurance", url: T + "SfAuto01&akey=m1n2o3p4" },
    { id: "to-as-med", adv: "Assurance", name: "Medicare (call)", url: T + "AsMed01&akey=c4d5e6f7" }
  ];
  var REASONS = ["Deal URL maps to the wrong page", "No MAX URL yet", "Testing", "Other"];
  /* Left without a deal on purpose, so the publish check has something to catch. */
  var NO_DEAL = { "Summer Sale::Urgency countdown": true };
  var uid = 0;

  function esc(s) { return String(s == null ? "" : s).replace(/[<>&"']/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function deals() { return DEALS.concat(read(DRAFTS_KEY, [])); }
  function find(id) { return deals().find(function (d) { return d.id === id; }) || null; }
  function byName(n) { var d = deals().find(function (x) { return x.name.toLowerCase() === n.toLowerCase(); }); return d ? d.id : null; }
  function sub(d) { return d.draft ? "Draft deal, added from URL" : d.adv; }
  function parseUrl(v) {
    try { var u = new URL(String(v).trim()); return /^https?:$/.test(u.protocol) && u.hostname.indexOf(".") > 0 ? u : null; } catch (e) { return null; }
  }
  function campaign(u) { return u.searchParams.get("adid") || u.searchParams.get("cid") || ""; }
  function matches(u) {
    var out = [];
    deals().forEach(function (d) {
      var x = parseUrl(d.url); if (!x) return;
      if (campaign(u) && campaign(u) === campaign(x)) out.push({ deal: d, why: "Same campaign ID" });
      /* trk.pmsrv.co is shared by every advertiser, so its domain says nothing about the deal */
      else if (u.hostname !== "trk.pmsrv.co" && u.hostname === x.hostname && u.pathname.replace(/\/$/, "") === x.pathname.replace(/\/$/, "")) out.push({ deal: d, why: "Same domain and page" });
    });
    return out;
  }
  function freeName(name) {
    var taken = deals().map(function (d) { return d.name.toLowerCase(); }), n = name, i = 2;
    while (taken.indexOf(n.toLowerCase()) !== -1) n = name + " (" + i++ + ")";
    return n;
  }

  /* ---------- assignments: lander::variant → { deal, src, custom, reason, ctas } ---------- */
  function key(l, v) { return l + "::" + v; }
  function get(l, v) {
    var k = key(l, v), a = read(MAP_KEY, {})[k];
    if (a) return a;
    var id = read(OLD_KEY, {})[k];
    if (!id && !NO_DEAL[k] && global.NexusDealLanders) {
      var cat = global.NexusDealLanders.catalog.find(function (x) { return x.name === l; });
      if (cat && cat.variants.some(function (x) { return x.name === v; })) id = cat.teamOfferId;
    }
    return { deal: find(id) ? id : null, src: "deal", custom: "", reason: "", ctas: {} };
  }
  function set(l, v, patch) {
    var all = read(MAP_KEY, {}); all[key(l, v)] = Object.assign({}, get(l, v), patch); write(MAP_KEY, all);
  }
  function rename(l, from, to) {
    var a = get(l, from), all = read(MAP_KEY, {}); delete all[key(l, from)]; all[key(l, to)] = a; write(MAP_KEY, all);
  }
  function status(l, v) {
    var a = get(l, v), d = find(a.deal);
    if (!d) return { kind: "none", label: "No deal", cls: "badge--archived", title: "No deal", detail: "Choose a deal to publish this variant" };
    var other = Object.keys(a.ctas || {}).map(function (n) { var x = find(a.ctas[n]); return x ? "CTA " + n + ": " + x.name : ""; }).filter(Boolean).join(", ");
    var drafts = [d].concat(Object.keys(a.ctas || {}).map(function (n) { return find(a.ctas[n]); })).some(function (x) { return x && x.draft; });
    var tail = other ? ". " + other : "", custom = a.src === "custom" && parseUrl(a.custom);
    if (drafts) return { kind: "draft", label: "Draft deal", cls: "badge--draft", title: d.name, detail: "Can publish. Left out of MAX and buy sources until complete" + tail };
    if (custom) return { kind: "custom", label: "Custom URL", cls: "badge--unpublished", title: d.name, detail: "Reason: " + (a.reason || REASONS[0]) + tail };
    return { kind: "ready", label: "Ready", cls: "badge--published", title: d.name, detail: "All CTAs use the deal URL" + tail };
  }

  /* ---------- picker ---------- */
  function picker(host, o) {
    var id = "dr-panel-" + (++uid), d = find(o.value);
    host.innerHTML = '<div class="dr-picker"><button type="button" class="dr-picker__btn" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(o.label || "Deal") + ": " + esc(d ? d.name : "not chosen") + '"><span class="dr-picker__text">' +
      (d ? "<strong>" + esc(d.name) + "</strong><small>" + esc(sub(d)) + "</small>" : "<span>" + esc(o.placeholder || "Choose deal") + "</span>") + '</span>' + (d && d.draft ? '<span class="badge badge--draft">Draft</span>' : "") + '<span aria-hidden="true">▾</span></button>' +
      '<div class="dr-picker__panel" id="' + id + '" hidden><input type="search" class="dr-picker__search" placeholder="Search deals" aria-label="Search deals"><div class="dr-picker__list"></div><button type="button" class="dr-picker__add">+ Add deal from URL</button></div></div>';
    var root = host.firstChild, btn = root.querySelector(".dr-picker__btn"), panel = root.querySelector(".dr-picker__panel"), search = root.querySelector("input"), list = root.querySelector(".dr-picker__list");
    function draw() {
      var q = search.value.trim().toLowerCase();
      var rows = deals().filter(function (x) { return !q || (x.name + " " + sub(x)).toLowerCase().indexOf(q) !== -1; });
      list.innerHTML = rows.map(function (x) { return '<button type="button" class="dr-opt' + (x.id === o.value ? " is-on" : "") + '" data-id="' + esc(x.id) + '"><span class="dr-picker__text"><strong>' + esc(x.name) + "</strong><small>" + esc(sub(x)) + "</small></span>" + (x.draft ? '<span class="badge badge--draft">Draft</span>' : "") + "</button>"; }).join("") || '<p class="dr-picker__empty">No deals match. Add one from its URL below.</p>';
    }
    function toggle(open) { panel.hidden = !open; btn.setAttribute("aria-expanded", String(open)); if (open) { search.value = ""; draw(); search.focus(); } }
    btn.addEventListener("click", function () { var open = panel.hidden; closeAll(); toggle(open); });
    root._close = function () { toggle(false); };
    search.addEventListener("input", draw);
    root.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { e.preventDefault(); e.stopPropagation(); toggle(false); btn.focus(); } });
    list.addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (b) { toggle(false); o.onChange(b.dataset.id); } });
    root.querySelector(".dr-picker__add").addEventListener("click", function () { toggle(false); addFromUrl(o.onChange); });
  }
  function closeAll() { document.querySelectorAll(".dr-picker").forEach(function (p) { if (p._close) p._close(); }); }
  document.addEventListener("click", function (e) { if (!e.target.closest(".dr-picker")) closeAll(); });

  /* ---------- add deal from URL ---------- */
  function addFromUrl(done) {
    var dlg = document.createElement("dialog");
    dlg.className = "modal dr-dialog"; dlg.setAttribute("aria-labelledby", "dr-add-title");
    dlg.innerHTML = '<form class="modal__inner" novalidate><h2 class="modal__title" id="dr-add-title" style="margin:0">Add deal from URL</h2>' +
      '<div><label class="dr-label" for="dr-add-url">Where should clicks go?</label><input class="dr-input" id="dr-add-url" type="url" placeholder="https://advertiser.com/offer" autocomplete="off"><p class="dr-error" role="alert" hidden></p></div>' +
      '<div class="dr-stack" data-result aria-live="polite"></div>' +
      '<div class="modal__actions"><button type="button" class="btn btn--ghost" data-cancel>Cancel</button><button type="submit" class="btn btn--black" disabled>Add deal</button></div></form>';
    document.body.appendChild(dlg);
    var url = dlg.querySelector("#dr-add-url"), res = dlg.querySelector("[data-result]"), go = dlg.querySelector("[type=submit]"), err = dlg.querySelector(".dr-error"), hits = [], timer;
    function choice() { var c = res.querySelector("[name=dr-match]:checked"); return c ? c.value : "new"; }
    function nameField(u) {
      return '<div class="dr-stack" data-new><div><label class="dr-label" for="dr-add-name">Deal name</label><input class="dr-input" id="dr-add-name" value="' + esc(freeName(u.hostname.replace(/^www\./, ""))) + '"></div><p class="dr-note dr-note--warn">Saved as a draft. You can publish now and add the offer, payout and MAX URL later.</p></div>';
    }
    function sync() {
      var isNew = choice() === "new", box = res.querySelector("[data-new]");
      if (box) box.hidden = !isNew;
      if (box) box.style.display = isNew ? "" : "none";
      go.textContent = isNew ? "Create draft and attach" : "Use this deal";
    }
    function check(final) {
      var u = parseUrl(url.value); go.disabled = !u; err.hidden = true;
      if (!u) { res.innerHTML = ""; if (final && url.value.trim()) { err.textContent = "Enter a full URL, starting with https://"; err.hidden = false; } return; }
      hits = matches(u);
      res.innerHTML = (hits.length ? '<fieldset class="dr-stack" style="border:0;margin:0;padding:0"><legend class="dr-label">' + (hits.length > 1 ? "This matches " + hits.length + " deals. Which one?" : "This looks like a deal you already have") + "</legend>" +
        hits.map(function (h) { return '<label class="dr-choice"><input type="radio" name="dr-match" value="' + esc(h.deal.id) + '"' + (hits.length === 1 ? " checked" : "") + "><span><strong>" + esc(h.deal.name) + "</strong><small>" + esc(sub(h.deal)) + " · " + h.why + "</small></span></label>"; }).join("") +
        '<label class="dr-choice"><input type="radio" name="dr-match" value="new"><span><strong>None of these</strong><small>Make a new draft deal</small></span></label></fieldset>' : "") + nameField(u);
      if (hits.length > 1) { go.disabled = true; res.querySelector("[data-new]").style.display = "none"; go.textContent = "Use this deal"; } else sync();
    }
    url.addEventListener("input", function () { clearTimeout(timer); go.disabled = true; timer = setTimeout(check, 250); });
    url.addEventListener("blur", function () { if (!parseUrl(url.value)) check(true); });
    res.addEventListener("change", function (e) { if (e.target.name === "dr-match") { go.disabled = false; sync(); } });
    dlg.querySelector("[data-cancel]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", function () { clearTimeout(timer); dlg.remove(); });
    dlg.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault(); var u = parseUrl(url.value); if (!u || go.disabled) return;
      var id = choice();
      if (id === "new") {
        var typed = (res.querySelector("#dr-add-name").value || "").trim() || u.hostname, drafts = read(DRAFTS_KEY, []);
        id = "draft-" + Date.now(); drafts.push({ id: id, name: freeName(typed), adv: "", url: url.value.trim(), draft: true }); write(DRAFTS_KEY, drafts);
      }
      dlg.close(); done(id);
    });
    dlg.showModal(); url.focus();
  }

  /* ---------- editor: Call to Action ---------- */
  function mountEditor(host, ctx) {
    function render() {
      var l = ctx.lander(), v = ctx.variant(), a = get(l, v), d = find(a.deal), custom = a.src === "custom";
      function save(p) { set(l, v, p); render(); if (ctx.onChange) ctx.onChange(); }
      var href = custom && parseUrl(a.custom) ? a.custom : d ? d.url : "";
      host.innerHTML = '<div class="dr-stack"><div><span class="dr-label">Deal for this variant <em>(required)</em></span><div data-main></div></div>' +
        (d ? '<div><span class="dr-label">Where the click goes</span><div class="dr-seg" role="group" aria-label="Where the click goes"><button type="button" data-src="deal" aria-pressed="' + !custom + '">Deal URL</button><button type="button" data-src="custom" aria-pressed="' + custom + '">Custom URL</button></div></div>' +
          (custom ? '<div><label class="dr-label" for="dr-custom">Custom URL</label><input class="dr-input" id="dr-custom" type="url" value="' + esc(a.custom) + '" placeholder="https://"><p class="dr-error" role="alert"' + (a.custom && !parseUrl(a.custom) ? "" : " hidden") + '>Enter a full URL, starting with https://</p></div><div><label class="dr-label" for="dr-reason">Why not the deal URL?</label><select class="dr-input" id="dr-reason">' + REASONS.map(function (r) { return "<option" + (r === a.reason ? " selected" : "") + ">" + r + "</option>"; }).join("") + "</select></div>" +
            '<p class="dr-note">Clicks still count for ' + esc(d.name) + ".</p>" : '<p class="dr-url">' + esc(d.url) + "</p>") +
          (d.draft ? '<p class="dr-note dr-note--warn">Draft deal. You can publish, but it’s left out of MAX and buy sources until it’s complete.</p>' : "")
          : '<p class="dr-note dr-note--bad">Choose a deal before you publish this variant.</p>') +
        '<span id="editor-offer-dest-url" hidden>' + esc(href) + "</span></div>";
      picker(host.querySelector("[data-main]"), { value: a.deal, label: "Deal for this variant", onChange: function (id) { save({ deal: id }); } });
      host.querySelectorAll("[data-src]").forEach(function (b) { b.addEventListener("click", function () { save({ src: b.dataset.src, reason: a.reason || REASONS[0] }); var c = host.querySelector("#dr-custom"); if (c) c.focus(); }); });
      var c = host.querySelector("#dr-custom"), r = host.querySelector("#dr-reason");
      if (c) c.addEventListener("change", function () { save({ custom: c.value.trim() }); });
      if (r) r.addEventListener("change", function () { save({ reason: r.value }); });
      document.querySelectorAll("[data-dr-cta]").forEach(function (box) {
        var n = box.dataset.drCta, own = find((a.ctas || {})[n]);
        function setCta(id) { var m = Object.assign({}, a.ctas); if (id) m[n] = id; else delete m[n]; save({ ctas: m }); }
        if (!d) { box.innerHTML = '<div class="dr-row"><span>Uses the variant’s deal</span></div>'; return; }
        if (own || box.dataset.open) {
          box.innerHTML = '<span class="dr-label">Deal for this CTA</span><div data-own></div><button type="button" class="dr-link">Use the variant’s deal</button>';
          picker(box.querySelector("[data-own]"), { value: own ? own.id : null, label: "Deal for CTA " + n, onChange: function (id) { delete box.dataset.open; setCta(id === a.deal ? null : id); } });
          box.querySelector(".dr-link").addEventListener("click", function () { delete box.dataset.open; setCta(null); });
        } else {
          box.innerHTML = '<div class="dr-row"><span>Uses the variant’s deal</span><button type="button" class="dr-link" aria-label="Change deal for CTA ' + n + '">Change</button></div>';
          box.querySelector(".dr-link").addEventListener("click", function () { box.dataset.open = "1"; render(); box.querySelector(".dr-picker__btn").focus(); });
        }
      });
    }
    return render;
  }

  /* ---------- editor: chat edit that changes the CTA link keeps the deal ---------- */
  function fromChat(l, v, text) {
    var m = /https?:\/\/[^\s"'<>]+/.exec(text || "");
    if (!m || !/\b(cta|button|link|url)\b/i.test(text)) return "";
    var d = find(get(l, v).deal); if (!d) return "Choose a deal for this variant first, then I can change its CTA link.";
    set(l, v, { src: "custom", custom: m[0].replace(/[.,)]+$/, ""), reason: "Other" });
    return "CTA link changed to a custom URL. The deal is still " + d.name + ". You can set the reason in Settings → Call to Action.";
  }

  /* ---------- publish check ---------- */
  function renderPublish(host, l, names, changed) {
    host.innerHTML = names.map(function (n, i) {
      var s = status(l, n);
      return '<div class="dr-pub__row' + (s.kind === "none" ? " is-bad" : "") + '"><div><strong>' + esc(n) + "</strong><small>" + (s.kind === "none" ? "" : esc(s.title) + ". ") + esc(s.detail) + '</small></div><span class="badge ' + s.cls + '">' + s.label + "</span>" + (s.kind === "none" ? '<div data-fix="' + i + '"></div>' : "") + "</div>";
    }).join("");
    host.querySelectorAll("[data-fix]").forEach(function (el) {
      var n = names[+el.dataset.fix];
      picker(el, { value: null, label: "Deal for " + n, onChange: function (id) { set(l, n, { deal: id }); changed(); } });
    });
  }
  function missing(l, names) { return names.filter(function (n) { return status(l, n).kind === "none"; }); }

  global.NexusDeals = { picker: picker, find: find, byName: byName, get: get, set: set, rename: rename, status: status, mountEditor: mountEditor, fromChat: fromChat, renderPublish: renderPublish, missing: missing };
})(window);

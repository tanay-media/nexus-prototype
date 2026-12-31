/* Templates feature in the editor (prototype):
   - "+ From template" next to the variant picker → pick templates → Use dialog (Fill & Use / Generate) → new variants
   - "Save as template" in the top bar → field setup dialog
   - Variants made from a template render in an iframe, show a "From template" chip and offer Re-fill
   - Publish guard: placeholder links / sample phone / unbound widget slots block Publish */
(function () {
  "use strict";
  var NT = window.NexusTemplates; if (!NT) return;
  var esc = NT.esc;
  var sel = document.getElementById("editor-variant-select");
  var host = document.querySelector(".editor-preview-stage");
  var frame = document.getElementById("mobile-frame");
  var label = document.getElementById("preview-label");
  var titleEl = document.getElementById("editor-lander-title");
  if (!sel || !host || !frame) return;
  var params = new URLSearchParams(location.search);
  var st = NT.state();
  var tplVars = {};          // option value -> variant {id,name,html,sourceTemplate}
  var lander = null;
  var landerName = (titleEl.textContent || "").trim() || "Summer Sale";

  /* ---------- stage for template-made variants ---------- */
  var stage = document.createElement("div");
  stage.className = "tpl-editor-stage"; stage.style.display = "none";
  stage.innerHTML = '<iframe title="Variant preview"></iframe>';
  host.insertBefore(stage, host.firstChild);
  var iframe = stage.querySelector("iframe");
  function deviceNow() { var a = document.querySelector(".device-toggle .is-active"); return a ? a.dataset.device : "mobile"; }
  stage.dataset.device = deviceNow();
  document.querySelectorAll("[data-device]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(function () { stage.dataset.device = deviceNow(); }, 0); }); });

  function addOption(v, before) {
    var key = "tpl-" + v.id;
    tplVars[key] = v;
    // Template filled from a deal → the variant starts with that deal
    var src = v.sourceTemplate || {};
    if (src.dealName && window.NexusDeals) {
      var dealId = NexusDeals.byName(src.dealName.split("·").pop().trim());
      if (dealId && !NexusDeals.get(landerName, v.name).deal) NexusDeals.set(landerName, v.name, { deal: dealId });
    }
    var o = document.createElement("option"); o.value = key; o.textContent = v.name;
    sel.insertBefore(o, before || sel.querySelector('option[value="__new__"]'));
    return key;
  }
  function variantCount() { return Array.prototype.filter.call(sel.options, function (o) { return o.value !== "__new__" && o.value !== "custom"; }).length; }
  function persist() {
    if (lander) { lander.variants = Object.keys(tplVars).map(function (k) { return tplVars[k]; }); }
    else { st.editorVariants[landerName] = Object.keys(tplVars).map(function (k) { return tplVars[k]; }); }
    NT.save();
  }

  /* ---------- load: lander created from the gallery, or template variants added earlier ---------- */
  var ldId = params.get("tplLander");
  if (ldId) lander = st.landers.find(function (l) { return l.id === ldId; }) || null;
  if (lander) {
    landerName = lander.name; titleEl.textContent = lander.name;
    var wn = document.getElementById("welcome-name"); if (wn) wn.textContent = lander.name;
    Array.prototype.slice.call(sel.options).forEach(function (o) { if (o.value !== "__new__") o.remove(); });
    var first = null;
    lander.variants.forEach(function (v) { var k = addOption(v); if (!first) first = k; });
    if (first) { sel.value = first; sel.dispatchEvent(new Event("change")); }
    var chatEl = document.getElementById("editor-chat");
    if (chatEl && lander.variants[0]) {
      var src = lander.variants[0].sourceTemplate, wb = document.createElement("div");
      wb.className = "chat-bubble"; chatEl.appendChild(wb);
      wb.innerHTML ="Created <strong>" + lander.variants.length + " variant" + (lander.variants.length > 1 ? "s" : "") + "</strong> from template <strong>" + esc(src.templateName) + "</strong> (" + (src.contentSource === "deal" ? "AI fill from deal " + esc(src.dealName) : src.contentSource === "brief" ? "AI fill from a custom brief" : "manual fill") + ", look: " + esc(src.theme && src.theme.preset === "brand_kit" ? "brand kit" : (src.theme && src.theme.preset) || "template") + "). Use <b>Swap deal</b> on the chip to make a new variant for another deal.";
    }
  } else {
    (st.editorVariants[landerName] || []).forEach(function (v) { addOption(v); });
  }

  /* ---------- show the right preview for the active variant ---------- */
  function sync() {
    var v = tplVars[sel.value];
    var chip = document.getElementById("tpl-source-chip"); if (chip) chip.remove();
    if (!v) { frame.style.display = ""; stage.style.display = "none"; return; }
    frame.style.display = "none"; stage.style.display = ""; iframe.srcdoc = v.html;
    var s = v.sourceTemplate;
    chip = document.createElement("span"); chip.id = "tpl-source-chip"; chip.className = "tpl-source-chip";
    chip.innerHTML = "⧉ From template: <b>" + esc(s.templateName) + "</b> v" + s.templateVersion + ' <span class="tpl-badge ' + (s.contentSource === "manual" ? "tpl-badge--fill" : "tpl-badge--gen") + '">' + (s.contentSource === "deal" ? "deal · " + esc((s.dealName || "").split("·").pop().trim()) : s.contentSource === "brief" ? "brief" : "manual") + '</span><button type="button" title="Open the Use dialog with these values; changing the deal refreshes AI slots, edited ones are kept">Swap deal / Re-fill</button>';
    label.appendChild(chip);
    chip.querySelector("button").onclick = function () { refill(v); };
  }
  sel.addEventListener("change", function () { setTimeout(sync, 0); });
  sync();

  function addVariants(result) {
    var firstKey = null;
    result.variants.forEach(function (v) { var k = addOption(v); if (!firstKey) firstKey = k; });
    persist();
    if (firstKey) { sel.value = firstKey; sel.dispatchEvent(new Event("change")); }
    NT.toast("Added " + result.variants.length + " variant" + (result.variants.length > 1 ? "s" : "") + " from template. Existing variants and lander settings are unchanged.");
  }
  function refill(v) {
    var t = NT.get(v.sourceTemplate.templateId);
    if (!t || !NT.canSee(t)) { NT.toast("That template is no longer available to your team."); return; }
    if (variantCount() >= 5) { NT.toast("This lander already has 5 variants."); return; }
    NT.openUse({ ids: [t.id], initial: v.sourceTemplate, target: { type: "existing", landerName: landerName, existingCount: variantCount() }, onDone: addVariants });
  }

  /* ---------- "+ From template" → picker → Use dialog ---------- */
  var fromBtn = document.createElement("button");
  fromBtn.type = "button"; fromBtn.className = "btn btn--ghost btn--sm tpl-from-btn"; fromBtn.textContent = "+ From template";
  fromBtn.title = "Add variants to this lander from templates";
  sel.parentNode.insertBefore(fromBtn, sel.nextSibling);
  fromBtn.onclick = function () {
    var free = 5 - variantCount();
    if (free <= 0) { NT.toast("This lander already has 5 variants."); return; }
    var picked = [];
    var items = st.templates.filter(NT.canSee).filter(function (t) { return !(t.globalStatus === "pending" && t.teamId !== st.team); });
    var m = NT.modal({ title: "Add variants from templates", sub: "Pick up to " + free + " · " + esc(landerName) + " has room for " + free + " more",
      body: '<div style="grid-column:1/-1;overflow:auto;padding:16px 18px"><div class="tpl-grid" style="padding-bottom:10px">' + items.map(function (t) {
        var v = NT.viewOf(t);
        return '<div class="tpl-card" data-pick="' + t.id + '"><div class="tpl-thumb"><iframe loading="lazy" data-tid="' + t.id + '"></iframe><div class="tpl-thumb__badges">' + (t.scope === "system" ? '<span class="tpl-badge tpl-badge--system">System</span>' : t.visibility === "global" && t.globalStatus === "approved" ? '<span class="tpl-badge tpl-badge--global">Global</span>' : '<span class="tpl-badge tpl-badge--team">Team</span>') + '</div></div><span class="tpl-check"></span><div class="tpl-card__body"><p class="tpl-card__name">' + esc(t.name) + '</p><div class="tpl-meta">' + esc(t.formats.join(", ")) + " · " + v.fields.length + " fields</div></div></div>";
      }).join("") + "</div></div>",
      foot: '<span class="tpl-meta" data-n style="margin-right:auto">0 selected</span><a class="btn btn--ghost" href="templates.html">Browse all templates ↗</a><button class="btn" data-close>Cancel</button><button class="btn btn--black" data-next disabled>Continue</button>' });
    m.querySelector(".tpl-modal__body").style.display = "block"; m.querySelector(".tpl-modal__body").style.overflow = "auto";
    m.querySelectorAll("iframe[data-tid]").forEach(function (f) { var t = NT.get(f.dataset.tid), v = NT.viewOf(t); f.srcdoc = NT.applyFields(v.html, v.fields, {}); });
    m.querySelectorAll("[data-pick]").forEach(function (c) {
      c.style.cursor = "pointer";
      c.onclick = function () {
        var id = c.dataset.pick, i = picked.indexOf(id);
        if (i >= 0) picked.splice(i, 1); else if (picked.length >= free) { NT.toast("Room for " + free + " more variant(s) on this lander."); return; } else picked.push(id);
        c.classList.toggle("is-selected", picked.indexOf(id) >= 0); c.querySelector(".tpl-check").textContent = picked.indexOf(id) >= 0 ? "✓" : "";
        m.querySelector("[data-n]").textContent = picked.length + " selected"; m.querySelector("[data-next]").disabled = !picked.length;
      };
    });
    m.querySelector("[data-next]").onclick = function () { var ids = picked.slice(); m._close(); NT.openUse({ ids: ids, target: { type: "existing", landerName: landerName, existingCount: variantCount() }, onDone: addVariants }); };
  };

  /* ---------- "Save as template" ---------- */
  function rgbToHex(c) { var m = String(c).match(/\d+/g); if (!m || m.length < 3) return "#1d61c9"; return "#" + m.slice(0, 3).map(function (x) { return (+x).toString(16).padStart(2, "0"); }).join(""); }
  function snapshotDom() {
    var c = frame.cloneNode(true); c.removeAttribute("id"); c.style.display = "";
    c.querySelectorAll(".editor-chrome-slot--cmp, [hidden]").forEach(function (e) { e.remove(); });
    c.querySelectorAll("[id]").forEach(function (e) { e.removeAttribute("id"); });
    var cta = c.querySelector(".preview-cta"), live = document.getElementById("preview-cta");
    if (cta) {
      var url = (document.getElementById("editor-offer-dest-url") || {}).textContent || "";
      cta.setAttribute("data-href", url.trim() || "https://trk.pmsrv.co/v2/trk?adid=SfAuto01&tps=fb&tpid={{route}}");
      cta.style.background = "var(--t-primary," + rgbToHex(getComputedStyle(live).backgroundColor) + ")";
    }
    var base = location.href.replace(/[^/]*$/, "");
    return '<!doctype html><html><head><meta charset="utf-8"><base href="' + base + '"><link rel="stylesheet" href="styles.css"><script>fbq("init","123456789")<\/script><style>body{margin:0;background:#fff}.mobile-frame{width:auto!important;max-width:none!important;height:auto!important;min-height:100vh;margin:0!important;border:0!important;box-shadow:none!important;border-radius:0!important}</style></head><body>' + c.outerHTML + "</body></html>";
  }
  var saveBtn = document.createElement("button");
  saveBtn.type = "button"; saveBtn.className = "btn btn--ghost"; saveBtn.textContent = "⧉ Save as template";
  saveBtn.title = "Save the current variant as a template for your team";
  var right = document.querySelector(".editor-top__right");
  right.insertBefore(saveBtn, right.firstChild);
  saveBtn.onclick = function () {
    var v = tplVars[sel.value];
    var variantName = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : "Variant";
    NT.openFieldsEditor({ mode: "create", html: v ? v.html : snapshotDom(), landerName: landerName, variantName: variantName });
  };

  /* ---------- publish guard (v1 §3.7) ---------- */
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#editor-publish-btn")) return;
    var v = tplVars[sel.value]; if (!v) return;
    var issues = NT.placeholderIssues(v.html); if (!issues.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var hasLink = issues.some(function (i) { return i.code === "template_placeholder_links"; }), hasPhone = issues.some(function (i) { return i.code === "template_placeholder_phone"; });
    var m = NT.modal({ small: true, title: "Can’t publish yet", sub: esc(v.name),
      body: issues.map(function (i) { return '<div class="tpl-note tpl-note--warn" style="margin-bottom:8px"><b>' + esc(i.msg) + '</b><br><span class="tpl-hint">Fix: ' + esc(i.fix) + "</span></div>"; }).join("") +
        (hasLink ? '<div class="tpl-field"><label>Real destination for CTA links</label><input type="url" data-url placeholder="https://trk.pmsrv.co/v2/trk?adid=…&sub={{route}}"></div>' : "") +
        (hasPhone ? '<div class="tpl-field" style="margin-top:8px"><label>Real phone number</label><input type="text" data-phone placeholder="1-888-555-0199"></div>' : "") +
        '<p class="tpl-hint" style="margin-top:10px">Preview is never blocked — only Publish.</p>',
      foot: '<button class="btn" data-close>Close</button>' + (hasLink || hasPhone ? '<button class="btn btn--black" data-fix>Apply</button>' : "") });
    var fx = m.querySelector("[data-fix]");
    if (fx) fx.onclick = function () {
      var url = m.querySelector("[data-url]") ? m.querySelector("[data-url]").value.trim() : "", phone = m.querySelector("[data-phone]") ? m.querySelector("[data-phone]").value.trim() : "";
      if (hasLink && !/^https?:\/\//i.test(url)) { NT.toast("Enter a destination starting with http:// or https://"); return; }
      if (hasPhone && phone.replace(/\D/g, "").length < 7) { NT.toast("Enter a real phone number"); return; }
      var flds = [], vals = {};
      if (hasLink) { flds.push({ key: "cta_url", type: "url" }); vals.cta_url = url; }
      if (hasPhone) { flds.push({ key: "phone", type: "phone" }); vals.phone = phone; }
      v.html = NT.applyFields(v.html, flds, vals); persist(); sync(); m._close();
      var left = NT.placeholderIssues(v.html);
      NT.toast(left.length ? "Still blocked: " + esc(left.map(function (i) { return i.msg; }).join(" · ")) : "Placeholders replaced — click Publish again.", 4200);
    };
  }, true);
})();

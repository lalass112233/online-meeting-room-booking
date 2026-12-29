/* Online Meeting Room Booking · i18n runtime
 * - Zero-config: detects the OS / browser language on first visit (zh / en / ja / ru, fallback en)
 * - Manual switch is remembered in localStorage ("lang")
 * - Translates rendered DOM (text nodes + placeholder/title/aria-label/alt/button value),
 *   window.alert/confirm/prompt and canvas text; newly rendered content is translated automatically.
 * Dictionaries live in /js/i18n/<lang>.js and are loaded before this file. */
(function () {
  "use strict";
  var LANGS = [
    { code: "zh", native: "简体中文", html: "zh-CN" },
    { code: "en", native: "English", html: "en" },
    { code: "ja", native: "日本語", html: "ja" },
    { code: "ru", native: "Русский", html: "ru" }
  ];
  var SUPPORTED = LANGS.map(function (l) { return l.code; });
  var HAS_CJK = /[\u3400-\u9fff]/;
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var STORAGE_KEY = "lang";

  var DICTS = {
    zh: null,
    en: window.I18N_DICT_EN || null,
    ja: window.I18N_DICT_JA || null,
    ru: window.I18N_DICT_RU || null
  };
  SUPPORTED = SUPPORTED.filter(function (c) { return c === "zh" || !!DICTS[c]; });

  /* ---------- dictionary compilation ---------- */
  function normalize(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function compile(dict) {
    var exact = Object.create(null), patterns = [];
    if (!dict) return { exact: exact, patterns: patterns };
    Object.keys(dict).forEach(function (key) {
      var val = dict[key];
      if (!/\{\d+\}/.test(key)) { exact[key] = val; return; }
      var tokens = key.split(/(\{\d+\})/).filter(function (t) { return t !== ""; });
      var groups = [], re = "^";
      // unit-style keys such as "{0}人" / "{0} 小时" only accept numeric values
      var numericFirst = /^\{0\}\s?(人|人间|间|场|天|月|条|分钟|小时)$/.test(key);
      tokens.forEach(function (tk) {
        var m = /^\{(\d+)\}$/.exec(tk);
        if (m) {
          var g = groups.length + 1;
          groups.push(+m[1]);
          re += (numericFirst && groups.length === 1) ? "(\\d[\\d.,]*)" : "([\\s\\S]+?)";
        } else {
          re += escapeRe(tk).replace(/\s+/g, "\\s+");
        }
      });
      re += "$";
      var literalLen = tokens.filter(function (t) { return !/^\{\d+\}$/.test(t); }).join("").length;
      patterns.push({ re: new RegExp(re), groups: groups, val: val, lit: literalLen });
    });
    patterns.sort(function (a, b) { return b.lit - a.lit; });
    return { exact: exact, patterns: patterns };
  }
  var compiled = { zh: { exact: {}, patterns: [] } };
  SUPPORTED.forEach(function (c) { if (c !== "zh") compiled[c] = compile(DICTS[c]); });

  /* ---------- language detection ---------- */
  function fromNavigator() {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var base = String(list[i] || "").toLowerCase().split("-")[0];
      if (base === "zh") return "zh";
      if (base === "ja") return "ja";
      if (base === "ru") return "ru";
      if (base === "en") return "en";
    }
    return "en";
  }
  function detect() {
    try {
      var q = new URLSearchParams(location.search).get("lang");
      if (q) { var qb = q.toLowerCase().split("-")[0]; if (SUPPORTED.indexOf(qb) >= 0) { try { localStorage.setItem(STORAGE_KEY, qb); } catch (e) {} return qb; } }
    } catch (e) {}
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var nav = fromNavigator();
    return SUPPORTED.indexOf(nav) >= 0 ? nav : (SUPPORTED.indexOf("en") >= 0 ? "en" : "zh");
  }

  var lang = detect();

  /* ---------- translate a single string ---------- */
  var FALLBACK = { zh: [], en: ["en"], ja: ["ja", "en"], ru: ["ru", "en"] };
  var JOIN = { en: ", ", ja: "、", ru: ", " };
  function lookupExact(code, key) {
    var d = compiled[code];
    if (!d) return null;
    var hit = d.exact[key];
    return hit !== undefined ? hit : null;
  }
  function lookupPattern(code, key) {
    var d = compiled[code];
    if (!d) return null;
    for (var i = 0; i < d.patterns.length; i++) {
      var p = d.patterns[i], m = p.re.exec(key);
      if (!m) continue;
      var vals = [];
      for (var g = 0; g < p.groups.length; g++) vals[p.groups[g]] = translate(m[g + 1]);
      return p.val.replace(/\{(\d+)\}/g, function (_, n) { return vals[+n] !== undefined ? vals[+n] : ""; });
    }
    return null;
  }
  function lookup(code, key) {
    var hit = lookupExact(code, key);
    return hit !== null ? hit : lookupPattern(code, key);
  }
  function translate(s) {
    if (lang === "zh" || !s) return s;
    if (!HAS_CJK.test(s)) return s;
    var key = normalize(s);
    if (!key) return s;
    var order = FALLBACK[lang] || [lang];
    for (var i = 0; i < order.length; i++) {
      var hit = lookupExact(order[i], key);
      if (hit !== null) return hit;
    }
    // sentence composition: A，B → translated parts joined together
    if (/[，；]/.test(key)) {
      var parts = key.split(/([，；])/), allOk = true, buf = [];
      for (var j = 0; j < parts.length; j++) {
        var seg = parts[j];
        if (seg === "，" || seg === "；") { buf.push(JOIN[lang] || ", "); continue; }
        seg = seg.trim(); if (!seg) continue;
        var sub = null;
        for (var k = 0; k < order.length && sub === null; k++) sub = lookup(order[k], seg);
        if (sub === null) { allOk = false; break; }
        buf.push(sub);
      }
      if (allOk && buf.length) return buf.join("");
    }
    for (var p = 0; p < order.length; p++) {
      var ph = lookupPattern(order[p], key);
      if (ph !== null) return ph;
    }
    return s;
  }
  function translateRaw(raw) {
    if (lang === "zh" || !raw || !HAS_CJK.test(raw)) return raw;
    var lead = (raw.match(/^\s*/) || [""])[0];
    var trail = (raw.match(/\s*$/) || [""])[0];
    var core = raw.trim();
    var out = translate(core);
    return out === core ? raw : lead + out + trail;
  }

  /* ---------- DOM translation ---------- */
  var origText = new WeakMap(), lastText = new WeakMap();
  var origAttr = new WeakMap(), lastAttr = new WeakMap();
  var applying = false, mo = null;

  function skipped(el) {
    return el && el.nodeType === 1 && (el.hasAttribute("data-i18n-skip") || el.isContentEditable);
  }
  function applyText(node) {
    var parent = node.parentNode;
    if (!parent) return;
    if (parent.nodeType === 1 && (parent.nodeName === "SCRIPT" || parent.nodeName === "STYLE" || parent.nodeName === "NOSCRIPT" || parent.nodeName === "TEXTAREA" || skipped(parent))) return;
    var cur = node.nodeValue;
    var src = origText.get(node);
    if (src === undefined || cur !== lastText.get(node)) { src = cur; origText.set(node, src); }
    if (cur === (lang === "zh" ? src : translateRaw(src))) return;
    var out = translateRaw(src);
    if (out !== cur) { lastText.set(node, out); node.nodeValue = out; }
  }
  function applyAttr(el, name) {
    if (!el || el.nodeType !== 1 || skipped(el)) return;
    if (name === "value" && !(el.nodeName === "INPUT" && /^(button|submit|reset)$/i.test(el.type || ""))) return;
    var cur = el.getAttribute(name);
    if (cur == null || cur === "") return;
    var store = origAttr.get(el);
    var last = lastAttr.get(el);
    var src = store ? store[name] : undefined;
    if (src === undefined || cur !== (last ? last[name] : undefined)) { src = cur; if (!store) { store = {}; origAttr.set(el, store); } store[name] = src; }
    if (!HAS_CJK.test(src)) return;
    var out = lang === "zh" ? src : translateRaw(src);
    if (out !== cur) { if (!last) { last = {}; lastAttr.set(el, last); } last[name] = out; el.setAttribute(name, out); }
  }
  function applyAttrs(el) {
    if (!el || el.nodeType !== 1 || skipped(el)) return;
    for (var i = 0; i < ATTRS.length; i++) if (el.hasAttribute(ATTRS[i])) applyAttr(el, ATTRS[i]);
    if (el.nodeName === "INPUT" && /^(button|submit|reset)$/i.test(el.type || "")) applyAttr(el, "value");
  }
  var FILTER = {
    acceptNode: function (n) {
      if (n.nodeType === 1) return skipped(n) ? 2 /* REJECT */ : 1 /* ACCEPT */;
      return 1;
    }
  };
  function applyDeep(root) {
    if (!root) return;
    if (root.nodeType === 3) { applyText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipped(root)) return; applyAttrs(root); }
    var walker = document.createTreeWalker(root, 5 /* ELEMENT | TEXT */, FILTER);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) applyText(n); else applyAttrs(n);
    }
  }
  function observe() {
    if (!mo || !document.documentElement) return;
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function onRecords(records) {
    if (applying || lang === "zh") return;
    mo.disconnect();
    try {
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        if (r.type === "childList") { for (var j = 0; j < r.addedNodes.length; j++) applyDeep(r.addedNodes[j]); }
        else if (r.type === "characterData") applyText(r.target);
        else if (r.type === "attributes") applyAttr(r.target, r.attributeName);
      }
    } finally { observe(); }
  }
  function applyAll() {
    if (!document.documentElement) return;
    if (mo) mo.disconnect();
    try { applyDeep(document.documentElement); } finally { if (mo) observe(); }
  }

  /* ---------- patches: dialogs & canvas ---------- */
  var rawAlert = window.alert, rawConfirm = window.confirm, rawPrompt = window.prompt;
  window.alert = function (msg) { return rawAlert.call(window, typeof msg === "string" ? translateRaw(msg) : msg); };
  window.confirm = function (msg) { return rawConfirm.call(window, typeof msg === "string" ? translateRaw(msg) : msg); };
  window.prompt = function (msg, def) { return rawPrompt.call(window, typeof msg === "string" ? translateRaw(msg) : msg, typeof def === "string" ? translateRaw(def) : def); };
  try {
    var CP = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
    if (CP) {
      ["fillText", "strokeText"].forEach(function (fn) {
        var orig = CP[fn];
        if (!orig) return;
        CP[fn] = function (text) {
          var args = Array.prototype.slice.call(arguments);
          if (typeof text === "string" && lang !== "zh") args[0] = translate(text.trim());
          return orig.apply(this, args);
        };
      });
      var origMeasure = CP.measureText;
      if (origMeasure) CP.measureText = function (text) { return origMeasure.call(this, typeof text === "string" && lang !== "zh" ? translate(text.trim()) : text); };
    }
  } catch (e) {}

  /* ---------- UI ---------- */
  function nativeName(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i].native; return code; }
  function htmlLang(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === code) return LANGS[i].html; return code; }
  function refreshLabels() {
    if (!document.querySelectorAll) return;
    var els = document.querySelectorAll("[data-i18n-native]");
    for (var i = 0; i < els.length; i++) els[i].textContent = nativeName(lang);
  }
  function injectStyle() {
    if (document.getElementById("i18n-style")) return;
    var st = document.createElement("style");
    st.id = "i18n-style";
    st.textContent = [
      ".i18n-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.46);display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif}",
      ".i18n-card{background:#fff;border-radius:18px;width:100%;max-width:330px;padding:20px 16px 14px;box-shadow:0 24px 60px rgba(15,23,42,.28);box-sizing:border-box}",
      ".i18n-hd{display:flex;align-items:center;justify-content:space-between;margin:0 6px 12px}",
      ".i18n-hd b{font-size:16px;color:#0F2B33;font-weight:700}",
      ".i18n-x{border:0;background:#F1F5F7;color:#5B6B77;width:28px;height:28px;border-radius:50%;font-size:15px;line-height:28px;cursor:pointer;padding:0}",
      ".i18n-x:hover{background:#E4ECEF}",
      ".i18n-list{display:flex;flex-direction:column;gap:4px}",
      ".i18n-opt{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:transparent;padding:12px 12px;border-radius:12px;cursor:pointer;font-size:15px;color:#132A35;font-family:inherit}",
      ".i18n-opt:hover{background:#F2F8F7}",
      ".i18n-opt.on{background:#E8F6F3;color:#0B7F78;font-weight:700}",
      ".i18n-opt .i18n-code{margin-left:auto;font-size:11.5px;color:#8796A1;font-weight:500;letter-spacing:.4px}",
      ".i18n-opt.on .i18n-code{color:#0FA8A0}",
      ".i18n-auto{margin:10px 6px 0;font-size:11.5px;color:#8796A1;line-height:1.5}",
      ".i18n-top-btn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;border:1px solid rgba(15,118,110,.18);background:#fff;color:#0B7F78;cursor:pointer;padding:0;flex-shrink:0}",
      ".i18n-top-btn:hover{background:#F0FAF8}",
      ".i18n-top-btn svg{width:16px;height:16px}",
      "@media (max-width:820px){.i18n-top-btn{display:inline-flex}}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }
  var pickerEl = null;
  function closePicker() { if (pickerEl && pickerEl.parentNode) pickerEl.parentNode.removeChild(pickerEl); pickerEl = null; }
  function picker() {
    injectStyle();
    if (pickerEl) { closePicker(); return; }
    var auto = fromNavigator();
    var rows = LANGS.map(function (l) {
      return '<button type="button" class="i18n-opt' + (l.code === lang ? " on" : "") + '" data-code="' + l.code + '"><span>' + l.native + '</span><span class="i18n-code">' + l.code.toUpperCase() + '</span></button>';
    }).join("");
    var hint = translate("已根据系统语言自动选择") + " · " + auto.toUpperCase();
    pickerEl = document.createElement("div");
    pickerEl.className = "i18n-mask";
    pickerEl.setAttribute("data-i18n-skip", "");
    pickerEl.innerHTML = '<div class="i18n-card" role="dialog" aria-modal="true"><div class="i18n-hd"><b>' + translate("语言") + '</b><button type="button" class="i18n-x" data-act="close" aria-label="Close">✕</button></div><div class="i18n-list">' + rows + '</div><div class="i18n-auto">' + hint + '</div></div>';
    pickerEl.addEventListener("click", function (e) {
      if (e.target === pickerEl || (e.target.closest && e.target.closest("[data-act=close]"))) { closePicker(); return; }
      var btn = e.target.closest && e.target.closest(".i18n-opt");
      if (btn) { setLang(btn.getAttribute("data-code")); }
    });
    document.body.appendChild(pickerEl);
  }

  function setLang(code) {
    if (SUPPORTED.indexOf(code) < 0) code = "zh";
    var changed = code !== lang;
    lang = code;
    try { localStorage.setItem(STORAGE_KEY, code); } catch (e) {}
    document.documentElement.setAttribute("lang", htmlLang(code));
    closePicker();
    if (changed) { applyAll(); refreshLabels(); }
    try { document.dispatchEvent(new CustomEvent("i18n:change", { detail: { lang: code } })); } catch (e) {}
  }

  /* ---------- boot ---------- */
  document.documentElement.setAttribute("lang", htmlLang(lang));
  var boot = function () {
    injectStyle();
    mo = new MutationObserver(onRecords);
    applyAll(); observe(); refreshLabels();
    // delegated triggers (elements rendered later included)
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.closest && t.closest("[data-i18n-picker]")) { e.preventDefault(); picker(); }
    }, true);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  // expose
  window.I18N = {
    get lang() { return lang; },
    code: function () { return lang; },
    native: function () { return nativeName(lang); },
    html: function () { return htmlLang(lang); },
    list: function () { return LANGS.slice(); },
    tr: translate,
    setLang: setLang,
    picker: picker,
    auto: fromNavigator,
    refresh: applyAll
  };
})();

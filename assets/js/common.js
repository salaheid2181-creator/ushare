// أدوات مشتركة بين كل صفحات Salah Group
(function () {
  "use strict";

  var SHOP = {
    name: "Salah Group",
    phone: "70467628",
    whatsapp: "96170467628",
    facebook: "https://www.facebook.com/share/19xa4Gq6e5/",
    payment: "Whish Money"
  };

  // ---------- الأسعار ----------
  // بيحوّل "1,150,000" أو "8M" أو "2.5K" لرقم، أو null إذا مش مفهوم
  function parsePrice(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).replace(/[,\s]/g, "").replace(/(L\.?L\.?|LBP|USD|\$|ل\.ل)/gi, "");
    var m = /^(\d+(?:\.\d+)?)([KkMm]?)$/.exec(s);
    if (!m) return null;
    var n = parseFloat(m[1]);
    if (/m/i.test(m[2])) n *= 1e6;
    else if (/k/i.test(m[2])) n *= 1e3;
    return n > 0 ? n : null;
  }

  // p = { price: رقم, currency: "LBP" | "USD" }
  function formatPrice(p) {
    if (p.currency === "USD") {
      return (p.price % 1 === 0 ? String(p.price) : p.price.toFixed(2)) + "$";
    }
    return Math.round(p.price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " ل.ل.";
  }

  function waLink(text, to) {
    return "https://wa.me/" + (to || SHOP.whatsapp) + (text ? "?text=" + encodeURIComponent(text) : "");
  }

  // ---------- تطبيق عالشاشة الرئيسية ----------
  if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
    window.addEventListener("load", function () {
      var root = document.querySelector('script[src$="assets/js/common.js"]');
      var swUrl = root ? root.getAttribute("src").replace("assets/js/common.js", "sw.js") : "sw.js";
      navigator.serviceWorker.register(swUrl).catch(function () {});
    });
  }

  var $ = function (id) { return document.getElementById(id); };

  // تحويل الأرقام العربية/الفارسية لأرقام عادية
  function toLatinDigits(s) {
    return String(s == null ? "" : s)
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  }

  // قواعد الأرقام اللبنانية: بيرجع رقم من 8 أرقام أو null
  function normalizeNumber(raw) {
    var d = toLatinDigits(raw).replace(/\D/g, "");
    if (d.length > 8 && d.indexOf("00961") === 0) d = d.slice(5);
    else if (d.length > 8 && d.indexOf("961") === 0) d = d.slice(3);
    if (d.length === 7 && d.charAt(0) === "3") d = "0" + d;
    return /^\d{8}$/.test(d) ? d : null;
  }

  function numberError(raw) {
    if (!toLatinDigits(raw).replace(/\D/g, "")) return "اكتب الرقم.";
    return "الرقم لازم يكون 8 أرقام، مثلاً 70123456 أو 03123456.";
  }

  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) ||
      (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPad الجديد
  }

  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function copyText(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.fontSize = "16px"; // ما يعمل zoom على آيفون
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? "انتسخ ✓" : "ما زبط النسخ، انسخه بإيدك");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast("انتسخ ✓"); }, fallback);
    } else {
      fallback();
    }
  }

  // أي زر فيه data-copy بينسخ النص تبعو
  function bindCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () { copyText(b.getAttribute("data-copy")); });
    });
  }

  // كرت التواصل مع المحل، مع رسالة واتساب جاهزة
  function showContact(text) {
    var wa = $("contact-wa"), box = $("contact");
    if (!wa || !box) return;
    wa.href = "https://wa.me/" + SHOP.whatsapp + (text ? "?text=" + encodeURIComponent(text) : "");
    box.hidden = false;
  }

  // ---------- رابط قصير لكل منتج ----------
  // المعرّف من التطبيق طويل كتير، فمنعمل منّو رمز قصير ثابت (7 أحرف تقريباً)
  var SITE = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.split("assets/js/common.js")[0] : location.origin + location.pathname.replace(/[^/]*$/, "");
  })();
  function shortId(id) {
    var h = 2166136261;
    id = String(id);
    for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function productLink(id) { return SITE + "?p=" + shortId(id); }

  window.SG = {
    SHOP: SHOP,
    shortId: shortId,
    productLink: productLink,
    $: $,
    parsePrice: parsePrice,
    formatPrice: formatPrice,
    waLink: waLink,
    toLatinDigits: toLatinDigits,
    normalizeNumber: normalizeNumber,
    numberError: numberError,
    isIOS: isIOS,
    toast: toast,
    copyText: copyText,
    bindCopyButtons: bindCopyButtons,
    showContact: showContact
  };
})();

// أدوات مشتركة بين كل صفحات Salah Group
(function () {
  "use strict";

  var SHOP = {
    name: "Salah Group",
    phone: "70467628",
    whatsapp: "96170467628"
  };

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

  window.SG = {
    SHOP: SHOP,
    $: $,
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

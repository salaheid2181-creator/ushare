// صفحة الزبون: تفعيل يوشير أو إلغاء يوشير قديم
(function () {
  "use strict";

  var $ = SG.$;
  var SMS_TO = "1323";

  function smsHref(num) {
    return SG.isIOS()
      ? "sms:" + SMS_TO + "&body=" + encodeURIComponent(num)
      : "sms:" + SMS_TO + "?body=" + encodeURIComponent(num);
  }

  function cleanGb(v) {
    var g = SG.toLatinDigits(v).replace(/[٫,]/g, ".").trim(); // ٫ أو , = فاصلة عشرية
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(g)) return "";
    var n = parseFloat(g);
    return n > 0 ? String(n) : "";
  }

  // ---------- إلغاء يوشير قديم ----------
  function cancelMode() {
    document.title = "Salah Group | إلغاء يوشير القديم";
    if (SG.isIOS()) {
      // آيفون ما بيقبل روابط اتصال فيها # من صفحات الويب
      $("x-android").hidden = true;
      $("x-ios").hidden = false;
    }
    $("cancel").hidden = false;
  }

  // ---------- تفعيل يوشير ----------
  function customerMode(rawN, rawGb) {
    var num = SG.normalizeNumber(rawN);
    if (!num) { $("bad-link").hidden = false; return; }

    var gb = cleanGb(rawGb);
    if (gb) {
      $("c-gb").textContent = gb;
      $("c-title").textContent = "وصلتك " + gb + " جيجا يوشير";
      document.title = "Salah Group | وصلتك " + gb + " جيجا يوشير";
    } else {
      $("c-badge").hidden = true;
      $("c-title").textContent = "وصلك يوشير";
    }

    $("c-sms").href = smsHref(num);
    $("c-num").textContent = num;
    $("c-copy-num").addEventListener("click", function () { SG.copyText(num); });
    $("customer").hidden = false;
  }

  SG.bindCopyButtons();

  var params = new URLSearchParams(location.search);
  if (params.has("cancel")) {
    cancelMode();
    SG.showContact("مرحبا، عندي سؤال عن إلغاء اليوشير القديم.");
  } else if (params.get("n") !== null) {
    customerMode(params.get("n"), params.get("gb"));
    SG.showContact("مرحبا، عندي سؤال عن تفعيل اليوشير.");
  } else {
    // ما في رقم بالرابط: رجّعو عالصفحة الرئيسية
    location.replace("../");
  }
})();

// 🎬 الفيديو بيشتغل جوّا الصفحة، وما بينزل إلا لما الزبون يكبس
document.querySelectorAll("[data-video]").forEach(function (b) {
  b.addEventListener("click", function () {
    var v = document.createElement("video");
    v.src = b.getAttribute("data-video");
    v.controls = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute("playsinline", "");
    v.className = "how-video";
    b.replaceWith(v);
    var p = v.play && v.play();
    if (p && p.catch) p.catch(function () {});
    if (window.SGStats) SGStats.send("video", b.getAttribute("data-video-name") || "", 0, true);
  });
});

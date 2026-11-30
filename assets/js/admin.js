// لوحة الإدارة: عمل روابط تفعيل وإلغاء يوشير
(function () {
  "use strict";

  var $ = SG.$;
  var normalizeNumber = SG.normalizeNumber;
  var numberError = SG.numberError;

  var STORE_KEY = "ushare_primary";
  var LIST_KEY = "ushare_primaries";
  var LIST_MAX = 8;

  function storeGet() { try { return localStorage.getItem(STORE_KEY) || ""; } catch (e) { return ""; } }
  function storeSet(v) { try { localStorage.setItem(STORE_KEY, v); } catch (e) {} }

  // لائحة الخطوط الأساسية المحفوظة (الأحدث أول)
  function listGet() {
    var a = [];
    try { a = JSON.parse(localStorage.getItem(LIST_KEY) || "[]"); } catch (e) {}
    if (!Array.isArray(a)) a = [];
    var last = storeGet();
    if (last && a.indexOf(last) < 0) a.unshift(last);
    return a.filter(function (x) { return /^\d{8}$/.test(x); }).slice(0, LIST_MAX);
  }
  function listSet(a) { try { localStorage.setItem(LIST_KEY, JSON.stringify(a)); } catch (e) {} }

  // عنوان صفحة الزبون (فولدر ushare جنب فولدر admin)
  var base = new URL("../ushare/", location.href.split("#")[0]).href;
  if (location.protocol === "file:") $("file-warn").hidden = false;

  var primary = $("primary"), client = $("client"), cclient = $("cclient");
  var currentLink = "";
  primary.value = storeGet();

  function showErr(input, errEl, msg) {
    errEl.textContent = msg || "";
    errEl.hidden = !msg;
    input.classList.toggle("bad", !!msg);
  }

  // أي تعديل بيخفي الرابط القديم حتى ما ينبعت رابط غلط
  function invalidate() { $("result").hidden = true; }

  function renderChips() {
    var box = $("primary-chips");
    var current = normalizeNumber(primary.value);
    box.textContent = "";
    listGet().forEach(function (num) {
      var chip = document.createElement("span");
      chip.className = "chip" + (num === current ? " on" : "");

      var pick = document.createElement("button");
      pick.type = "button";
      pick.className = "chip-n";
      pick.textContent = num;
      pick.setAttribute("aria-pressed", num === current ? "true" : "false");
      pick.addEventListener("click", function () {
        primary.value = num;
        storeSet(num);
        showErr(primary, $("primary-err"), "");
        invalidate();
        renderChips();
      });

      var del = document.createElement("button");
      del.type = "button";
      del.className = "chip-x";
      del.textContent = "×";
      del.setAttribute("aria-label", "امحي الرقم " + num);
      del.addEventListener("click", function () {
        if (!confirm("بدك تمحي الرقم " + num + " من اللائحة؟")) return;
        listSet(listGet().filter(function (x) { return x !== num; }));
        if (storeGet() === num) storeSet("");
        renderChips();
      });

      chip.appendChild(pick);
      chip.appendChild(del);
      box.appendChild(chip);
    });
  }

  // التبويبات
  // التبويبات: act = تفعيل، cancel = إلغاء، log = السجل
  function selectTab(which) {
    $("tab-act").setAttribute("aria-selected", which === "act" ? "true" : "false");
    $("tab-cancel").setAttribute("aria-selected", which === "cancel" ? "true" : "false");
    $("tab-log").setAttribute("aria-selected", which === "log" ? "true" : "false");
    $("shop-form").hidden = which !== "act";
    $("cancel-form").hidden = which !== "cancel";
    $("log").hidden = which !== "log";
    if (which === "log") renderLog();
    invalidate();
  }
  $("tab-act").addEventListener("click", function () { selectTab("act"); });
  $("tab-cancel").addEventListener("click", function () { selectTab("cancel"); });
  $("tab-log").addEventListener("click", function () { selectTab("log"); });

  // ---------- السجل (بينحفظ عالتلفون بس) ----------
  var LOG_KEY = "ushare_log";
  var LOG_MAX = 300;

  function logGet() {
    try {
      var a = JSON.parse(localStorage.getItem(LOG_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function logSet(a) { try { localStorage.setItem(LOG_KEY, JSON.stringify(a.slice(0, LOG_MAX))); } catch (e) {} }
  function logAdd(entry) {
    entry.t = Date.now();
    logSet([entry].concat(logGet()));
  }

  function waTo(c, msg) {
    return (c ? "https://wa.me/961" + c.replace(/^0/, "") : "https://wa.me/") + "?text=" + encodeURIComponent(msg);
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function whenText(t) {
    var d = new Date(t), now = new Date();
    var time = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    if (sameDay(d, now)) return "اليوم " + time;
    var y = new Date(now); y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return "مبارح " + time;
    return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear() + " " + time;
  }

  function renderLog() {
    var log = logGet();
    var list = $("log-list");
    list.textContent = "";
    $("log-empty").hidden = log.length > 0;
    $("log-clear").hidden = log.length === 0;

    var now = new Date(), todayAct = 0, todayGb = 0, monthAct = 0;
    log.forEach(function (x) {
      var d = new Date(x.t);
      if (x.type !== "act") return;
      if (sameDay(d, now)) { todayAct++; todayGb += Number(x.gb) || 0; }
      if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) monthAct++;
    });
    var stats = $("log-stats");
    stats.textContent = "";
    [["اليوم", todayAct + " تفعيل"], ["جيجا اليوم", String(todayGb)], ["هالشهر", monthAct + " تفعيل"]].forEach(function (st) {
      var box = document.createElement("div");
      var b = document.createElement("b"); b.textContent = st[1];
      var sp = document.createElement("span"); sp.textContent = st[0];
      box.appendChild(b); box.appendChild(sp);
      stats.appendChild(box);
    });
    stats.hidden = log.length === 0;

    log.forEach(function (x) {
      var li = document.createElement("li");
      li.className = "log-item";

      var info = document.createElement("div");
      info.className = "log-info";
      var title = document.createElement("b");
      title.textContent = x.type === "act" ? "تفعيل " + x.gb + " جيجا" : "إلغاء يوشير قديم";
      var sub = document.createElement("span");
      sub.textContent = (x.client ? "للزبون " + x.client : "بلا رقم زبون") +
        (x.primary ? " · من " + x.primary : "") + " · " + whenText(x.t);
      info.appendChild(title);
      info.appendChild(sub);
      li.appendChild(info);

      var again = document.createElement("a");
      again.className = "btn btn-wa btn-sm";
      again.textContent = "ابعت";
      again.href = waTo(x.client, x.msg || x.link);
      again.target = "_blank";
      again.rel = "noopener";
      li.appendChild(again);

      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "btn btn-outline btn-sm";
      copy.textContent = "نسخ";
      copy.addEventListener("click", function () { SG.copyText(x.link); });
      li.appendChild(copy);

      list.appendChild(li);
    });
  }

  $("log-clear").addEventListener("click", function () {
    if (!confirm("بدك تمحي كل السجل؟ ما فيك ترجّعو.")) return;
    logSet([]);
    renderLog();
  });

  // send = true: منفتح واتساب دغري (زر "اعمل وابعت")
  function showResult(link, msg, c, send) {
    currentLink = link;
    var wa = waTo(c, msg);
    $("wa-btn").href = wa;
    if (send) window.open(wa, "_blank", "noopener");
    $("preview-btn").href = link;
    $("link-out").textContent = link;
    $("result").hidden = false;
    $("result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // رقم زبون اختياري: بيرجع الرقم، أو "" إذا فاضي، أو false إذا غلط
  function optionalClient(input) {
    var err = $(input.id + "-err");
    if (!input.value.trim()) { showErr(input, err, ""); return ""; }
    var c = normalizeNumber(input.value);
    if (!c) { showErr(input, err, numberError(input.value)); input.focus(); return false; }
    showErr(input, err, "");
    input.value = c;
    return c;
  }

  $("cancel-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = optionalClient(cclient);
    if (c === false) return;
    var link = base + "?cancel=1";
    var msg =
      "مرحبا 👋\n" +
      "حتى نقدر نفعّلك يوشير جديد من Salah Group، لازم تلغي اليوشير القديم من خطّك أول.\n\n" +
      "اكبس عالرابط وامشي عالخطوات:\n" +
      link;
    logAdd({ type: "cancel", client: c || "", link: link, msg: msg });
    showResult(link, msg, c, isSend(e));
  });

  function isSend(e) {
    return !!(e.submitter && e.submitter.value === "send");
  }

  $("shop-form").addEventListener("submit", function (e) {
    e.preventDefault();

    var n = normalizeNumber(primary.value);
    if (!n) { showErr(primary, $("primary-err"), numberError(primary.value)); primary.focus(); return; }
    showErr(primary, $("primary-err"), "");
    primary.value = n;
    storeSet(n);
    listSet([n].concat(listGet().filter(function (x) { return x !== n; })).slice(0, LIST_MAX));
    renderChips();

    var c = optionalClient(client);
    if (c === false) return;

    var gb = document.querySelector('input[name="gb"]:checked').value;
    var link = base + "?n=" + n + "&gb=" + gb;

    var msg =
      "مرحبا 👋\n" +
      "وصلتك " + gb + " جيجا يوشير من ألفا، من Salah Group.\n\n" +
      "⚠️ حتى تشتغل، لازم تفعّلها خلال 24 ساعة:\n" +
      "1. اكبس عالرابط\n" +
      "2. اكبس الزر الأحمر \"فعّل يوشير هلّق\"\n" +
      "3. اكبس إرسال بالرسائل\n\n" +
      link;

    logAdd({ type: "act", primary: n, gb: gb, client: c || "", link: link, msg: msg });
    showResult(link, msg, c, isSend(e));
  });

  [primary, client, cclient].forEach(function (el) {
    el.addEventListener("input", function () {
      invalidate();
      showErr(el, $(el.id + "-err"), "");
      if (el === primary) renderChips();
    });
  });
  document.querySelectorAll('input[name="gb"]').forEach(function (r) {
    r.addEventListener("change", invalidate);
  });

  $("copy-link").addEventListener("click", function () {
    if (currentLink) SG.copyText(currentLink);
  });

  renderChips();

  // ---------- قفل اللوحة برمز ----------
  // الرمز بينحفظ مشفّر (SHA-256) عالتلفون. بيمنع حدا يفتح اللوحة عهالجهاز بس.
  var PIN_KEY = "sg_admin_pin";
  var OPEN_KEY = "sg_admin_open";

  function pinHash(pin) {
    var bytes = new TextEncoder().encode("salah-group:" + pin);
    return crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }
  function pinGet() { try { return localStorage.getItem(PIN_KEY) || ""; } catch (e) { return ""; } }
  function digits(v) { return SG.toLatinDigits(v).replace(/\D/g, ""); }

  function renderPinState() {
    var on = !!pinGet();
    $("pin-state").textContent = on ? "القفل شغّال: اللوحة بتطلب الرمز كل ما تفتحها من جديد." : "القفل مطفي.";
    $("pin-remove").hidden = !on;
  }

  $("pin-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("pin-new");
    var pin = digits(input.value);
    if (pin.length < 4 || pin.length > 8) {
      showErr(input, $("pin-err"), "الرمز لازم يكون من 4 لـ 8 أرقام.");
      return;
    }
    showErr(input, $("pin-err"), "");
    if (!window.crypto || !crypto.subtle) { SG.toast("المتصفح ما بيدعم القفل"); return; }
    pinHash(pin).then(function (h) {
      try {
        localStorage.setItem(PIN_KEY, h);
        sessionStorage.setItem(OPEN_KEY, "1");
      } catch (err) {}
      input.value = "";
      renderPinState();
      SG.toast("انحفظ الرمز ✓");
    });
  });

  $("pin-remove").addEventListener("click", function () {
    if (!confirm("بدك تشيل القفل؟")) return;
    try { localStorage.removeItem(PIN_KEY); } catch (e) {}
    renderPinState();
  });

  function unlock() {
    try { sessionStorage.setItem(OPEN_KEY, "1"); } catch (e) {}
    document.documentElement.classList.remove("locked");
    $("lock").hidden = true;
  }

  $("lock-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("lock-pin");
    pinHash(digits(input.value)).then(function (h) {
      if (h === pinGet()) { unlock(); input.value = ""; showErr(input, $("lock-err"), ""); }
      else {
        showErr(input, $("lock-err"), "الرمز غلط، جرّب مرة تانية.");
        input.select();
      }
    });
  });

  if (document.documentElement.classList.contains("locked")) {
    $("lock").hidden = false;
    $("lock-pin").focus();
  }
  renderPinState();
})();

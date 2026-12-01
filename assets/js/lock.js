// قفل لوحة الإدارة والمكتب برمز (اختياري)
// الرمز بينحفظ مشفّر (SHA-256) عالتلفون. بيمنع حدا يفتح اللوحة عهالجهاز بس، مش حماية كاملة.
// بالصفحة لازم يكون بالـ head سكربت صغير بيزيد class "locked" عالـ html إذا في رمز.
(function () {
  "use strict";

  var $ = SG.$;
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

  function showErr(input, errEl, msg) {
    errEl.textContent = msg || "";
    errEl.hidden = !msg;
    input.classList.toggle("bad", !!msg);
  }

  // ---------- شاشة القفل ----------
  function buildLock() {
    var logo = document.querySelector('link[rel="icon"]');
    var box = document.createElement("div");
    box.className = "lock";
    box.id = "lock";
    box.innerHTML =
      '<form class="card lock-card" id="lock-form" novalidate>' +
      '<img src="' + (logo ? logo.getAttribute("href") : "") + '" alt="" width="64" height="64">' +
      "<h1>لوحة الإدارة</h1>" +
      '<label class="f" for="lock-pin">اكتب الرمز</label>' +
      '<input type="password" id="lock-pin" inputmode="numeric" autocomplete="off" maxlength="8" class="pin-input">' +
      '<p class="err" id="lock-err" hidden></p>' +
      '<button type="submit" class="btn btn-primary btn-xl">افتح</button>' +
      "</form>";
    document.body.appendChild(box);

    $("lock-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = $("lock-pin");
      pinHash(digits(input.value)).then(function (h) {
        if (h === pinGet()) {
          try { sessionStorage.setItem(OPEN_KEY, "1"); } catch (err) {}
          document.documentElement.classList.remove("locked");
          box.remove();
        } else {
          showErr(input, $("lock-err"), "الرمز غلط، جرّب مرة تانية.");
          input.select();
        }
      });
    });
    $("lock-pin").focus();
  }

  if (document.documentElement.classList.contains("locked")) buildLock();

  // ---------- إعدادات الرمز (بس بالصفحة يلي فيها pin-form) ----------
  if (!$("pin-form")) return;

  function renderPinState() {
    var on = !!pinGet();
    $("pin-state").textContent = on ? "القفل شغّال: اللوحة والمكتب بيطلبوا الرمز كل ما تفتحن من جديد." : "القفل مطفي.";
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

  renderPinState();
})();

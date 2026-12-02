// 📊 إحصائيات بسيطة للصفحة: شو عم يفتحوا الزباين ويدوّروا. بتنحفظ بمشروع مكتب Salah Group
// (salah-group-office، المجموعة site_events)، وبس صاحب المكتب بيقدر يقراها.
// ما منحفظ أسامي ولا أرقام تلفونات: أي رقم طويل بالنص منبدّلو بـ #.
(function () {
  "use strict";

  var KEY = "AIzaSyAxqhcZfW0DPN8pe7pAC7aiIUjNwckdy5Y";
  var DB = "projects/salah-group-office/databases/(default)/documents";
  var URL = "https://firestore.googleapis.com/v1/" + DB + ":commit?key=" + KEY;

  // عالكمبيوتر وقت التجربة ما منسجّل، إلا إذا الرابط فيه ?stats=1
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var on = !local || /[?&]stats=1/.test(location.search);
  try { if (localStorage.getItem("sg_nostats") === "1") on = false; } catch (e) {}

  function day() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function clean(v) {
    return String(v || "").replace(/[0-9٠-٩][0-9٠-٩\s\-]{5,}[0-9٠-٩]/g, "#").replace(/\s+/g, " ").trim().slice(0, 80);
  }
  function rid() {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", s = "";
    for (var i = 0; i < 20; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s;
  }

  // مرّة وحدة بالزيارة لكل شي (ما منسجّل نفس المنتج 10 مرات)
  var seen = {};
  function send(type, v, n, once) {
    if (!on) return;
    v = clean(v);
    if (once) {
      var k = type + "|" + v;
      try { if (sessionStorage.getItem("sgs:" + k)) return; sessionStorage.setItem("sgs:" + k, "1"); }
      catch (e) { if (seen[k]) return; seen[k] = 1; }
    }
    var body = { writes: [{
      update: { name: DB + "/site_events/" + rid(), fields: {
        type: { stringValue: type }, v: { stringValue: v },
        n: { integerValue: String(Math.max(0, Math.min(999, Math.round(n || 0)))) }, day: { stringValue: day() }
      } },
      updateTransforms: [{ fieldPath: "t", setToServerValue: "REQUEST_TIME" }],
      currentDocument: { exists: false }
    }] };
    try {
      fetch(URL, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .catch(function () {});
    } catch (e) {}
  }

  // الزيارة: من وين إجا الزبون
  function source() {
    var q = location.search;
    if (/[?&]p=/.test(q)) return "رابط منتج";
    if (/[?&](n|cancel)=/.test(q)) return "رابط يوشير";
    var r = "";
    try { r = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
    if (!r || r === location.hostname) return "مباشر";
    if (/facebook|fb\.|messenger/.test(r)) return "فيسبوك";
    if (/instagram/.test(r)) return "إنستغرام";
    if (/tiktok/.test(r)) return "تيكتوك";
    if (/whatsapp|wa\.me/.test(r)) return "واتساب";
    if (/google/.test(r)) return "غوغل";
    return r;
  }
  send("view", source(), 0, true);

  window.SGStats = { send: send };
})();

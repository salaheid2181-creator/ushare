// مكتب Salah Group: المهام، ردود جاهزة، التسويق، فحص المتجر، والتقرير
// كل شي ببلاش: بيقرا من تطبيق متاجر غروب، وبيحفظ عالتلفون (localStorage).
(function () {
  "use strict";

  var $ = SG.$;
  // الصفحة الرئيسية للزبائن: جنب فولدر assets
  var commonJs = document.querySelector('script[src$="assets/js/common.js"]');
  var SITE = new URL("../../", commonJs ? commonJs.src : location.href).href;
  var SECTIONS = ["recharges", "internet", "accessory", "cover", "cover_samsung", "cover_infinix", "cover_tecno"];
  var SECTION_NAMES = {
    recharges: "تشريجات", internet: "إنترنت", accessory: "أكسسوارات",
    cover: "كفرات iPhone", cover_samsung: "كفرات Samsung", cover_infinix: "كفرات Infinix", cover_tecno: "كفرات Tecno"
  };
  var appReady = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function store(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function storeSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ================= المكاتب (تبويبات) =================
  var desks = document.querySelectorAll(".desk");

  function showDesk(name) {
    desks.forEach(function (d) {
      d.setAttribute("aria-selected", d.getAttribute("data-desk") === name ? "true" : "false");
    });
    document.querySelectorAll(".desk-panel").forEach(function (p) {
      p.hidden = p.id !== "desk-" + name;
    });
    if (name === "report") {
      renderReport();
      if (window.SGAdmin) SGAdmin.renderLog();
    }
    if (history.replaceState) history.replaceState(null, "", "#" + name);
  }
  desks.forEach(function (d) {
    d.addEventListener("click", function () { showDesk(d.getAttribute("data-desk")); });
  });

  // ================= نسخ وواتساب لأي خانة نص =================
  document.querySelectorAll("[data-copy-from]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = $(b.getAttribute("data-copy-from")).value.trim();
      if (t) SG.copyText(t);
    });
  });
  document.querySelectorAll("[data-wa-from]").forEach(function (a) {
    a.addEventListener("click", function () {
      // بلا رقم: واتساب بيخلّيك تختار لمين تبعت
      a.href = "https://wa.me/?text=" + encodeURIComponent($(a.getAttribute("data-wa-from")).value.trim());
    });
  });

  // ================= المنتجات من التطبيق =================
  function products(section) {
    return (SGApp.liveItems[section] || []);
  }

  function priceText(item) {
    var l = item.live || {};
    var p = l.price ? { price: l.price, currency: l.currency } : null;
    return SGApp.validPrice(p) ? SG.formatPrice(p) : "";
  }

  function groupOf(section, groupId) {
    return products(section).filter(function (it) { return it.id.indexOf(section + "/groups/" + groupId + "/") === 0; });
  }

  function lines(items, withGroup) {
    return items.map(function (it) {
      var p = priceText(it);
      var name = withGroup && it.group && it.name.indexOf(it.group) < 0 ? it.name + " (" + it.group + ")" : it.name;
      return "▫️ " + name + (p ? ": " + p : ": اسألنا عالسعر");
    }).join("\n");
  }

  // لائحة الموديلات (للكفرات): قيمة = "قسم|اسم المجموعة"
  function fillModels(select) {
    select.textContent = "";
    ["cover", "cover_samsung", "cover_infinix", "cover_tecno"].forEach(function (s) {
      var og = document.createElement("optgroup");
      og.label = SGApp.BRANDS[s];
      var seen = {};
      products(s).forEach(function (it) {
        if (seen[it.group]) { seen[it.group]++; return; }
        seen[it.group] = 1;
      });
      Object.keys(seen).forEach(function (g) {
        og.appendChild(new Option(g + " (" + seen[g] + ")", s + "|" + g));
      });
      if (og.children.length) select.appendChild(og);
    });
  }

  function modelItems(value) {
    var parts = String(value || "").split("|");
    return products(parts[0]).filter(function (it) { return it.group === parts[1]; });
  }

  // ================= المهام =================
  var TASKS = "sg_tasks";
  var taskFilter = "open";

  function renderTasks() {
    var tasks = store(TASKS, []);
    var list = $("task-list");
    list.textContent = "";
    var shown = tasks.filter(function (t) {
      return taskFilter === "all" || (taskFilter === "done" ? t.done : !t.done);
    });
    shown.forEach(function (t) {
      var li = el("li", "task-item" + (t.done ? " done" : ""));
      var check = el("button", "task-check", t.done ? "✓" : "");
      check.type = "button";
      check.setAttribute("aria-label", t.done ? "رجّعها لسا" : "علّمها خلصت");
      check.addEventListener("click", function () {
        var all = store(TASKS, []);
        all.forEach(function (x) { if (x.id === t.id) x.done = !x.done; });
        storeSet(TASKS, all);
        renderTasks();
      });
      li.appendChild(check);
      li.appendChild(el("span", "task-text", t.text));
      var del = el("button", "task-del", "×");
      del.type = "button";
      del.setAttribute("aria-label", "امحي المهمة");
      del.addEventListener("click", function () {
        storeSet(TASKS, store(TASKS, []).filter(function (x) { return x.id !== t.id; }));
        renderTasks();
      });
      li.appendChild(del);
      list.appendChild(li);
    });
    var open = tasks.filter(function (t) { return !t.done; }).length;
    $("count-tasks").textContent = open ? open + " لسا" : "";
    $("task-empty").textContent = shown.length ? "" :
      taskFilter === "done" ? "لسا ما خلّصت ولا مهمة." : taskFilter === "open" ? "ما في شي لسا، كلّو خالص 👌" : "ما في مهام.";
  }

  $("task-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var text = $("task-text").value.trim();
    if (!text) { $("task-text").focus(); return; }
    var tasks = store(TASKS, []);
    tasks.unshift({ id: uid(), text: text, done: false, t: Date.now() });
    storeSet(TASKS, tasks);
    $("task-text").value = "";
    if (taskFilter === "done") taskFilter = "open";
    syncFilter();
    renderTasks();
  });

  function syncFilter() {
    document.querySelectorAll("[data-filter]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-filter") === taskFilter ? "true" : "false");
    });
  }
  document.querySelectorAll("[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      taskFilter = b.getAttribute("data-filter");
      syncFilter();
      renderTasks();
    });
  });

  // ================= ردود جاهزة =================
  var replyType = $("reply-type"), replyProduct = $("reply-product"), replyModel = $("reply-model");

  function fillProducts() {
    replyProduct.textContent = "";
    SECTIONS.forEach(function (s) {
      var items = products(s);
      if (!items.length) return;
      var og = document.createElement("optgroup");
      og.label = SECTION_NAMES[s];
      items.forEach(function (it, i) {
        var label = it.group && it.name.indexOf(it.group) < 0 && s.indexOf("cover") === 0 ? it.name + " (" + it.group + ")" : it.name;
        og.appendChild(new Option(label, s + "#" + i));
      });
      replyProduct.appendChild(og);
    });
  }

  function pickedProduct() {
    var v = replyProduct.value.split("#");
    return products(v[0])[Number(v[1])];
  }

  function buildReply() {
    var type = replyType.value;
    $("reply-product-box").hidden = type !== "price";
    $("reply-model-box").hidden = type !== "covers";
    var t = "";
    var hi = "مرحبا 👋\n";

    if (!appReady && ["price", "covers", "ushare", "alfa", "touch"].indexOf(type) >= 0) {
      $("reply-out").value = "عم نحمّل الأسعار من التطبيق...";
      return;
    }

    if (type === "price") {
      var it = pickedProduct();
      if (!it) { $("reply-out").value = ""; return; }
      var p = priceText(it);
      var name = it.group && it.name.indexOf(it.group) < 0 ? it.name + " (" + it.group + ")" : it.name;
      t = hi + (p ? "سعر " + name + " هو " + p + "." : "بالنسبة لـ " + name + "، منخبرك بالسعر هلّق.") +
        "\nبتحب نجهّزلك ياه؟ 🙂\n\nكل منتجاتنا وأسعارنا هون:\n" + SITE;
    } else if (type === "covers") {
      var items = modelItems(replyModel.value);
      t = hi + "هيدي الكفرات الموجودة عنا لـ " + (items[0] ? items[0].group : "تلفونك") + ":\n\n" + lines(items) +
        "\n\nبتقدر تشوف الصور وتطلب من هون:\n" + SITE;
    } else if (type === "ushare") {
      t = hi + "أسعار اليوشير من ألفا:\n\n" + lines(groupOf("internet", "usher").sort(byGb)) +
        "\n\nبنبعتلك ياه وبتفعّلو بكبسة وحدة ✅";
    } else if (type === "alfa") {
      t = hi + "أسعار كروت ألفا:\n\n" + lines(groupOf("recharges", "alfa").sort(byPrice));
    } else if (type === "touch") {
      t = hi + "أسعار كروت تاتش:\n\n" + lines(groupOf("recharges", "mtc").sort(byPrice));
    } else if (type === "activate") {
      t = hi + "حتى تفعّل اليوشير:\n1. اكبس عالرابط يلي بعتناه\n2. اكبس الزر الأحمر \"فعّل يوشير هلّق\"\n3. اكبس إرسال بالرسائل\n\n⚠️ لازم تفعّلو خلال 24 ساعة.\nإذا علقت بشي، احكينا هون 🙂";
    } else if (type === "closed") {
      t = hi + "هلّق المحل مسكّر 🌙\nبس بتقدر تبعتلنا شو بدك، ومنرد عليك أول ما نفتح.\nوبتقدر تشوف كل منتجاتنا وأسعارنا هون:\n" + SITE;
    } else if (type === "thanks") {
      t = "شكراً إلك 🙏\nوصلنا طلبك، وعم نجهّزو هلّق. منخبرك أول ما يصير جاهز.\n" + SG.SHOP.name;
    }
    $("reply-out").value = t;
  }

  function gbOf(it) { var m = /(\d+(?:\.\d+)?)/.exec(it.name); return m ? parseFloat(m[1]) : 0; }
  function byGb(a, b) { return gbOf(a) - gbOf(b); }
  function byPrice(a, b) { return ((a.live && a.live.price) || 0) - ((b.live && b.live.price) || 0); }

  [replyType, replyProduct, replyModel].forEach(function (s) { s.addEventListener("change", buildReply); });

  // الردود المحفوظة
  var SAVED = "sg_replies";

  function renderSaved() {
    var list = $("saved-list");
    list.textContent = "";
    store(SAVED, []).forEach(function (r) {
      var li = el("li", "saved-item");
      var info = el("div", "saved-info");
      info.appendChild(el("b", null, r.title));
      info.appendChild(el("span", "muted", r.text.length > 80 ? r.text.slice(0, 80) + "…" : r.text));
      li.appendChild(info);
      var use = el("button", "btn btn-outline btn-sm", "استعمل");
      use.type = "button";
      use.addEventListener("click", function () {
        $("reply-out").value = r.text;
        $("reply-out").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      li.appendChild(use);
      var del = el("button", "task-del", "×");
      del.type = "button";
      del.setAttribute("aria-label", "امحي الرد " + r.title);
      del.addEventListener("click", function () {
        if (!confirm("بدك تمحي الرد \"" + r.title + "\"؟")) return;
        storeSet(SAVED, store(SAVED, []).filter(function (x) { return x.id !== r.id; }));
        renderSaved();
      });
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  $("saved-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("saved-title").value.trim(), text = $("saved-text").value.trim();
    var err = $("saved-err");
    if (!title || !text) {
      err.textContent = "اكتب اسم الرد والنص.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var all = store(SAVED, []);
    all.push({ id: uid(), title: title, text: text });
    storeSet(SAVED, all);
    $("saved-title").value = "";
    $("saved-text").value = "";
    renderSaved();
    SG.toast("انحفظ الرد ✓");
  });

  // ================= التسويق =================
  var postType = $("post-type"), postModel = $("post-model");
  var FOOT = "\n\n📲 اطلب على واتساب: " + SG.SHOP.phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") + "\n🛒 أو من موقعنا:\n";

  function buildPost() {
    var type = postType.value;
    $("post-model-box").hidden = type !== "covers";
    if (!appReady && type !== "shop") {
      $("post-out").value = "عم نحمّل المنتجات من التطبيق...";
      return;
    }
    var t = "";
    if (type === "offers") {
      var offers = [];
      SECTIONS.forEach(function (s) {
        products(s).forEach(function (it) { if (it.live && it.live.offer) offers.push(it); });
      });
      t = offers.length
        ? "🔥 عروض Salah Group 🔥\n\n" + lines(offers, true) + FOOT + SITE
        : "ما في عروض شغّالة بالتطبيق هلّق.\nفعّل عرض لمنتج بالتطبيق، وبيطلع هون لحالو.";
    } else if (type === "ushare") {
      t = "📶 يوشير ألفا بأحسن الأسعار 📶\n\n" + lines(groupOf("internet", "usher").sort(byGb)) +
        "\n\n✅ منبعتلك ياه وبتفعّلو بكبسة وحدة" + FOOT + SITE;
    } else if (type === "cards") {
      t = "💳 كروت ألفا وتاتش 💳\n\n🔴 ألفا:\n" + lines(groupOf("recharges", "alfa").sort(byPrice)) +
        "\n\n🔵 تاتش:\n" + lines(groupOf("recharges", "mtc").sort(byPrice)) + FOOT + SITE;
    } else if (type === "bundles") {
      t = "🌐 باقات إنترنت ألفا 🌐\n\n📅 أسبوعية:\n" + lines(groupOf("internet", "weekly").sort(byGb)) +
        "\n\n🎁 Alfa Gift:\n" + lines(groupOf("internet", "alfa_gift").sort(byGb)) + FOOT + SITE;
    } else if (type === "covers") {
      var items = modelItems(postModel.value);
      t = "📱 كفرات " + (items[0] ? items[0].group : "") + " وصلت! 📱\n\n" + lines(items) +
        "\n\n👀 شوف الصور كلها عالموقع" + FOOT + SITE;
    } else if (type === "accessories") {
      var acc = products("accessory").filter(function (it) { return priceText(it); });
      t = "🎧 أكسسوارات Salah Group 🎧\n\n" + lines(acc) + FOOT + SITE;
    } else if (type === "shop") {
      t = "✨ Salah Group ✨\n\nكل شي لتلفونك بمحل واحد:\n💳 كروت وتشريج ألفا وتاتش\n📶 يوشير وباقات إنترنت\n📱 كفرات لكل الموديلات\n🎧 سماعات وشواحن وأكسسوارات" +
        FOOT + SITE;
    }
    $("post-out").value = t;
  }

  [postType, postModel].forEach(function (s) { s.addEventListener("change", buildPost); });

  if (navigator.share) {
    $("post-share").hidden = false;
    $("post-share").addEventListener("click", function () {
      navigator.share({ text: $("post-out").value }).catch(function () {});
    });
  }

  // ================= فحص المتجر =================
  var issues = [];

  function where(it, section) {
    return SECTION_NAMES[section] + (it.group && section.indexOf("cover") === 0 ? " ← " + it.group : "");
  }

  function runCheck() {
    issues = [];
    SECTIONS.forEach(function (s) {
      products(s).forEach(function (it) {
        var l = it.live || {};
        var raw = l.rawPrice;
        if (!l.price) {
          issues.push({ it: it, s: s, kind: "price", msg: "ما في سعر" + (raw ? " (مكتوب \"" + raw + "\")" : ""), fix: "حطّلو سعر بالتطبيق." });
        } else if (l.currency !== "USD" && l.price < 10000) {
          issues.push({ it: it, s: s, kind: "price", msg: "السعر " + raw + " ل.ل. صغير كتير", fix: "يمكن ناقص أصفار، متل " + SG.formatPrice({ price: l.price * 1000, currency: "LBP" }) });
        } else if (l.currency === "USD" && l.price > 500) {
          issues.push({ it: it, s: s, kind: "price", msg: "السعر " + raw + "$ كبير كتير", fix: "يمكن العملة لازم تكون ليرة مش دولار." });
        } else if (/[a-z]/i.test(String(raw)) && !/^\s*[\d.,]+\s*$/.test(String(raw))) {
          issues.push({ it: it, s: s, kind: "price", msg: "السعر مكتوب \"" + raw + "\"", fix: "اكتبو أرقام كاملة، لأنو بالتطبيق بيطلع للزبون متل ما هو." });
        }
        if (!it.img) {
          issues.push({ it: it, s: s, kind: "img", msg: "ما إلو صورة", fix: "زيدلو صورة بالتطبيق." });
        }
        if (s.indexOf("cover") === 0) {
          if (/تانية$/.test(it.group)) {
            issues.push({ it: it, s: s, kind: "group", msg: "مش جوّا مجموعة موديل", fix: "حطّو جوّا مجموعة الموديل تبعو بالتطبيق." });
          }
          var words = it.name.trim().split(/\s+/);
          if (!/[؀-ۿ]/.test(it.name) && words.length <= 4) {
            issues.push({ it: it, s: s, kind: "name", msg: "الاسم بس موديل التلفون", fix: "زيد وصف للكفر، متل اللون أو النوع (سيليكون، شفاف...)." });
          }
        }
      });
    });
    renderIssues();
  }

  function renderIssues() {
    var list = $("issue-list");
    list.textContent = "";
    var counts = { price: 0, img: 0, group: 0, name: 0 };
    issues.forEach(function (x) {
      counts[x.kind]++;
      var li = el("li", "issue issue-" + x.kind);
      li.appendChild(el("b", null, x.it.name));
      li.appendChild(el("span", "muted", where(x.it, x.s)));
      li.appendChild(el("span", "issue-msg", x.msg));
      li.appendChild(el("span", "issue-fix", x.fix));
      var add = el("button", "btn btn-outline btn-sm", "زيد عالمهام");
      add.type = "button";
      add.addEventListener("click", function () {
        var tasks = store(TASKS, []);
        tasks.unshift({ id: uid(), text: "صلّح بالتطبيق: " + x.it.name + " (" + where(x.it, x.s) + "): " + x.msg, done: false, t: Date.now() });
        storeSet(TASKS, tasks);
        renderTasks();
        add.disabled = true;
        add.textContent = "انزادت ✓";
      });
      li.appendChild(add);
      list.appendChild(li);
    });
    var stats = $("check-stats");
    stats.textContent = "";
    [["أسعار", counts.price], ["صور", counts.img], ["أسامي ومجموعات", counts.name + counts.group]].forEach(function (s) {
      var box = el("div");
      box.appendChild(el("b", null, String(s[1])));
      box.appendChild(el("span", null, s[0]));
      stats.appendChild(box);
    });
    $("check-empty").hidden = issues.length > 0;
    $("count-check").textContent = issues.length ? issues.length + " غلطة" : "";
  }

  // فحص الصور: منحمّل كل صورة ومنشوف إذا بتفتح (كم وحدة سوا)
  $("check-images").addEventListener("click", function () {
    var btn = $("check-images");
    var todo = [];
    SECTIONS.forEach(function (s) {
      products(s).forEach(function (it) { if (it.img) todo.push({ it: it, s: s }); });
    });
    var done = 0, broken = 0, i = 0;
    btn.disabled = true;
    function next() {
      if (i >= todo.length) return;
      var x = todo[i++];
      var img = new Image();
      var finish = function (ok) {
        if (!ok) {
          broken++;
          issues.push({ it: x.it, s: x.s, kind: "img", msg: "الصورة ما عم تفتح", fix: "ارفعلو الصورة من جديد بالتطبيق." });
        }
        done++;
        btn.textContent = "عم نفحص الصور... " + done + " من " + todo.length;
        if (done === todo.length) {
          btn.textContent = broken ? "خلص فحص الصور: " + broken + " صورة ما بتفتح" : "خلص فحص الصور: كلّن مناح ✓";
          renderIssues();
        } else next();
      };
      img.onload = function () { finish(img.naturalWidth > 0); };
      img.onerror = function () { finish(false); };
      img.src = x.it.img;
    }
    for (var k = 0; k < 6; k++) next();
  });

  // ================= التقرير =================
  function renderReport() {
    var log = store("ushare_log", []);
    var now = new Date();
    var dayKey = function (d) { return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
    var today = dayKey(now);
    var weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 6); weekAgo.setHours(0, 0, 0, 0);

    var t = { act: 0, gb: 0, cancel: 0 }, w = { act: 0, gb: 0 }, m = { act: 0, gb: 0 };
    var byDay = {}, byLine = {};
    log.forEach(function (x) {
      var d = new Date(x.t);
      var isAct = x.type === "act";
      if (dayKey(d) === today) {
        if (isAct) { t.act++; t.gb += Number(x.gb) || 0; } else t.cancel++;
      }
      if (isAct && d >= weekAgo) {
        w.act++; w.gb += Number(x.gb) || 0;
        byDay[dayKey(d)] = (byDay[dayKey(d)] || 0) + (Number(x.gb) || 0);
      }
      if (isAct && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
        m.act++; m.gb += Number(x.gb) || 0;
        if (x.primary) {
          byLine[x.primary] = byLine[x.primary] || { act: 0, gb: 0 };
          byLine[x.primary].act++;
          byLine[x.primary].gb += Number(x.gb) || 0;
        }
      }
    });

    var stats = $("report-stats");
    stats.textContent = "";
    [["اليوم", t.act + " تفعيل · " + t.gb + " جيجا"], ["آخر 7 أيام", w.act + " · " + w.gb + " جيجا"], ["هالشهر", m.act + " · " + m.gb + " جيجا"]].forEach(function (s) {
      var box = el("div");
      box.appendChild(el("b", null, s[1]));
      box.appendChild(el("span", null, s[0]));
      stats.appendChild(box);
    });
    $("count-report").textContent = t.act ? t.act + " اليوم" : "";
    $("count-ushare").textContent = t.act ? t.act + " تفعيل اليوم" : "";

    // أعمدة آخر 7 أيام (جيجا)
    var bars = $("report-bars");
    bars.textContent = "";
    var days = ["أحد", "تنين", "تلاتا", "أربعا", "خميس", "جمعة", "سبت"];
    var vals = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now); d.setDate(now.getDate() - i);
      vals.push({ label: i === 0 ? "اليوم" : days[d.getDay()], v: byDay[dayKey(d)] || 0 });
    }
    var max = Math.max.apply(null, vals.map(function (x) { return x.v; })) || 1;
    vals.forEach(function (x) {
      var col = el("div", "bar");
      col.appendChild(el("span", "bar-val", x.v ? String(x.v) : ""));
      var fill = el("span", "bar-fill");
      fill.style.height = Math.max(4, Math.round(x.v / max * 100)) + "%";
      if (!x.v) fill.classList.add("zero");
      col.appendChild(fill);
      col.appendChild(el("span", "bar-label", x.label));
      col.setAttribute("aria-label", x.label + ": " + x.v + " جيجا");
      bars.appendChild(col);
    });

    var lineList = $("report-lines");
    lineList.textContent = "";
    var keys = Object.keys(byLine).sort(function (a, b) { return byLine[b].gb - byLine[a].gb; });
    if (!keys.length) lineList.appendChild(el("li", "muted", "لسا ما في تفعيلات هالشهر."));
    keys.forEach(function (k) {
      var li = el("li");
      li.appendChild(el("b", null, k));
      li.appendChild(el("span", null, byLine[k].act + " تفعيل · " + byLine[k].gb + " جيجا"));
      lineList.appendChild(li);
    });
  }

  window.SGOffice = {
    refresh: function () {
      renderReport();
      if (window.SGAdmin) SGAdmin.renderLog();
    }
  };

  // ================= البداية =================
  renderTasks();
  renderSaved();
  renderReport();
  buildReply();
  buildPost();

  var start = (location.hash || "").slice(1);
  if (document.querySelector('[data-desk="' + start + '"]')) showDesk(start);

  var status = $("app-status");
  status.textContent = "عم نحمّل المنتجات والأسعار من التطبيق...";
  status.hidden = false;
  SGApp.load(SECTIONS).then(function () {
    appReady = true;
    var failedAll = SECTIONS.every(function (s) { return SGApp.failed[s]; });
    if (failedAll) {
      status.textContent = "ما قدرنا نقرا من التطبيق هلّق. شيك عالنت وافتح المكتب من جديد.";
    } else {
      status.hidden = true;
    }
    fillProducts();
    fillModels(replyModel);
    fillModels(postModel);
    buildReply();
    buildPost();
    runCheck();
  });
})();

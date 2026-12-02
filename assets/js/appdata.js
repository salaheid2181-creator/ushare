// قراءة المنتجات والأسعار من تطبيق متاجر غروب (Firebase eid-cell، متجر EID CELL)
// مشتركة بين الصفحة الرئيسية والمكتب. قراءة بس، ما منكتب شي عالتطبيق.
(function () {
  "use strict";

  var APP_DB = "https://firestore.googleapis.com/v1/projects/eid-cell/databases/(default)/documents/";
  var APP_STORE = "stores/eid_cell/sections/";

  // اسم الماركة لكل قسم كفرات بالتطبيق
  var BRANDS = { cover: "iPhone", cover_samsung: "Samsung", cover_infinix: "Infinix", cover_tecno: "Tecno" };

  var live = {};        // مكان المنتج بالتطبيق -> { price, currency, description, images, offer }
  var liveItems = {};   // قسم بالتطبيق -> [منتجات جاهزة للعرض]
  var groupInfo = {};   // "قسم/مجموعة" -> { title, order, active }
  var failed = {};       // قسم -> true إذا ما قدرنا نقراه

  // سعر بالليرة أقل من 10,000 أكيد غلط بالتطبيق (متل 1150 بدل 1,150,000)، فما منعرضو
  function validPrice(p) {
    return !!p && (p.currency === "USD" ? p.price < 100000 : p.price >= 10000);
  }

  function fieldValue(f) {
    if (!f) return null;
    if ("stringValue" in f) return f.stringValue;
    if ("integerValue" in f) return Number(f.integerValue);
    if ("doubleValue" in f) return f.doubleValue;
    if ("booleanValue" in f) return f.booleanValue;
    if ("arrayValue" in f) return (f.arrayValue.values || []).map(fieldValue);
    if ("timestampValue" in f) return f.timestampValue;
    return null;
  }

  function niceModel(t) {
    return String(t || "").trim().replace(/\s+/g, " ").replace(/^iphone/i, "iPhone");
  }

  function loadGroups(section) {
    return fetch(APP_DB + APP_STORE + section + "/groups?pageSize=300").then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      (d.documents || []).forEach(function (doc) {
        var f = doc.fields || {};
        groupInfo[section + "/" + doc.name.split("/").pop()] = {
          title: niceModel(fieldValue(f.title) || fieldValue(f.name)),
          order: Number(fieldValue(f.order)) || 999,
          active: fieldValue(f.active) !== false
        };
      });
    }).catch(function () {});
  }

  var FIELDS = ["name", "title", "price", "currency", "active", "image", "imageUrl", "images",
                "order", "groupTitle", "modelLabel", "description",
                "offerActive", "showInOffers", "offerPrice", "offerTitle", "createdAt"];

  function loadSection(section) {
    var body = {
      structuredQuery: {
        select: { fields: FIELDS.map(function (f) { return { fieldPath: f }; }) },
        from: [{ collectionId: "products", allDescendants: true }]
      }
    };
    var groupsReady = BRANDS[section] ? loadGroups(section) : Promise.resolve();
    return groupsReady.then(function () {
      return fetch(APP_DB + APP_STORE + section + ":runQuery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (rows) {
      var items = [];
      rows.forEach(function (row) {
        if (!row.document) return;
        var f = row.document.fields || {};
        if (fieldValue(f.active) === false) return;

        var path = row.document.name.split("/" + APP_STORE)[1];
        var cur = String(fieldValue(f.currency) || "LBP").toUpperCase() === "USD" ? "USD" : "LBP";
        var images = (fieldValue(f.images) || []).filter(Boolean);
        var main = fieldValue(f.imageUrl) || fieldValue(f.image) || images[0] || "";
        if (main && images.indexOf(main) < 0) images.unshift(main);

        var offer = null;
        if (fieldValue(f.offerActive) === true && fieldValue(f.showInOffers) !== false) {
          offer = { price: SG.parsePrice(fieldValue(f.offerPrice)), title: fieldValue(f.offerTitle) || "" };
        }

        var info = {
          rawPrice: fieldValue(f.price),
          price: SG.parsePrice(fieldValue(f.price)),
          currency: cur,
          description: String(fieldValue(f.description) || "").trim(),
          images: images,
          offer: offer,
          created: Date.parse(fieldValue(f.createdAt) || "") || 0
        };
        live[path] = info;

        var name = String(fieldValue(f.name) || fieldValue(f.title) || "").trim();
        if (!name) return;

        // المجموعة من مكان المنتج: <قسم>/groups/<مجموعة>/products/<منتج>
        var parts = path.split("/");
        var g = parts[1] === "groups" ? groupInfo[section + "/" + parts[2]] : null;
        if (g && !g.active) return;
        var group = g ? g.title : niceModel(fieldValue(f.groupTitle) || fieldValue(f.modelLabel));
        if (!group && BRANDS[section]) group = "كفرات " + BRANDS[section] + " تانية";

        items.push({
          id: path,
          name: name,
          live: info,
          img: main,
          group: group,
          groupOrder: g ? g.order : 1000,
          brand: BRANDS[section] || "",
          order: Number(fieldValue(f.order)) || 999
        });
      });
      items.sort(function (a, b) {
        return a.groupOrder - b.groupOrder || a.group.localeCompare(b.group) || a.order - b.order;
      });
      liveItems[section] = items;
      saveCache(section);
    }).catch(function () {
      failed[section] = true;
    });
  }

  // ---------- نسخة محفوظة عالتلفون ----------
  // منعرض آخر نسخة دغري، وبنفس الوقت منجيب الأسعار الجديدة من التطبيق ومنحدّث
  var CACHE = "sg_appcache_v1_", MAX_AGE = 14 * 864e5;
  function saveCache(section) {
    try {
      var l = {};
      Object.keys(live).forEach(function (k) { if (k.indexOf(section + "/") === 0) l[k] = live[k]; });
      localStorage.setItem(CACHE + section, JSON.stringify({ at: Date.now(), live: l, items: liveItems[section] || [] }));
    } catch (e) {}
  }
  function cached(sections) {
    var any = false;
    sections.forEach(function (s) {
      try {
        var c = JSON.parse(localStorage.getItem(CACHE + s) || "null");
        if (!c || !c.live || Date.now() - c.at > MAX_AGE) return;
        Object.keys(c.live).forEach(function (k) { live[k] = c.live[k]; });
        (c.items || []).forEach(function (it) { if (live[it.id]) it.live = live[it.id]; });
        liveItems[s] = c.items || [];
        any = true;
      } catch (e) {}
    });
    return any;
  }

  // بيقرا كذا قسم سوا. بيرجع Promise بيخلص لمّا كلّن يخلصوا (حتى لو واحد فشل)
  var started = {};
  function load(sections) {
    return Promise.all(sections.map(function (s) {
      if (!started[s]) started[s] = loadSection(s);
      return started[s];
    }));
  }

  window.SGApp = {
    BRANDS: BRANDS,
    live: live,
    liveItems: liveItems,
    groupInfo: groupInfo,
    failed: failed,
    validPrice: validPrice,
    fieldValue: fieldValue,
    niceModel: niceModel,
    load: load,
    cached: cached
  };
})();

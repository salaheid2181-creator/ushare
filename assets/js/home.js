// الصفحة الرئيسية: المنتجات بالصور والأسعار، وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRODUCTS || { categories: [] };

  function waLink(text) {
    return "https://wa.me/" + SG.SHOP.whatsapp + "?text=" + encodeURIComponent(text);
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ================= القراءة من تطبيق متاجر غروب (متجر EID CELL) =================
  var APP_DB = "https://firestore.googleapis.com/v1/projects/eid-cell/databases/(default)/documents/";
  var APP_STORE = "stores/eid_cell/sections/";
  var PRICE_SECTIONS = ["recharges", "internet"]; // منقرا منها السعر بس

  // اسم الماركة لكل قسم كفرات بالتطبيق
  var BRANDS = { cover: "iPhone", cover_samsung: "Samsung", cover_infinix: "Infinix", cover_tecno: "Tecno" };

  var live = {};        // مكان المنتج بالتطبيق -> { price, currency }
  var liveItems = {};   // قسم بالتطبيق -> [منتجات جاهزة للعرض]
  var loading = true, failed = {};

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

  // سعر بالليرة أقل من 10,000 أكيد غلط بالتطبيق (متل 1150 بدل 1,150,000)، فما منعرضو
  function validPrice(p) {
    return !!p && (p.currency === "USD" ? p.price < 100000 : p.price >= 10000);
  }

  function priceOf(item) {
    var p = item.app ? live[item.app] : item.livePrice;
    if (validPrice(p)) return p;
    var n = parsePrice(item.price);
    return n ? { price: n, currency: data.currency || "LBP" } : null;
  }

  function formatPrice(p) {
    if (p.currency === "USD") {
      return (p.price % 1 === 0 ? String(p.price) : p.price.toFixed(2)) + "$";
    }
    return Math.round(p.price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " ل.ل.";
  }

  function fieldValue(f) {
    if (!f) return null;
    if ("stringValue" in f) return f.stringValue;
    if ("integerValue" in f) return Number(f.integerValue);
    if ("doubleValue" in f) return f.doubleValue;
    if ("booleanValue" in f) return f.booleanValue;
    if ("arrayValue" in f) return (f.arrayValue.values || []).map(fieldValue);
    return null;
  }

  var FIELDS = ["name", "title", "price", "currency", "active", "image", "imageUrl", "images",
                "order", "groupTitle", "modelLabel"];

  // أسامي موديلات الكفرات من مجموعات التطبيق (sections/<قسم>/groups)
  var groupInfo = {}; // "قسم/مجموعة" -> { title, order, active }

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
        var price = parsePrice(fieldValue(f.price));
        var p = price ? { price: price, currency: cur } : null;
        if (p) live[path] = p;

        var name = String(fieldValue(f.name) || fieldValue(f.title) || "").trim();
        if (!name) return;
        // المجموعة من مكان المنتج: <قسم>/groups/<مجموعة>/products/<منتج>
        var parts = path.split("/");
        var g = parts[1] === "groups" ? groupInfo[section + "/" + parts[2]] : null;
        if (g && !g.active) return;
        var group = g ? g.title : niceModel(fieldValue(f.groupTitle) || fieldValue(f.modelLabel));
        if (!group && BRANDS[section]) group = "كفرات " + BRANDS[section] + " تانية";

        var images = fieldValue(f.images);
        items.push({
          id: path,
          name: name,
          livePrice: p,
          img: fieldValue(f.imageUrl) || fieldValue(f.image) || (images && images[0]) || "",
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
    }).catch(function () {
      failed[section] = true;
    });
  }

  // ================= كرت المنتج =================
  function productCard(item, showGroup) {
    var li = el("li", "product");

    var pic = el("div", "product-img");
    if (!item.img) {
      pic.classList.add("no-img");
      pic.appendChild(el("span", null, item.name));
    } else {
      var img = el("img");
      img.src = item.img;
      img.alt = item.name;
      img.loading = "lazy";
      img.width = 240;
      img.height = 240;
      img.onerror = function () {
        // الصورة مش موجودة: منحط اسم المنتج بدالها
        pic.textContent = "";
        pic.classList.add("no-img");
        pic.appendChild(el("span", null, item.name));
      };
      pic.appendChild(img);
    }
    li.appendChild(pic);

    var body = el("div", "product-body");
    var title = el("b", "product-name", item.name);
    title.title = item.name;
    body.appendChild(title);
    var note = showGroup && item.group ? item.group : item.note;
    if (note) body.appendChild(el("span", "product-note", note));

    var p = priceOf(item);
    if (p) body.appendChild(el("span", "price", formatPrice(p)));

    var label = showGroup && item.group && item.group !== item.name ? item.name + " (" + item.group + ")" : item.name;
    var a = el("a", "product-btn", p ? "اطلب" : "اسأل عالسعر");
    a.href = waLink(p ? "مرحبا، بدي اطلب: " + label : "مرحبا، قديش سعر: " + label + "؟");
    a.target = "_blank";
    a.rel = "noopener";
    body.appendChild(a);

    li.appendChild(body);
    return li;
  }

  // ================= الأقسام =================
  var tabs = $("product-tabs"), grid = $("product-grid"), status = $("product-status");
  var filterBox = $("product-filter"), modelSelect = $("model-select");
  var currentCat = null;

  function catById(id) {
    var cat = null;
    data.categories.forEach(function (c) { if (c.id === id) cat = c; });
    return cat;
  }

  function itemsOf(cat) {
    if (!cat.live) return cat.items;
    var all = [];
    cat.live.forEach(function (s) { all = all.concat(liveItems[s] || []); });
    return all;
  }

  // لائحة "اختار موديل تلفونك" للكفرات، مقسومة حسب الماركة
  function fillModels(items) {
    var keep = modelSelect.value;
    modelSelect.textContent = "";
    modelSelect.appendChild(new Option("كل الموديلات (" + items.length + ")", ""));
    var byBrand = {};
    items.forEach(function (it) {
      var b = it.brand || "غير ذلك";
      var g = it.group || "غير ذلك";
      byBrand[b] = byBrand[b] || {};
      byBrand[b][g] = (byBrand[b][g] || 0) + 1;
    });
    Object.keys(byBrand).forEach(function (b) {
      var og = document.createElement("optgroup");
      og.label = b;
      og.appendChild(new Option("كل كفرات " + b, "brand:" + b));
      Object.keys(byBrand[b]).forEach(function (g) {
        og.appendChild(new Option(g + " (" + byBrand[b][g] + ")", "group:" + b + "|" + g));
      });
      modelSelect.appendChild(og);
    });
    modelSelect.value = keep;
    if (modelSelect.value !== keep) modelSelect.value = "";
  }

  function applyFilter(items) {
    var v = modelSelect.value;
    if (!v) return items;
    if (v.indexOf("brand:") === 0) {
      var b = v.slice(6);
      return items.filter(function (it) { return (it.brand || "غير ذلك") === b; });
    }
    var parts = v.slice(6).split("|");
    return items.filter(function (it) {
      return (it.brand || "غير ذلك") === parts[0] && (it.group || "غير ذلك") === parts[1];
    });
  }

  function showStatus(msg) {
    status.textContent = msg || "";
    status.hidden = !msg;
  }

  function showCategory(id) {
    var cat = catById(id);
    if (!cat) return;
    if (currentCat !== id) modelSelect.value = "";
    currentCat = id;

    tabs.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });

    var items = itemsOf(cat);
    var isCovers = cat.live && cat.live.some(function (s) { return BRANDS[s]; });
    filterBox.hidden = !(isCovers && items.length);
    if (isCovers && items.length) {
      fillModels(items);
      items = applyFilter(items);
    }

    grid.textContent = "";
    items.forEach(function (item) { grid.appendChild(productCard(item, cat.live)); });

    if (cat.live && !items.length) {
      var anyFailed = cat.live.some(function (s) { return failed[s]; });
      showStatus(loading ? "عم نحمّل المنتجات..." :
        anyFailed ? "ما قدرنا نحمّل المنتجات هلّق. احكينا على واتساب ومنخبرك شو في." :
        "ما في منتجات بهالقسم هلّق.");
    } else {
      showStatus("");
    }
  }

  modelSelect.addEventListener("change", function () { if (currentCat) showCategory(currentCat); });

  data.categories.forEach(function (c, i) {
    var b = el("button", null, c.title);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("data-id", c.id);
    b.addEventListener("click", function () { showCategory(c.id); });
    tabs.appendChild(b);
    if (i === 0) showCategory(c.id);
  });

  // منقرا أقسام الأسعار وكل الأقسام يلي منتجاتها من التطبيق، وبعدين منرجع نرسم
  var sections = PRICE_SECTIONS.slice();
  data.categories.forEach(function (c) {
    (c.live || []).forEach(function (s) { if (sections.indexOf(s) < 0) sections.push(s); });
  });
  Promise.all(sections.map(loadSection)).then(function () {
    loading = false;
    if (currentCat) showCategory(currentCat);
  });

  // كروت الخدمات بتفتح القسم تبعها بالمنتجات
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () { showCategory(a.getAttribute("data-cat")); });
  });

  // أزرار واتساب العامة
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
  });
})();

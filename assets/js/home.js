// الصفحة الرئيسية: المنتجات بالصور والأسعار، وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRODUCTS || { categories: [] };

  function waLink(text) {
    return "https://wa.me/" + SG.SHOP.whatsapp + "?text=" + encodeURIComponent(text);
  }

  // ---------- الأسعار من تطبيق متاجر غروب ----------
  var APP_DB = "https://firestore.googleapis.com/v1/projects/eid-cell/databases/(default)/documents/";
  var APP_STORE = "stores/eid_cell/sections/";
  var APP_SECTIONS = ["recharges", "internet"];
  var live = {}; // app path -> { price: رقم, currency: "LBP" | "USD" }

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
  function priceOf(item) {
    var p = item.app && live[item.app];
    if (p && (p.currency === "USD" || p.price >= 10000)) return p;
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
    if ("integerValue" in f) return f.integerValue;
    if ("doubleValue" in f) return f.doubleValue;
    if ("booleanValue" in f) return f.booleanValue;
    return null;
  }

  function loadSection(section) {
    var body = {
      structuredQuery: {
        select: { fields: [{ fieldPath: "price" }, { fieldPath: "currency" }, { fieldPath: "active" }] },
        from: [{ collectionId: "products", allDescendants: true }]
      }
    };
    return fetch(APP_DB + APP_STORE + section + ":runQuery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (rows) {
      rows.forEach(function (row) {
        if (!row.document) return;
        var f = row.document.fields || {};
        if (fieldValue(f.active) === false) return;
        var price = parsePrice(fieldValue(f.price));
        if (!price) return;
        var path = row.document.name.split("/" + APP_STORE)[1];
        var cur = String(fieldValue(f.currency) || "LBP").toUpperCase() === "USD" ? "USD" : "LBP";
        live[path] = { price: price, currency: cur };
      });
    });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function productCard(item) {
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
      pic.appendChild(img);
    }
    li.appendChild(pic);

    var body = el("div", "product-body");
    body.appendChild(el("b", "product-name", item.name));
    if (item.note) body.appendChild(el("span", "product-note", item.note));

    var p = priceOf(item);
    var priced = !!p;
    if (priced) body.appendChild(el("span", "price", formatPrice(p)));

    var a = el("a", "product-btn", priced ? "اطلب" : "اسأل عالسعر");
    a.href = waLink(priced
      ? "مرحبا، بدي اطلب: " + item.name
      : "مرحبا، قديش سعر: " + item.name + "؟");
    a.target = "_blank";
    a.rel = "noopener";
    body.appendChild(a);

    li.appendChild(body);
    return li;
  }

  // ---------- المنتجات ----------
  var tabs = $("product-tabs"), grid = $("product-grid");
  var currentCat = null;

  function showCategory(id) {
    var cat = null;
    data.categories.forEach(function (c) { if (c.id === id) cat = c; });
    if (!cat) return;
    currentCat = id;

    tabs.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });

    grid.textContent = "";
    cat.items.forEach(function (item) { grid.appendChild(productCard(item)); });
  }

  data.categories.forEach(function (c, i) {
    var b = el("button", null, c.title);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("data-id", c.id);
    b.addEventListener("click", function () { showCategory(c.id); });
    tabs.appendChild(b);
    if (i === 0) showCategory(c.id);
  });

  // بعد ما توصل الأسعار من التطبيق، منرجع نرسم القسم المفتوح
  Promise.all(APP_SECTIONS.map(function (s) {
    return loadSection(s).catch(function () {});
  })).then(function () {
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

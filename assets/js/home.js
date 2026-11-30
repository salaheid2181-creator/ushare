// الصفحة الرئيسية: المنتجات بالصور والأسعار، وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRODUCTS || { categories: [] };

  function waLink(text) {
    return "https://wa.me/" + SG.SHOP.whatsapp + "?text=" + encodeURIComponent(text);
  }

  function hasPrice(item) {
    return item.price !== null && item.price !== undefined && item.price !== "";
  }

  function formatPrice(p) {
    var n = Number(p);
    var s = n % 1 === 0 ? String(n) : n.toFixed(2);
    return data.currency === "$" ? "$" + s : s + " " + (data.currency || "");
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
    if (item.img) {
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

    var priced = hasPrice(item);
    if (priced) body.appendChild(el("span", "price", formatPrice(item.price)));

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

  function showCategory(id) {
    var cat = null;
    data.categories.forEach(function (c) { if (c.id === id) cat = c; });
    if (!cat) return;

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

  if (data.updated) {
    $("price-updated").textContent = "آخر تحديث للأسعار: " + data.updated;
    $("price-updated").hidden = false;
  }

  // كروت الخدمات بتفتح القسم تبعها بالمنتجات
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () { showCategory(a.getAttribute("data-cat")); });
  });

  // أزرار واتساب العامة
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
  });
})();

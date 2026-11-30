// الصفحة الرئيسية: لائحة الأسعار وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRICES || { categories: [] };

  function waLink(text) {
    return "https://wa.me/" + SG.SHOP.whatsapp + "?text=" + encodeURIComponent(text);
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

  // ---------- الأسعار ----------
  var tabs = $("price-tabs"), list = $("price-list");

  function showCategory(id) {
    var cat = null;
    data.categories.forEach(function (c) { if (c.id === id) cat = c; });
    if (!cat) return;

    tabs.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });

    list.textContent = "";
    cat.items.forEach(function (item) {
      var li = el("li", "price-row");
      var info = el("div", "price-info");
      info.appendChild(el("b", null, item.name));
      if (item.note) info.appendChild(el("span", null, item.note));
      li.appendChild(info);

      var hasPrice = item.price !== null && item.price !== undefined && item.price !== "";
      if (hasPrice) li.appendChild(el("span", "price", formatPrice(item.price)));

      var a = el("a", "price-ask", hasPrice ? "اطلب" : "اسأل عالسعر");
      a.href = waLink(hasPrice
        ? "مرحبا، بدي اطلب: " + item.name
        : "مرحبا، قديش سعر: " + item.name + "؟");
      a.target = "_blank";
      a.rel = "noopener";
      li.appendChild(a);

      list.appendChild(li);
    });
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

  // كروت الخدمات بتفتح القسم تبعها بالأسعار
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () { showCategory(a.getAttribute("data-cat")); });
  });

  // أزرار واتساب العامة
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
  });
})();

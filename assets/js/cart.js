// سلّة الطلبات: الزبون بيجمّع كذا منتج وبيبعت طلب واحد على واتساب
(function () {
  "use strict";

  var $ = SG.$;
  var KEY = "sg_cart";
  var items = load();

  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(a) ? a.filter(function (x) { return x && x.key && x.name && x.qty > 0; }) : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
  }

  function find(key) {
    for (var i = 0; i < items.length; i++) if (items[i].key === key) return items[i];
    return null;
  }

  function count() {
    return items.reduce(function (n, x) { return n + x.qty; }, 0);
  }

  // المجموع لكل عملة، وعدد الأغراض يلي ما إلها سعر
  function totals() {
    var t = { LBP: 0, USD: 0, unpriced: 0 };
    items.forEach(function (x) {
      if (x.price) t[x.currency === "USD" ? "USD" : "LBP"] += x.price * x.qty;
      else t.unpriced += x.qty;
    });
    return t;
  }

  function totalText(t) {
    var parts = [];
    if (t.LBP) parts.push(SG.formatPrice({ price: t.LBP, currency: "LBP" }));
    if (t.USD) parts.push(SG.formatPrice({ price: t.USD, currency: "USD" }));
    return parts.join(" + ");
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- الزر العايم تحت ----------
  function renderBar() {
    var bar = $("cart-bar");
    var n = count();
    bar.hidden = n === 0;
    $("cart-count").textContent = n;
    var t = totals();
    $("cart-bar-total").textContent = totalText(t) || "شوف الطلب";
  }

  // ---------- لائحة السلّة ----------
  function renderList() {
    var list = $("cart-list");
    list.textContent = "";
    $("cart-empty").hidden = items.length > 0;
    $("cart-footer").hidden = items.length === 0;

    items.forEach(function (x) {
      var li = el("li", "cart-item");

      var pic = el("div", "cart-img");
      if (x.img) {
        var img = el("img");
        img.src = x.img;
        img.alt = "";
        img.onerror = function () { pic.textContent = ""; };
        pic.appendChild(img);
      }
      li.appendChild(pic);

      var info = el("div", "cart-info");
      info.appendChild(el("b", null, x.name));
      if (x.group) info.appendChild(el("span", "muted", x.group));
      info.appendChild(el("span", "price", x.price
        ? SG.formatPrice({ price: x.price * x.qty, currency: x.currency })
        : "السعر بيتأكد معك"));
      li.appendChild(info);

      var qty = el("div", "qty");
      var minus = el("button", null, x.qty > 1 ? "−" : "×");
      minus.type = "button";
      minus.setAttribute("aria-label", x.qty > 1 ? "نقّص واحد" : "شيل من السلّة");
      minus.addEventListener("click", function () { setQty(x.key, x.qty - 1); });
      var plus = el("button", null, "+");
      plus.type = "button";
      plus.setAttribute("aria-label", "زيد واحد");
      plus.addEventListener("click", function () { setQty(x.key, x.qty + 1); });
      qty.appendChild(plus);
      qty.appendChild(el("span", null, String(x.qty)));
      qty.appendChild(minus);
      li.appendChild(qty);

      list.appendChild(li);
    });

    var t = totals();
    $("cart-total").textContent = totalText(t) || "—";
    $("cart-unpriced").hidden = !t.unpriced;
    $("whish-amount").textContent = totalText(t) ? "المبلغ: " + totalText(t) : "";
    $("whish-wait").hidden = !t.unpriced;
    $("line-box").hidden = !items.some(function (x) { return x.line; });
  }

  function render() {
    renderBar();
    if ($("cart-dialog").open) renderList();
  }

  function setQty(key, q) {
    var x = find(key);
    if (!x) return;
    if (q <= 0) items = items.filter(function (y) { return y.key !== key; });
    else x.qty = Math.min(q, 99);
    save();
    render();
  }

  // item: { key, name, group, img, price: رقم أو null, currency }
  function add(item) {
    var x = find(item.key);
    if (x) {
      x.qty = Math.min(x.qty + 1, 99);
      x.price = item.price; // آخر سعر
      x.currency = item.currency;
      x.line = !!item.line;
    } else {
      items.push({
        key: item.key, name: item.name, group: item.group || "", img: item.img || "",
        price: item.price || null, currency: item.currency || "LBP", qty: 1, line: !!item.line
      });
    }
    save();
    render();
    SG.toast("انزاد عالسلّة ✓");
    var bar = $("cart-bar");
    bar.classList.remove("bump");
    void bar.offsetWidth;
    bar.classList.add("bump");
  }

  function orderMessage() {
    var lines = ["مرحبا Salah Group 👋", "بدي اطلب:", ""];
    items.forEach(function (x, i) {
      var name = x.group && x.name.indexOf(x.group) < 0 ? x.name + " (" + x.group + ")" : x.name;
      var price = x.price ? " = " + SG.formatPrice({ price: x.price * x.qty, currency: x.currency }) : " (اسأل عالسعر)";
      lines.push((i + 1) + ". " + name + " × " + x.qty + price);
      lines.push("   🖼️ " + SG.productLink(x.key)); // بيفتح المنتج مع صورتو
    });
    var t = totals();
    lines.push("");
    if (totalText(t)) lines.push("المجموع: " + totalText(t) + (t.unpriced ? " + أغراض بلا سعر" : ""));
    var note = $("cart-note").value.trim();
    var line = lineNumber();
    if (line && items.some(function (x) { return x.line; })) lines.push("📱 الرقم يلي بدّو يتعبّى: " + line);
    if (note) lines.push("ملاحظة: " + note);
    if ($("whish-box").open) lines.push("الدفع: Whish Money");
    return lines.join("\n");
  }

  // رقم الخط: اختياري. إذا مكتوب صح منرتّبو، وإذا لأ منبعتو متل ما هو
  var LINE = "sg_line";
  function lineNumber() {
    var raw = $("cart-line").value.trim();
    if (!raw) return "";
    var n = SG.normalizeNumber(raw);
    return n ? n.slice(0, 2) + " " + n.slice(2, 5) + " " + n.slice(5) : raw;
  }
  try { $("cart-line").value = localStorage.getItem(LINE) || ""; } catch (e) {}
  $("cart-line").addEventListener("input", function () {
    var raw = $("cart-line").value.trim();
    $("line-hint").hidden = !raw || !!SG.normalizeNumber(raw);
    try { localStorage.setItem(LINE, raw); } catch (e) {}
  });

  function open() {
    renderList();
    $("cart-dialog").showModal();
  }

  // ---------- الربط ----------
  $("cart-bar").addEventListener("click", open);
  $("cart-close").addEventListener("click", function () { $("cart-dialog").close(); });
  $("cart-dialog").addEventListener("click", function (e) {
    if (e.target === $("cart-dialog")) $("cart-dialog").close(); // كبسة برّا اللوحة
  });
  $("cart-send").addEventListener("click", function () {
    $("cart-send").href = SG.waLink(orderMessage());
    if (window.SGStats) SGStats.send("order", "", count(), false);
  });
  $("whish-copy").addEventListener("click", function () {
    var n = SG.SHOP.phone;
    function done() { SG.toast("انسخ الرقم ✓ " + n); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(n).then(done, function () { prompt("الرقم:", n); });
    else prompt("الرقم:", n);
  });
  $("cart-clear").addEventListener("click", function () {
    if (!confirm("بدك تفضّي السلّة؟")) return;
    items = [];
    save();
    render();
  });

  // إذا السلّة تغيّرت بصفحة تانية مفتوحة
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { items = load(); render(); }
  });

  renderBar();
  window.SGCart = { add: add, open: open, count: count };
})();

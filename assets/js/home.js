// الصفحة الرئيسية: المنتجات، البحث، العروض، تفاصيل المنتج، وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRODUCTS || { categories: [] };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ================= القراءة من تطبيق متاجر غروب (متجر EID CELL) =================
  var APP_DB = "https://firestore.googleapis.com/v1/projects/eid-cell/databases/(default)/documents/";
  var APP_STORE = "stores/eid_cell/sections/";
  var PRICE_SECTIONS = ["recharges", "internet"]; // منقرا منها السعر والوصف بس

  // اسم الماركة لكل قسم كفرات بالتطبيق
  var BRANDS = { cover: "iPhone", cover_samsung: "Samsung", cover_infinix: "Infinix", cover_tecno: "Tecno" };

  var live = {};        // مكان المنتج بالتطبيق -> { price, currency, description, images, offer }
  var liveItems = {};   // قسم بالتطبيق -> [منتجات جاهزة للعرض]
  var groupInfo = {};   // "قسم/مجموعة" -> { title, order, active }
  var loading = true, failed = {};

  // سعر بالليرة أقل من 10,000 أكيد غلط بالتطبيق (متل 1150 بدل 1,150,000)، فما منعرضو
  function validPrice(p) {
    return !!p && (p.currency === "USD" ? p.price < 100000 : p.price >= 10000);
  }

  function liveOf(item) {
    return item.app ? live[item.app] : item.live;
  }

  function priceOf(item) {
    var l = liveOf(item);
    var p = l && l.price ? { price: l.price, currency: l.currency } : null;
    if (validPrice(p)) return p;
    var n = SG.parsePrice(item.price);
    return n ? { price: n, currency: data.currency || "LBP" } : null;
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
                "offerActive", "showInOffers", "offerPrice", "offerTitle"];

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
          price: SG.parsePrice(fieldValue(f.price)),
          currency: cur,
          description: String(fieldValue(f.description) || "").trim(),
          images: images,
          offer: offer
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
    }).catch(function () {
      failed[section] = true;
    });
  }

  // ================= كرت المنتج =================
  function imageInto(box, src, name) {
    function fallback() {
      box.textContent = "";
      box.classList.add("no-img");
      box.appendChild(el("span", null, name));
    }
    if (!src) return fallback();
    var img = el("img");
    img.src = src;
    img.alt = name;
    img.loading = "lazy";
    img.width = 240;
    img.height = 240;
    img.onerror = fallback;
    box.appendChild(img);
  }

  function cartItem(item) {
    var p = priceOf(item);
    return {
      key: item.id, name: item.name, group: item.group || "", img: item.img || "",
      price: p ? p.price : null, currency: p ? p.currency : "LBP"
    };
  }

  function productCard(item, showGroup) {
    var li = el("li", "product");

    var open = el("button", "product-open");
    open.type = "button";
    open.setAttribute("aria-label", "تفاصيل " + item.name);
    open.addEventListener("click", function () { showDetails(item); });

    var pic = el("div", "product-img");
    imageInto(pic, item.img, item.name);
    var l = liveOf(item);
    if (l && l.offer) pic.appendChild(el("span", "offer-badge", "عرض"));
    open.appendChild(pic);

    var body = el("div", "product-body");
    var title = el("b", "product-name", item.name);
    body.appendChild(title);
    var note = showGroup && item.group ? item.group : item.note;
    if (note) body.appendChild(el("span", "product-note", note));

    var p = priceOf(item);
    body.appendChild(el("span", p ? "price" : "price ask", p ? SG.formatPrice(p) : "اسأل عالسعر"));
    open.appendChild(body);
    li.appendChild(open);

    var add = el("button", "product-btn", "زيد عالسلّة");
    add.type = "button";
    add.addEventListener("click", function () { SGCart.add(cartItem(item)); });
    li.appendChild(add);
    return li;
  }

  // ================= تفاصيل المنتج =================
  var dialog = $("product-dialog");
  var detailItem = null;

  function showDetails(item) {
    detailItem = item;
    var l = liveOf(item) || {};
    var images = l.images && l.images.length ? l.images : (item.img ? [item.img] : []);

    var gal = $("pd-gallery");
    gal.textContent = "";
    if (!images.length) images = [""];
    images.forEach(function (src) {
      var box = el("div", "pd-img");
      imageInto(box, src, item.name);
      var img = box.querySelector("img");
      if (img) img.loading = "eager";
      gal.appendChild(box);
    });
    gal.scrollLeft = 0;
    $("pd-dots").textContent = images.length > 1 ? "اسحب لتشوف " + images.length + " صور" : "";

    $("pd-name").textContent = item.name;
    $("pd-group").textContent = item.group || item.note || "";
    $("pd-group").hidden = !(item.group || item.note);

    var p = priceOf(item);
    $("pd-price").textContent = p ? SG.formatPrice(p) : "السعر عند الطلب";
    $("pd-price").className = p ? "price pd-price" : "price ask pd-price";

    var desc = l.description || "";
    $("pd-desc").textContent = desc;
    $("pd-desc").hidden = !desc;

    var label = item.group && item.name.indexOf(item.group) < 0 ? item.name + " (" + item.group + ")" : item.name;
    $("pd-ask").href = SG.waLink(p ? "مرحبا، عندي سؤال عن: " + label : "مرحبا، قديش سعر: " + label + "؟");

    dialog.showModal();
  }

  $("pd-add").addEventListener("click", function () {
    if (detailItem) SGCart.add(cartItem(detailItem));
    dialog.close();
  });
  $("pd-close").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });

  // ================= الأقسام =================
  var tabs = $("product-tabs"), grid = $("product-grid"), status = $("product-status");
  var filterBox = $("product-filter"), modelSelect = $("model-select");
  var search = $("product-search");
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

  function drawGrid(items, showGroup) {
    grid.textContent = "";
    items.forEach(function (item) { grid.appendChild(productCard(item, showGroup)); });
  }

  function showCategory(id) {
    var cat = catById(id);
    if (!cat) return;
    if (search.value) { search.value = ""; }
    if (currentCat !== id) modelSelect.value = "";
    currentCat = id;
    tabs.hidden = false;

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

    drawGrid(items, !!cat.live);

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

  // ================= البحث =================
  // منوحّد الكتابة: أ/إ/آ = ا، ة = ه، ى = ي، جيغا = جيجا، أرقام عربية = عادية
  function norm(s) {
    return SG.toLatinDigits(String(s || "")).toLowerCase()
      .replace(/[ً-ْـ]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/غ/g, "ج")
      .replace(/\s+/g, " ").trim();
  }

  // كلمات بالعربي والإنكليزي بتعني نفس الشي (مكتوبة بعد norm)
  var SYNONYMS = {
    "ايفون": ["iphone"], "ايفن": ["iphone"], "ابل": ["iphone", "apple"], "iphone": ["ايفون"],
    "سامسونج": ["samsung"], "سامسنج": ["samsung"], "جالكسي": ["galaxy", "samsung"], "samsung": ["سامسونج"],
    "تكنو": ["tecno"], "تيكنو": ["tecno"], "tecno": ["تكنو"],
    "انفينكس": ["infinix"], "انفنكس": ["infinix"], "infinix": ["انفينكس"],
    "الفا": ["alfa"], "alfa": ["الفا"], "تاتش": ["touch", "mtc"], "touch": ["تاتش"], "mtc": ["تاتش"],
    "يوشير": ["ushare", "usher"], "ushare": ["يوشير"], "usher": ["يوشير"],
    "gb": ["جيجا"], "جيجا": ["gb"], "كفر": ["كفرات", "cover", "case"], "cover": ["كفر"], "case": ["كفر"],
    "شاحن": ["charger"], "charger": ["شاحن"], "سماعه": ["سماعات", "airpods"], "سماعات": ["airpods"],
    "كبل": ["وصله", "cable"], "وصله": ["كبل", "cable"], "cable": ["كبل", "وصله"]
  };

  function allItems() {
    var out = [];
    data.categories.forEach(function (c) {
      itemsOf(c).forEach(function (it) { out.push({ item: it, cat: c }); });
    });
    return out;
  }

  function runSearch() {
    var q = norm(search.value);
    if (!q) {
      if (currentCat) showCategory(currentCat);
      return;
    }
    var words = q.split(" ").map(function (w) { return [w].concat(SYNONYMS[w] || []); });
    var found = allItems().filter(function (x) {
      var hay = norm([x.item.name, x.item.note, x.item.group, x.item.brand, x.cat.title].join(" "));
      return words.every(function (alts) {
        return alts.some(function (w) { return hay.indexOf(w) >= 0; });
      });
    }).map(function (x) { return x.item; });

    tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", "false"); });
    filterBox.hidden = true;
    drawGrid(found, true);
    showStatus(found.length ? "" : (loading ? "عم نحمّل المنتجات..." :
      "ما لقينا شي. جرّب كلمة تانية، أو ابعتلنا على واتساب شو بدك."));
    $("search-count").textContent = found.length ? "لقينا " + found.length + " منتج" : "";
  }

  var searchTimer;
  search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (!search.value) $("search-count").textContent = "";
      runSearch();
    }, 150);
  });

  // ================= العروض =================
  function drawOffers() {
    var list = [];
    allItems().forEach(function (x) {
      var l = liveOf(x.item);
      if (l && l.offer && list.indexOf(x.item) < 0) list.push(x.item);
    });
    var box = $("offers-grid");
    box.textContent = "";
    list.forEach(function (item) { box.appendChild(productCard(item, true)); });
    $("offers").hidden = !list.length;
  }

  // ================= زورنا =================
  function drawVisit() {
    var s = SG.SHOP;
    if (!s.address && !s.hours && !s.mapsUrl) return;
    $("visit-address").textContent = s.address;
    $("visit-address-row").hidden = !s.address;
    $("visit-hours").textContent = s.hours;
    $("visit-hours-row").hidden = !s.hours;
    if (s.mapsUrl) $("visit-map").href = s.mapsUrl;
    $("visit-map").hidden = !s.mapsUrl;
    $("visit").hidden = false;
    $("nav-visit").hidden = false;
  }

  // ================= البداية =================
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
    drawOffers();
    if (search.value) runSearch();
    else if (currentCat) showCategory(currentCat);
  });

  // كروت الخدمات بتفتح القسم تبعها بالمنتجات
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () { showCategory(a.getAttribute("data-cat")); });
  });

  // أزرار واتساب العامة
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = SG.waLink(a.getAttribute("data-wa"));
  });

  drawVisit();
})();

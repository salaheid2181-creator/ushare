// الصفحة الرئيسية: المنتجات، البحث، العروض، تفاصيل المنتج، وأزرار الخدمات
(function () {
  "use strict";

  var $ = SG.$;
  var data = window.SG_PRODUCTS || { categories: [] };
  (function arrange() {
    var by = {};
    data.categories.forEach(function (c) { by[c.id] = c; });
    if (!by.alfa || !by.touch) return;
    var recharge = {
      id: "recharge", title: "تشريج",
      items: by.alfa.items.concat(by.touch.items),
      subs: [{ id: "alfa", title: "ألفا", items: by.alfa.items }, { id: "touch", title: "تاتش", items: by.touch.items }]
    };
    data.categories = [by.accessories, recharge, by.ushare, by.bundles, by.covers].filter(Boolean);
  })();

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ================= الأسعار والمنتجات من التطبيق (assets/js/appdata.js) =================
  var BRANDS = SGApp.BRANDS, live = SGApp.live, liveItems = SGApp.liveItems, failed = SGApp.failed;
  var validPrice = SGApp.validPrice;
  var PRICE_SECTIONS = ["recharges", "internet"]; // منقرا منها السعر والوصف بس
  var loading = true;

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

  // الكروت والأيام واليوشير والباقات بيتعبّوا على خط، فمنسأل عن الرقم بالسلّة
  var LINE_CATS = ["recharge", "ushare", "bundles"];
  function catIdOf(item) {
    var found = null;
    data.categories.forEach(function (c) {
      if (found) return;
      if (itemsOf(c).indexOf(item) >= 0) found = c.id;
    });
    return found;
  }
  function cartItem(item) {
    var p = priceOf(item);
    return {
      key: item.id, name: item.name, group: item.group || "", img: item.img || "",
      price: p ? p.price : null, currency: p ? p.currency : "LBP",
      line: LINE_CATS.indexOf(catIdOf(item)) >= 0
    };
  }

  // ================= المفضّلة (عتلفون الزبون) =================
  var FAV = "sg_favs";
  function favs() { try { var a = JSON.parse(localStorage.getItem(FAV) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function isFav(item) { return favs().indexOf(item.id) >= 0; }
  function toggleFav(item) {
    var a = favs(), i = a.indexOf(item.id);
    if (i >= 0) a.splice(i, 1); else { a.unshift(item.id); if (window.SGStats) SGStats.send("fav", item.name, 0, true); }
    try { localStorage.setItem(FAV, JSON.stringify(a.slice(0, 60))); } catch (e) {}
    SG.toast(i >= 0 ? "انشال من المفضّلة" : "انزاد عالمفضّلة ❤️");
    document.querySelectorAll('.fav-btn[data-id="' + CSS.escape(item.id) + '"]').forEach(function (b) { paintFav(b, i < 0); });
    if (detailItem === item) paintPdFav();
    drawFavs();
  }
  function paintFav(b, on) {
    b.textContent = on ? "❤️" : "🤍";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", (on ? "شيل من المفضّلة: " : "زيد عالمفضّلة: ") + b.getAttribute("data-name"));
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
    else if (l && l.created && Date.now() - l.created < 14 * 864e5) pic.appendChild(el("span", "offer-badge new-badge", "جديد"));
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

    var fav = el("button", "fav-btn");
    fav.type = "button";
    fav.setAttribute("data-id", item.id);
    fav.setAttribute("data-name", item.name);
    paintFav(fav, isFav(item));
    fav.addEventListener("click", function () { toggleFav(item); });
    li.appendChild(fav);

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

    try { history.replaceState(null, "", linkFor(item)); } catch (e) {}
    paintPdFav();
    drawSimilar(item);
    if (window.SGStats) SGStats.send("product", item.name, 0, true);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function paintPdFav() {
    var on = detailItem && isFav(detailItem);
    $("pd-fav").textContent = on ? "❤️ بالمفضّلة" : "🤍 زيد عالمفضّلة";
    $("pd-fav").setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("pd-fav").addEventListener("click", function () { if (detailItem) toggleFav(detailItem); });

  // 4 منتجات من نفس القسم: نفس الموديل أول، بعدين نفس الماركة، بعدين الباقي
  function drawSimilar(item) {
    var cid = catIdOf(item), box = $("pd-similar"), list = [];
    var cat = cid ? catById(cid) : null;
    if (cat) {
      var pool = itemsOf(cat).filter(function (x) { return x !== item && priceOf(x); });
      function score(x) { return (item.group && x.group === item.group ? 2 : 0) + (item.brand && x.brand === item.brand ? 1 : 0); }
      pool.sort(function (a, b) { return score(b) - score(a); });
      list = pool.slice(0, 4);
    }
    box.textContent = "";
    list.forEach(function (x) { box.appendChild(productCard(x, true)); });
    $("pd-similar-box").hidden = !list.length;
  }

  function drawFavs() {
    var ids = favs(), all = allItems(), list = [];
    ids.forEach(function (id) {
      for (var i = 0; i < all.length; i++) if (all[i].item.id === id) { if (list.indexOf(all[i].item) < 0) list.push(all[i].item); break; }
    });
    var g = $("favs-grid");
    g.textContent = "";
    list.forEach(function (x) { g.appendChild(productCard(x, true)); });
    $("fav-empty").hidden = !!list.length;
    $("fav-count").textContent = list.length;
    $("fav-count").hidden = !list.length;
  }
  var favDialog = $("fav-dialog");
  $("fav-open").addEventListener("click", function () { drawFavs(); favDialog.showModal(); });
  $("fav-close").addEventListener("click", function () { favDialog.close(); });
  favDialog.addEventListener("click", function (e) {
    if (e.target === favDialog) { favDialog.close(); return; }
    // فتح منتج من المفضّلة: منسكّر المفضّلة ومنفتح التفاصيل
    if (e.target.closest && e.target.closest(".product-open")) favDialog.close();
  });

  // رابط المنتج: ?p=<المعرّف>، بيفتح الصفحة عالمنتج دغري
  function linkFor(item) { return SG.productLink(item.id); }
  dialog.addEventListener("close", function () {
    if (/[?&]p=/.test(location.search)) {
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    }
  });
  $("pd-share").addEventListener("click", function () {
    if (!detailItem) return;
    var url = linkFor(detailItem), p = priceOf(detailItem);
    var text = detailItem.name + (p ? " بـ " + SG.formatPrice(p) : "") + " من Salah Group";
    if (navigator.share) {
      navigator.share({ title: detailItem.name, text: text, url: url }).catch(function () {});
      return;
    }
    function done() { SG.toast("انسخ رابط المنتج ✓"); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt("انسخ الرابط:", url); });
    else prompt("انسخ الرابط:", url);
  });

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
  var currentCat = null, currentSub = "", currentSubOf = null;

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
    if (search.value) { search.value = ""; $("search-count").textContent = ""; $("search-ask").hidden = true; searching(false); }
    if (currentCat !== id) modelSelect.value = "";
    currentCat = id;
    tabs.hidden = false;

    tabs.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-id") === id ? "true" : "false");
    });

    $("grid-title").hidden = true;
    var items = itemsOf(cat);
    var subBox = $("sub-tabs");
    subBox.textContent = "";
    subBox.hidden = !cat.subs;
    if (cat.subs) {
      if (currentSubOf !== id) { currentSub = ""; currentSubOf = id; }
      [{ id: "", title: "الكل" }].concat(cat.subs).forEach(function (sub) {
        var b = el("button", null, sub.title);
        b.type = "button";
        b.setAttribute("aria-pressed", sub.id === currentSub ? "true" : "false");
        b.addEventListener("click", function () { currentSub = sub.id; showCategory(id); });
        subBox.appendChild(b);
      });
      cat.subs.forEach(function (sub) { if (sub.id === currentSub) items = sub.items; });
    }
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
    "كبل": ["وصله", "cable"], "وصله": ["كبل", "cable"], "cable": ["كبل", "وصله"],
    "شحان": ["شاحن", "charger"], "شاحنه": ["شاحن", "charger"], "شواحن": ["شاحن", "charger"],
    "باور": ["power", "باور بانك"], "power": ["باور"], "بانك": ["bank", "باور"], "powerbank": ["باور", "power"],
    "لزقه": ["حمايه", "glass", "screen", "شاشه"], "حمايه": ["لزقه", "glass"], "glass": ["لزقه", "حمايه"], "سكرين": ["screen", "لزقه"],
    "سماعه": ["سماعات", "airpods", "earphone", "headphone"], "airpods": ["سماعات", "سماعه"], "ايربودز": ["airpods", "سماعات"], "هيدفون": ["headphone", "سماعات"],
    "ساعه": ["watch", "smart watch"], "watch": ["ساعه"],
    "شاومي": ["xiaomi", "redmi", "mi"], "xiaomi": ["شاومي", "redmi"], "ريدمي": ["redmi", "xiaomi"], "redmi": ["ريدمي", "شاومي"],
    "هواوي": ["huawei"], "huawei": ["هواوي"], "اوبو": ["oppo"], "oppo": ["اوبو"], "نوكيا": ["nokia"], "nokia": ["نوكيا"],
    "كرت": ["كروت", "تشريج", "recharge"], "كروت": ["كرت", "تشريج"], "تشريج": ["كرت", "كروت", "recharge"], "recharge": ["تشريج"],
    "انترنت": ["internet", "جيجا", "باقه"], "internet": ["انترنت"], "باقه": ["باقات", "انترنت"], "ايام": ["يوم", "days"], "days": ["ايام"],
    "كفرات": ["كفر", "cover", "case"], "كڤر": ["كفر", "cover"], "جراب": ["كفر", "cover", "case"]
  };

  // غلطة حرف وحدة (حرف زايد، ناقص، أو مغيّر) منعتبرها نفس الكلمة، للكلمات يلي 4 أحرف وفوق
  function nearWord(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1 || Math.min(la, lb) < 3) return false;
    var i = 0, j = 0, diff = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return diff + (la - i) + (lb - j) <= 1;
  }
  function matches(hay, tokens, compact, w) {
    if (hay.indexOf(w) >= 0 || compact.indexOf(w.replace(/ /g, "")) >= 0) return true;
    if (w.length < 4) return false;
    return tokens.some(function (t) { return nearWord(w, t) || (t.length > w.length && nearWord(w, t.slice(0, w.length))); });
  }

  function allItems() {
    var out = [];
    data.categories.forEach(function (c) {
      itemsOf(c).forEach(function (it) { out.push({ item: it, cat: c }); });
    });
    return out;
  }

  function runSearch() {
    var q = norm(search.value);
    searching(!!q);
    if (!q) {
      $("search-ask").hidden = true;
      if (currentCat) showCategory(currentCat);
      return;
    }
    // "ال" بأول الكلمة ما بتفرق (الشاحن = شاحن)
    var words = q.split(" ").map(function (w) {
      var base = w.length > 4 && w.indexOf("ال") === 0 ? w.slice(2) : w;
      return [w, base].concat(SYNONYMS[w] || [], SYNONYMS[base] || []);
    });
    var seen = [];
    var found = allItems().filter(function (x) {
      if (seen.indexOf(x.item) >= 0) return false;
      var hay = norm([x.item.name, x.item.note, x.item.group, x.item.brand, x.cat.title].join(" "));
      var tokens = hay.split(" "), compact = hay.replace(/ /g, "");
      var ok = words.every(function (alts) {
        return alts.some(function (w) { return matches(hay, tokens, compact, w); });
      });
      if (ok) seen.push(x.item);
      return ok;
    }).map(function (x) { return x.item; });

    tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", "false"); });
    filterBox.hidden = true;
    drawGrid(found, true);
    showStatus(found.length ? "" : (loading ? "عم نحمّل المنتجات..." :
      "ما لقينا شي. جرّب كلمة تانية، أو ابعتلنا على واتساب شو بدك."));
    $("search-count").textContent = found.length ? "لقينا " + found.length + " منتج" : "";
    // منسجّل البحث بعد ما يوقف الزبون عن الكتابة شوي
    clearTimeout(statTimer);
    var term = search.value.trim();
    if (!loading && term.length >= 2 && window.SGStats) {
      statTimer = setTimeout(function () { SGStats.send(found.length ? "search" : "miss", term, found.length, true); }, 1500);
    }
    // ما لقى شي؟ الزبون بيطلبو منّا عالواتساب
    var ask = $("search-ask");
    ask.hidden = !!found.length || loading;
    if (!found.length) ask.href = SG.waLink("مرحبا، دوّرت عالصفحة وما لقيت: " + search.value.trim() + ". عندكن ياه؟");
  }

  var searchTimer, statTimer;
  search.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      if (!search.value) $("search-count").textContent = "";
      runSearch();
    }, 150);
  });

  // ================= العروض =================
  var hasOffers = false;
  function searching(on) {
    $("services").hidden = on;
  }
  function drawOffers() {
    var list = [];
    allItems().forEach(function (x) {
      var l = liveOf(x.item);
      if (l && l.offer && list.indexOf(x.item) < 0) list.push(x.item);
    });
    offerItems = list;
    hasOffers = !!list.length;
  }
  var offerItems = [];

  // 🔥 العروض: بتطلع بمحل المنتجات
  function showOffers() {
    if (search.value) { search.value = ""; $("search-count").textContent = ""; $("search-ask").hidden = true; searching(false); }
    currentCat = null;
    tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", "false"); });
    filterBox.hidden = true;
    $("sub-tabs").hidden = true;
    drawGrid(offerItems, true);
    $("grid-title").textContent = "🔥 العروض" + (offerItems.length ? " (" + offerItems.length + ")" : "");
    $("grid-title").hidden = false;
    showStatus(offerItems.length ? "" : (loading ? "عم نحمّل العروض..." : "ما في عروض هلّق، تابعنا حتى تعرف أول ما ينزل عرض."));
  }
  document.querySelectorAll('[data-show="offers"]').forEach(function (a) {
    a.addEventListener("click", function () { showOffers(); });
  });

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
  // إذا الرابط لمنتج، منفتحو (المنتجات الثابتة دغري، ويلي من التطبيق بعد ما يحمّلوا)
  var wanted = new URLSearchParams(location.search).get("p");
  function openWanted(final) {
    if (!wanted) return;
    var hit = null;
    // الرابط القصير، أو القديم الطويل يلي انبعت قبل
    allItems().forEach(function (x) { if (!hit && (SG.shortId(x.item.id) === wanted || x.item.id === wanted)) hit = x.item; });
    if (hit) {
      wanted = null;
      var y = $("products").getBoundingClientRect().top + scrollY - 120;
      scrollTo(0, Math.max(0, y));
      showDetails(hit);
    } else if (final) {
      wanted = null;
      try { history.replaceState(null, "", location.pathname); } catch (e) {}
      SG.toast("هالمنتج ما عاد موجود، شوف المنتجات التانية");
    }
  }
  openWanted(false);

  if (SGApp.cached(sections)) {
    loading = false;
    drawOffers();
    drawFavs();
    if (currentCat) showCategory(currentCat);
    openWanted(false);
  }

  SGApp.load(sections).then(function () {
    loading = false;
    drawOffers();
    drawFavs();
    if (search.value) runSearch();
    else if (currentCat) showCategory(currentCat);
    else showOffers();
    openWanted(true);
  });

  // كروت الخدمات بتفتح القسم تبعها بالمنتجات
  document.querySelectorAll("[data-cat]").forEach(function (a) {
    a.addEventListener("click", function () { showCategory(a.getAttribute("data-cat")); });
  });

  // أزرار واتساب العامة
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = SG.waLink(a.getAttribute("data-wa"));
  });


})();

// لائحة الأسعار بالصفحة الرئيسية
// لتغيّر سعر: عدّل الرقم حد "price". إذا السعر null بيطلع للزبون زر "اسأل عالسعر".
// note: سطر صغير تحت اسم الغرض (اختياري).
window.SG_PRICES = {
  currency: "$",
  updated: "", // مثلاً "2026-12-01": بيطلع "آخر تحديث" فوق الأسعار
  categories: [
    {
      id: "recharge",
      title: "كروت وتشريج",
      items: [
        { name: "كرت ألفا", price: null },
        { name: "كرت تاتش", price: null },
        { name: "تحويل رصيد ألفا", price: null, note: "حسب المبلغ" },
        { name: "تحويل رصيد تاتش", price: null, note: "حسب المبلغ" }
      ]
    },
    {
      id: "internet",
      title: "يوشير وباقات إنترنت",
      items: [
        { name: "يوشير 5.5 جيجا", price: null },
        { name: "يوشير 11 جيجا", price: null },
        { name: "يوشير 22 جيجا", price: null },
        { name: "يوشير 33 جيجا", price: null },
        { name: "يوشير 44 جيجا", price: null },
        { name: "يوشير 55 جيجا", price: null },
        { name: "يوشير 66 جيجا", price: null }
      ]
    },
    {
      id: "phones",
      title: "تلفونات وأكسسوارات",
      items: [
        { name: "تلفونات", price: null, note: "اسأل عن الموديلات الموجودة" },
        { name: "شواحن وكبلات", price: null },
        { name: "كفرات وحماية شاشة", price: null },
        { name: "سماعات", price: null }
      ]
    }
  ]
};

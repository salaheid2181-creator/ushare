# Salah Group

موقع الزبائن تبع محل Salah Group. شغّال على GitHub Pages:
https://salaheid2181-creator.github.io/ushare/

## ترتيب الملفات

```
index.html            الصفحة الرئيسية يلي بيشوفها الزبون
ushare/index.html     صفحة الزبون لتفعيل يوشير أو إلغاء القديم (?n=...&gb=... أو ?cancel=1)
admin/index.html      بيحوّل للمكتب الجديد (مشروع salah-office)
assets/css/style.css  التصميم المشترك لكل الصفحات
assets/js/common.js   أدوات مشتركة، ومعلومات المحل (الرقم، العنوان، ساعات الدوام)
assets/js/products.js لائحة المنتجات. الأسعار بتنقرا لحالها من تطبيق متاجر غروب (متجر EID CELL)
assets/js/appdata.js  قراءة المنتجات والأسعار من التطبيق
assets/js/home.js     الصفحة الرئيسية: المنتجات، البحث، العروض، تفاصيل المنتج
assets/js/cart.js     سلّة الطلبات والطلب على واتساب
assets/js/ushare.js   صفحة اليوشير للزبون
assets/img/           اللوغو، أيقونات التطبيق، وصور المنتجات (products/)
manifest.webmanifest  بيخلّي الموقع يتحفظ عالشاشة الرئيسية متل تطبيق
sw.js                 بيخلّي الموقع يفتح حتى لو النت ضعيف
```

## من وين بتجي المعلومات

- **أسعار الكروت والإنترنت، والأكسسوارات والكفرات كلها:** من تطبيق متاجر غروب (Firebase `eid-cell`، متجر `eid_cell`). بتعدّلها بالتطبيق، وبتتغيّر عالموقع لحالها.
- **العروض:** أي منتج معلّم عليه عرض شغّال بالتطبيق (`offerActive`) بيطلع بقسم "عروض".
- **العنوان وساعات الدوام:** بـ `assets/js/common.js` (address، hours، mapsUrl). إذا فاضيين، قسم "زورنا" ما بيطلع.

## الروابط

| الصفحة | الرابط |
|---|---|
| الرئيسية | `/ushare/` |
| المكتب | مشروع لحالو: https://salaheid2181-creator.github.io/salah-office/ (`/ushare/admin/` بيحوّل عليه) |
| تفعيل يوشير | `/ushare/ushare/?n=70123456&gb=22` |
| إلغاء يوشير | `/ushare/ushare/?cancel=1` |

الروابط القديمة (`/ushare/?n=...` و `/ushare/?cancel=1`) بعدها شغّالة: الصفحة الرئيسية بتحوّلها لحالها لصفحة اليوشير.

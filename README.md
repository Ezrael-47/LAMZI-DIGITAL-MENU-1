# LAMZI — Digital Menu

منوی دیجیتال بستنی لمزی؛ پیاده‌سازی استاتیک با HTML، CSS و JavaScript خالص. برای مدیریت محصولات نیازی به تغییر کدهای رابط کاربری نیست؛ داده‌ها در فایل‌های JSON نگهداری می‌شوند.

## اجرا
به دلیل استفاده از `fetch()` برای خواندن JSON، پروژه را با `file://` باز نکنید. پوشه پروژه را با افزونه Live Server یا یک وب‌سرور ساده اجرا کنید:

```bash
python -m http.server 8000
```

سپس آدرس `http://localhost:8000` را باز کنید.

## ساختار پروژه

```text
LAMZI-DIGITAL-MENU/
├── index.html
├── manifest.json
├── README.md
├── css/
│   ├── reset.css
│   ├── variables.css
│   ├── typography.css
│   ├── global.css
│   ├── layout.css
│   ├── components.css
│   ├── animations.css
│   ├── responsive.css
│   ├── lamzi-editorial.css
│   └── sections/
│       ├── header.css
│       ├── hero.css
│       ├── about.css
│       ├── featured.css
│       ├── menu.css
│       ├── product-modal.css
│       └── footer.css
├── data/
│   ├── products.json
│   ├── categories.json
│   └── manifest.json
├── js/
│   ├── main.js
│   ├── app.js
│   ├── data-loader.js
│   ├── menu.js
│   ├── filters.js
│   ├── search.js
│   ├── modal.js
│   ├── navigation.js
│   ├── animations.js
│   └── utils.js
└── docs/
    ├── DESIGN-SYSTEM.md
    ├── PRODUCT-MANAGEMENT.md
    └── DEPLOYMENT.md
```

## مسئولیت پوشه‌ها
- `css/`: توکن‌های طراحی، چیدمان، اجزای عمومی و استایل مستقل هر بخش.
- `css/lamzi-editorial.css`: لایه نهایی جهت بصری و اصلاحات responsive؛ بعد از فایل‌های پایه بارگذاری می‌شود.
- `data/`: اطلاعات محصولات و دسته‌بندی‌ها؛ منبع داده منو.
- `js/`: رفتارهای تعاملی، فیلتر، جستجو، مودال و بارگذاری داده.
- `docs/`: راهنمای طراحی، مدیریت محتوا و انتشار.

## نکته‌های عملیاتی
- تعداد فعلی محصولات: ۱۰۰ قلم نمونه.
- قیمت‌های `null` به‌صورت «قیمت اعلام نشده» نمایش داده می‌شوند.
- برای انتشار واقعی، اطلاعات نمونه و قیمت‌ها باید توسط مجموعه تأیید شوند.
- پروژه برای اجرا به Node.js یا Python در محیط نهایی نیاز ندارد؛ فقط در زمان توسعه می‌توان از یک وب‌سرور محلی استفاده کرد.

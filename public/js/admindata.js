/* داده‌های نمایشی گالری به زبان فارسی. تاریخ‌ها میلادی و مقدار زمان برحسب ثانیه است. */
(() => {
  "use strict";

  const categories = {
    all: "همه ویدیوها",
    learning: "آموزش",
    exploration: "اکتشاف",
    extraction: "استخراج",
    processing: "فرآوری",
    machinery: "ماشین‌آلات معدنی",
    economics: "اقتصاد معدن",
    interview: "مصاحبه"
  };

  function entry({ id, title, description, category, alt, duration, date, views, likes,
    featured = false, sample = "motion" }) {
    return {
      id, title, description, category, alt, duration, date, views, likes, featured, sample,
      thumbnail: `/assets/images/${id}.webp`,
      source: `/assets/videos/${id}.mp4`
    };
  }

  const videos = [
    entry({
      id: "open-pit", category: "extraction", title: "یک روز در معدن روباز",
      description: "از پله‌های استخراج تا بارگیری و حمل؛ نگاهی تصویری به مسیر حرکت سنگ در یک معدن روباز.",
      alt: "بیل مکانیکی و کامیون معدنی در میان پله‌های یک معدن روباز",
      duration: 16, date: "2026-11-25", views: 12480, likes: 682, featured: true, sample: "excavator"
    }),
    entry({
      id: "underground-safety", category: "learning", title: "اصول ایمنی در معادن زیرزمینی",
      description: "پیش از ورود به تونل، تهویه، مسیرهای خروج و وضعیت ارتباطات بررسی می‌شوند.",
      alt: "کارشناس معدن با کلاه و چراغ ایمنی در ورودی تونل سنگی",
      duration: 11, date: "2026-12-12", views: 6845, likes: 521
    }),
    entry({
      id: "haul-trucks", category: "machinery", title: "کامیون‌های غول‌پیکر معدن چگونه کار می‌کنند؟",
      description: "شیب مسیر و ظرفیت بار هر کامیون بر تعداد رفت‌وبرگشت‌ها در یک شیفت اثر می‌گذارند.",
      alt: "کامیون باربری زردرنگ در جاده خاکی معدن",
      duration: 12, date: "2026-12-09", views: 17832, likes: 1194
    }),
    entry({
      id: "iron-ore", category: "processing", title: "فرآوری سنگ‌آهن از معدن تا کنسانتره",
      description: "سنگ استخراج‌شده خرد و آسیاب می‌شود تا جدایش کانی آهن‌دار از باطله آسان‌تر شود.",
      alt: "سازه‌های فولادی و نوار نقاله‌های یک کارخانه فرآوری سنگ",
      duration: 12, date: "2026-12-05", views: 14356, likes: 988
    }),
    entry({
      id: "drill-cores", category: "exploration", title: "مغزه‌های حفاری چه چیزی به ما می‌گویند؟",
      description: "مغزه‌های حفاری ترتیب لایه‌های سنگ، شکستگی‌ها و نشانه‌های کانی‌سازی را ثبت می‌کنند.",
      alt: "مغزه‌های استوانه‌ای سنگ در جعبه نمونه‌برداری زمین‌شناسی",
      duration: 10, date: "2026-12-01", views: 4238, likes: 302
    }),
    entry({
      id: "mine-planning", category: "interview", title: "گفت‌وگو درباره طراحی و برنامه‌ریزی معدن",
      description: "برنامه استخراج باید جابه‌جایی باطله، ظرفیت حمل و خوراک مورد نیاز کارخانه را هماهنگ کند.",
      alt: "دو مهندس با کلاه ایمنی در حال مرور نقشه‌های یک واحد صنعتی",
      duration: 11, date: "2026-11-27", views: 5624, likes: 389
    }),
    entry({
      id: "underground-methods", category: "extraction", title: "استخراج زیرزمینی چگونه انجام می‌شود؟",
      description: "هندسه کانسار و پایداری سنگ مشخص می‌کنند که کدام روش استخراج زیرزمینی مناسب‌تر است.",
      alt: "بارکن چرخ‌لاستیکی با چراغ روشن در تونل معدن",
      duration: 13, date: "2026-11-24", views: 9674, likes: 749
    }),
    entry({
      id: "drilling-rigs", category: "machinery", title: "آشنایی با دستگاه‌های حفاری معدنی",
      description: "نوع سنگ و هدف حفاری، از نمونه‌گیری تا ایجاد چال انفجار، در انتخاب دستگاه تعیین‌کننده‌اند.",
      alt: "دکل عمودی دستگاه حفاری در برابر دیواره سنگی",
      duration: 10, date: "2026-11-21", views: 6219, likes: 406
    }),
    entry({
      id: "mapping-drones", category: "exploration", title: "نقشه‌برداری و اکتشاف با پهپاد",
      description: "از عکس‌های هم‌پوشان پهپاد می‌توان مدل سه‌بعدی زمین ساخت و تغییر حجم توده‌ها را سنجید.",
      alt: "پهپاد نقشه‌برداری در حال پرواز بالای یال‌های سنگی",
      duration: 12, date: "2026-11-17", views: 11092, likes: 814
    }),
    entry({
      id: "crushing-lines", category: "processing", title: "سنگ‌شکنی و دانه‌بندی مواد معدنی",
      description: "سنگ‌شکن اندازه قطعات را کم می‌کند و سرند، خوراک خروجی را براساس اندازه جدا می‌کند.",
      alt: "نوار نقاله بلند بر فراز توده سنگ خردشده در کارخانه",
      duration: 11, date: "2026-11-12", views: 3972, likes: 245
    }),
    entry({
      id: "fleet-data", category: "machinery", title: "پایش هوشمند ماشین‌آلات معدنی",
      description: "ثبت دمای موتور و ساعات کارکرد به تیم نگهداری کمک می‌کند خرابی را زودتر تشخیص دهد.",
      alt: "نمایشگر پایش ماشین‌آلات در اتاق کنترل یک واحد صنعتی",
      duration: 10, date: "2026-11-08", views: 2877, likes: 189
    }),
    entry({
      id: "copper-market", category: "economics", title: "چه عواملی قیمت جهانی مس را تغییر می‌دهند؟",
      description: "تغییر تقاضای صنایع برق، نرخ ارز و موجودی انبارها در نوسان قیمت مس اثر دارند.",
      alt: "شمش‌های مسی کنار نمونه‌ای از کانسنگ مس",
      duration: 12, date: "2026-11-02", views: 13040, likes: 652
    }),
    entry({
      id: "quarry-landscape", category: "extraction", title: "اثر استخراج سنگ بر چشم‌انداز معدن",
      description: "این نمونه تصویری تغییر شکل زمین پس از برداشت سنگ از یک معدن سنگ در شمال غنا را نشان می‌دهد.",
      alt: "پله‌های معدن سنگ و قطعه‌سنگ‌های پراکنده در محوطه استخراج",
      duration: 14, date: "2026-10-27", views: 2134, likes: 128, sample: "quarry"
    }),
    entry({
      id: "process-engineering", category: "interview", title: "گفت‌وگو با مهندسان خط فرآوری",
      description: "برای ارزیابی یک خط فرآوری، میزان بازیابی و کیفیت محصول در کنار مصرف آب و انرژی بررسی می‌شوند.",
      alt: "کارشناسان خط فرآوری کنار مخازن صنعتی",
      duration: 11, date: "2026-10-23", views: 5086, likes: 341
    }),
    entry({
      id: "value-chain", category: "economics", title: "زنجیره ارزش مواد معدنی از استخراج تا بازار",
      description: "هزینه حمل و ظرفیت فرآوری بر تصمیم میان فروش سنگ خام و تولید محصول فرآوری‌شده اثر دارند.",
      alt: "ردیف واگن‌های باری حامل مواد معدنی در ایستگاه",
      duration: 13, date: "2026-10-18", views: 4822, likes: 295
    }),
    entry({
      id: "copper-geology", category: "learning", title: "آشنایی با نشانه‌های کانی‌سازی مس",
      description: "رنگ سبز برخی کانی‌ها می‌تواند سرنخ وجود مس باشد. تعیین عیار به آزمایش نمونه نیاز دارد.",
      alt: "نمای نزدیک کانی‌های سبز مس‌دار در بستر سنگ تیره",
      duration: 10, date: "2026-10-12", views: 7342, likes: 437
    }),
    entry({
      id: "future-mining", category: "economics", title: "چشم‌انداز توسعه معادن ایران",
      description: "کیفیت داده‌های اکتشافی، دسترسی به زیرساخت و ظرفیت فرآوری بر امکان توسعه پروژه‌ها اثر می‌گذارند.",
      alt: "کارشناس کافه معدن در نمایی سیاه‌وسفید از یک معدن پله‌ای",
      duration: 12, date: "2026-10-06", views: 8561, likes: 575
    })
  ];

  window.CafeMadanVideoAdminVid = { categories, videos };
})();

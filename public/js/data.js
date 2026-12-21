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

  window.CafeMadanVideoDataVid = {
    categories,
    apiUrl: "/videoget",
    fallbackImage: "/assets/icons/image-fallback.svg"
  };
})();
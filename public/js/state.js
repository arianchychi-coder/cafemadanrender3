(() => {
  "use strict";

  const app = window.CafeMadanVideoAdminVid;
  const statusLabels = { draft: "پیش‌نویس", published: "منتشرشده" };
  const number = new Intl.NumberFormat("fa-IR");
  const digits = new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2, useGrouping: false });
  const dateLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Tehran"
  });
  const isoDate = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Tehran"
  });

  function today() { return isoDate.format(new Date()); }

  function displayDate(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  let date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "number") {
    // پشتیبانی از timestamp ثانیه‌ای و میلی‌ثانیه‌ای
    date = new Date(
      value < 1000000000000 ? value * 1000 : value
    );
  } else {
    const dateString = String(value).trim();

    // تاریخ ساده مثل 2026-12-21
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      date = new Date(`${dateString}T12:00:00Z`);
    } else {
      // تاریخ ISO مثل 2026-12-21T10:30:00.000Z
      date = new Date(dateString);
    }
  }

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return dateLabel.format(date);
}

  function displayDuration(seconds) {
    return `${number.format(Math.floor(seconds / 60))}:${digits.format(seconds % 60)}`;
  }

  function normalize(value) {
    return value.normalize("NFKC").toLocaleLowerCase("fa")
      .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[آأإٱ]/g, "ا")
      .replace(/[ةۀ]/g, "ه").replace(/[\p{M}\u0640]/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function isCategory(value) {
    return value !== "all" && Object.hasOwn(app.categories, value);
  }

  function newest(a, b) {
    return (b.date || b.created).localeCompare(a.date || a.created) || a.id.localeCompare(b.id);
  }

  const sorters = {
    newest,
    oldest: (a, b) => (a.date || a.created).localeCompare(b.date || b.created) || newest(a, b),
    "most-viewed": (a, b) => b.views - a.views || newest(a, b),
    "least-viewed": (a, b) => a.views - b.views || newest(a, b),
    "most-liked": (a, b) => b.likes - a.likes || newest(a, b)
  };

  function search(records, filters) {
    const query = normalize(filters.query);
    const words = query ? query.split(" ") : [];
    return records.filter((video) => {
      if (filters.category !== "all" && video.category !== filters.category) return false;
      if (filters.status !== "all" && video.status !== filters.status) return false;
      if (!words.length) return true;
      const text = normalize(
  `${video.title} ${video.information || ""} ${video.description} ${app.categories[video.category] || ""}`
);
      const compact = text.replaceAll(" ", "");
      return words.every((word) => text.includes(word) || compact.includes(word));
    }).sort(sorters[filters.sort]);
  }

  function validDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value));
  }

  function safePath(value, kind) {
  if (typeof value !== "string") return "";

  const allowed = kind === "source"
    ? /^\/video\/[\w.-]+\.(?:mp4|webm)$/i
    : /^\/video\/[\w.-]+\.(?:webp|png|jpe?g)$/i;

  return allowed.test(value) ? value : "";
}

  function readFileInfo(value) {
    if (typeof value?.name !== "string") return null;
    return {
      name: value.name.slice(0, 255), size: Number(value.size) || 0,
      format: String(value.format || "").slice(0, 8),
      width: Number(value.width) || 0, height: Number(value.height) || 0,
      duration: Number(value.duration) || 0
    };
  }

  function restoreRecord(value) {
  if (!value || typeof value.id !== "string" ||
      !Object.hasOwn(statusLabels, value.status)) return null;

  return {
    id: value.id,
    title: String(value.title || "").slice(0, 120),
    information: String(value.information || "").slice(0, 1200),
    description: String(value.description || "").slice(0, 1200),
    alt: String(value.alt || "").slice(0, 180),

    category: isCategory(value.category) ? value.category : "",

    date: validDate(value.date) ? value.date : "",
    created: validDate(value.created) ? value.created : today(),

    duration: Math.max(0, Math.floor(Number(value.duration) || 0)),
    views: Math.max(0, Math.floor(Number(value.views) || 0)),
    likes: Math.max(0, Math.floor(Number(value.likes) || 0)),

    featured: value.featured === true,
    sample: typeof value.sample === "string" ? value.sample : "local",

    source: safePath(value.source, "source"),
    thumbnail: safePath(value.thumbnail, "thumbnail"),

    status: value.status,

    localFiles: {
      source: readFileInfo(value.localFiles?.source),
      thumbnail: readFileInfo(value.localFiles?.thumbnail)
    }
  };
}

  function initialRecords() {
  if (!Array.isArray(app.videos)) return [];

  return app.videos.map((video) => ({
    ...video,
    information: video.information || "",
    created: video.created || video.date || today(),
    status: video.status || "published",
    source: video.source || "",
    thumbnail: video.thumbnail || "",
    localFiles: {}
  }));
}

  function assignFeatured(records, preferredId, excludedId) {
    const published = records.filter(({ status }) => status === "published");
    const choice = published.find(({ id }) => id === preferredId)
      || published.find(({ id, featured }) => featured && id !== excludedId)
      || published.filter(({ id }) => id !== excludedId).sort(newest)[0]
      || published[0];
    records.forEach((video) => { video.featured = video === choice; });
  }

  function revoke(url) {
    if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
  }

  function createStore() {
    const records = initialRecords();
    assignFeatured(records);

    function persist() {
  return true;
}

    function save(video, { featured = video.featured, exclude = false } = {}) {
      const index = records.findIndex(({ id }) => id === video.id);
      const previous = records[index];
      if (video.status === "published" && !video.date) video.date = today();
      video.featured = video.status === "published" && featured;
      if (previous) records[index] = video;
      else records.push(video);
      assignFeatured(records, video.featured ? video.id : null, exclude ? video.id : null);
      if (previous) {
        if (previous.source !== video.source) revoke(previous.source);
        if (previous.thumbnail !== video.thumbnail) revoke(previous.thumbnail);
      }
      return persist();
    }

    function remove(id) {
      const index = records.findIndex((video) => video.id === id);
      if (index < 0) return false;
      const [video] = records.splice(index, 1);
      revoke(video.source);
      revoke(video.thumbnail);
      assignFeatured(records);
      return persist();
    }

    return { records, get: (id) => records.find((video) => video.id === id), save, remove };
  }

  function blankRecord() {
  const id = typeof crypto.randomUUID === "function"
    ? `vid-${crypto.randomUUID()}`
    : `vid-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return {
    id,
    title: "",
    information: "",
    description: "",
    category: "",
    alt: "",
    duration: 0,
    date: "",
    views: 0,
    likes: 0,
    featured: false,
    sample: "local",
    thumbnail: "",
    source: "",
    status: "published",
    created: today(),
    localFiles: {}
  };
}

  function validate(video, status) {
  const errors = {};

  if (video.title.length > 120)
    errors.title = "عنوان حداکثر ۱۲۰ نویسه باشد.";

  if (video.information.length > 1200)
    errors.information = "اطلاعات تکمیلی حداکثر ۱۲۰۰ نویسه باشد.";

  if (video.description.length > 1200)
    errors.description = "توضیحات حداکثر ۱۲۰۰ نویسه باشد.";

  if (video.alt.length > 180)
    errors.alt = "متن جایگزین حداکثر ۱۸۰ نویسه باشد.";

  if (status === "draft") return errors;

  if (video.title.trim().length < 3)
    errors.title = "عنوان ویدیو باید حداقل ۳ نویسه باشد.";

  if (video.information.trim().length < 3)
    errors.information = "اطلاعات تکمیلی باید حداقل ۳ نویسه باشد.";

  if (video.description.trim().length < 3)
    errors.description = "توضیحات ویدیو باید حداقل ۳ نویسه باشد.";

  if (!isCategory(video.category))
    errors.category = "دسته‌بندی ویدیو را انتخاب کنید.";

  if (!video.source)
    errors.source = "فایل ویدیو را انتخاب کنید.";

  if (!video.alt.trim())
    errors.alt = "متن جایگزین تصویر را وارد کنید.";

  return errors;
}

  Object.assign(app, { statusLabels, number, today, displayDate, displayDuration, search, createStore, blankRecord, validate, revoke });
})();

(() => {
  "use strict";

  const gallery = document.getElementById("cmg-gallery-vid");
  if (!gallery) return;

  const config = window.CafeMadanVideoDataVid || {};
  const categories = config.categories || {
    all: "همه ویدیوها",
    learning: "آموزش",
    exploration: "اکتشاف",
    extraction: "استخراج",
    processing: "فرآوری",
    machinery: "ماشین‌آلات معدنی",
    economics: "اقتصاد معدن",
    interview: "مصاحبه"
  };

  const API_URL = config.apiUrl || "/videoget";
  const FALLBACK_IMAGE =
    config.fallbackImage || "/assets/icons/image-fallback.svg";

  const find = (selector, parent = gallery) =>
    parent.querySelector(selector);

  const grid = find(".cmg-grid-vid");
  const toolbar = find(".cmg-toolbar-vid");
  const categoryList = find(".cmg-categories-vid");
  const search = find("#cmg-query-vid");
  const sort = find("#cmg-sort-vid");
  const empty = find(".cmg-empty-vid");
  const count = find(".cmg-count-vid");
  const more = find(".cmg-more-vid");
  const clear = find("[data-action-vid='clear']");
  const cardTemplate = find("#cmg-card-template-vid");

  const featureButton = find(".cmg-primary-vid");
  const featureImage = find(".cmg-feature-image-vid");

  const dialog = find(".cmg-dialog-vid");
  const closeButton = find(".cmg-dialog-close-vid");
  const player = find("video", dialog);
  const playerStatus = find(".cmg-video-status-vid", dialog);
  const playerError = find(".cmg-video-error-vid", dialog);

  const initError = find(".cmg-init-error-vid");

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  const wideGrid = window.matchMedia("(min-width: 1536px)");

  const defaultPageSize = () => (wideGrid.matches ? 8 : 6);

  const number = new Intl.NumberFormat("fa-IR");

  const timerDigits = new Intl.NumberFormat("fa-IR", {
    minimumIntegerDigits: 2,
    useGrouping: false
  });

  const persianDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Tehran"
  });

  const state = {
    category: "all",
    sort: sort?.value || "newest-vid",
    visible: defaultPageSize()
  };

  let videos = [];
  let featuredVideo = null;
  let selectedVideo = null;
  let returnFocus = null;
  let mediaRequest = 0;
  let pressedBackdrop = false;

  const byId = new Map();
  const byCard = new Map();
  const searchable = new Map();
  const cardAnimations = new WeakMap();

  const arranged = new Map();

  // --------------------------------------------------
  // ابزارهای عمومی
  // --------------------------------------------------

  function normalize(value) {
    return String(value ?? "")
      .normalize("NFKC")
      .toLocaleLowerCase("fa")
      .replace(/[يى]/g, "ی")
      .replace(/ك/g, "ک")
      .replace(/[آأإٱ]/g, "ا")
      .replace(/[ةۀ]/g, "ه")
      .replace(/[\p{M}\u0640]/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  }

  function toNumber(value, fallback = 0) {
    const result = Number(value);

    return Number.isFinite(result) && result >= 0
      ? result
      : fallback;
  }

  function toText(value, fallback = "") {
    if (value === null || value === undefined) return fallback;

    return String(value).trim() || fallback;
  }

  function getFirstValue(object, keys, fallback = null) {
    for (const key of keys) {
      const value = object?.[key];

      if (value !== undefined && value !== null && value !== "") {
        return value;
      }
    }

    return fallback;
  }

  function getMediaUrl(value) {
    if (!value) return "";

    const path = String(value).trim();

    if (!path) return "";

    // آدرس کامل را تغییر نمی‌دهیم.
    if (/^https?:\/\//i.test(path)) {
      return path;
    }

    // مسیرهای مطلق سرور همان‌طور حفظ می‌شوند.
    if (path.startsWith("/")) {
      return path;
    }

    // اگر فقط نام فایل از API دریافت شده باشد.
    return `/video/${encodeURIComponent(path)}`;
  }

  function normalizeCategory(value) {
    const raw = toText(value, "other");
    const key = normalize(raw);

    const aliases = {
      learning: [
        "learning",
        "education",
        "آموزش",
        "اموزش"
      ],

      exploration: [
        "exploration",
        "اکتشاف",
        "اکتشافی"
      ],

      extraction: [
        "extraction",
        "استخراج",
        "استخراجی"
      ],

      processing: [
        "processing",
        "فرآوری",
        "فراوری"
      ],

      machinery: [
        "machinery",
        "machines",
        "equipment",
        "ماشین آلات",
        "ماشین آلات معدنی"
      ],

      economics: [
        "economics",
        "economic",
        "اقتصاد معدن",
        "اقتصاد"
      ],

      interview: [
        "interview",
        "مصاحبه",
        "گفتگو",
        "گفت و گو"
      ]
    };

    for (const [category, values] of Object.entries(aliases)) {
      if (values.some((item) => normalize(item) === key)) {
        return category;
      }
    }

    return raw;
  }

  function isPublished(video) {
    const status = normalize(video.status);

    return [
      "published",
      "publish",
      "public",
      "منتشر شده",
      "منتشرشده",
      "انتشار یافته"
    ].includes(status);
  }

  function normalizeDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toISOString().slice(0, 10);
  }

  function byDate(a, b) {
    return b.date.localeCompare(a.date) ||
      a.id.localeCompare(b.id);
  }

  function setDuration(element, seconds) {
    if (!element) return;

    seconds = Math.floor(toNumber(seconds));

    element.dateTime = `PT${seconds}S`;

    element.textContent =
      `${number.format(Math.floor(seconds / 60))}:` +
      `${timerDigits.format(seconds % 60)}`;
  }

  function setDate(element, date) {
    if (!element || !date) return;

    const parsedDate = new Date(`${date}T12:00:00Z`);

    if (Number.isNaN(parsedDate.getTime())) {
      element.textContent = "";
      return;
    }

    element.dateTime = date;
    element.textContent = persianDate.format(parsedDate);
  }

  function useImageFallback(img) {
    if (!img || img.dataset.fallbackApplied === "true") return;

    img.dataset.fallbackApplied = "true";
    img.removeAttribute("srcset");
    img.src = FALLBACK_IMAGE;
  }

  // --------------------------------------------------
  // تبدیل پاسخ API به ساختار موردنیاز گالری
  // --------------------------------------------------

  function extractVideos(response) {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.videos)) {
      return response.videos;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.result)) {
      return response.result;
    }

    if (Array.isArray(response?.data?.videos)) {
      return response.data.videos;
    }

    if (Array.isArray(response?.result?.videos)) {
      return response.result.videos;
    }

    return [];
  }

  function normalizeVideo(item) {
    const id = toText(
      getFirstValue(item, ["_id", "id", "ticket"]),
      ""
    );

    const title = toText(item.title, "بدون عنوان");

    const category = normalizeCategory(
      getFirstValue(item, ["ticket", "category"], "other")
    );

    const videoPath = getMediaUrl(
      getFirstValue(item, ["video", "source", "videoUrl"], "")
    );

    const coverPath = getMediaUrl(
      getFirstValue(item, ["cover", "thumbnail", "poster"], "")
    );

    const created = getFirstValue(
      item,
      ["created", "creatAT", "createdAt", "date"],
      ""
    );

    const information = toText(item.information, "");

    const description = toText(
      getFirstValue(item, ["description", "information"], ""),
      information
    );

    return {
      id,
      title,
      category,
      description,
      information,
      alt: toText(item.alt, title),
      duration: toNumber(item.duration),
      date: normalizeDate(created),
      views: toNumber(
        getFirstValue(item, ["view", "views"], 0)
      ),
      likes: toNumber(
        getFirstValue(item, ["likes", "like"], 0)
      ),
      featured: item.featured === true,
      status: toText(item.status, ""),
      thumbnail: coverPath,
      source: videoPath,
      sample: "motion"
    };
  }

  async function fetchVideos() {
    const response = await fetch(API_URL, {
      method: "GET",
      headers: {
        Accept: "application/json"
      },
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`خطا در دریافت ویدیوها: ${response.status}`);
    }

    const result = await response.json();

    return extractVideos(result)
      .map(normalizeVideo)
      .filter((video) =>
        video.id &&
        video.source &&
        video.title &&
        isPublished(video)
      )
      .sort(byDate);
  }

  // --------------------------------------------------
  // مرتب‌سازی و جست‌وجو
  // --------------------------------------------------

  function prepareVideos() {
    byId.clear();
    byCard.clear();
    searchable.clear();
    arranged.clear();

    videos.forEach((video) => {
      byId.set(video.id, video);

      const categoryName =
        categories[video.category] || video.category;

      const text = normalize([
        video.title,
        video.description,
        video.information,
        categoryName
      ].join(" "));

      searchable.set(
        video.id,
        `${text} ${text.replaceAll(" ", "")}`
      );
    });

    arranged.set(
      "newest-vid",
      [...videos].sort(byDate)
    );

    arranged.set(
      "most-viewed-vid",
      [...videos].sort(
        (a, b) => b.views - a.views || byDate(a, b)
      )
    );

    arranged.set(
      "least-viewed-vid",
      [...videos].sort(
        (a, b) => a.views - b.views || byDate(a, b)
      )
    );

    arranged.set(
      "most-liked-vid",
      [...videos].sort(
        (a, b) => b.likes - a.likes || byDate(a, b)
      )
    );
  }

  // --------------------------------------------------
  // ساخت کارت ویدیو
  // --------------------------------------------------

  function createCard(video) {
    const card = cardTemplate.content.firstElementChild.cloneNode(true);

    const image = find(".cmg-card-image-vid", card);
    const button = find(".cmg-card-open-vid", card);

    image.alt = video.alt;
    image.loading = "lazy";
    image.decoding = "async";

    image.addEventListener(
      "error",
      () => useImageFallback(image),
      { once: true }
    );

    image.src = video.thumbnail || FALLBACK_IMAGE;

    button.dataset.videoVid = video.id;
    button.textContent = video.title;

    button.setAttribute(
      "aria-label",
      `پخش ویدیوی ${video.title}`
    );

    const categoryElement = find(
      ".cmg-card-category-vid",
      card
    );

    categoryElement.textContent =
      categories[video.category] || video.category;

    const durationElement = find(
      ".cmg-card-duration-vid time",
      card
    );

    setDuration(durationElement, video.duration);

    find("[data-views-vid]", card).textContent =
      number.format(video.views);

    find("[data-likes-vid]", card).textContent =
      number.format(video.likes);

    const dateElement = find(
      ".cmg-card-date-vid time",
      card
    );

    if (video.date) {
      setDate(dateElement, video.date);
    } else {
      dateElement.textContent = "";
    }

    byCard.set(video.id, card);

    return card;
  }

  // --------------------------------------------------
  // نمایش کارت‌ها
  // --------------------------------------------------

  function render({
    append = false,
    initial = false,
    moveFocus = false
  } = {}) {
    const query = normalize(search.value);
    const words = query ? query.split(" ") : [];

    const source = arranged.get(state.sort) || videos;

    const matches = source.filter((video) => {
      const categoryMatches =
        state.category === "all" ||
        video.category === state.category;

      const searchMatches = words.every((word) =>
        (searchable.get(video.id) || "").includes(word)
      );

      return categoryMatches && searchMatches;
    });

    const visible = matches.slice(0, state.visible);

    const start = append ? grid.childElementCount : 0;

    const nextCards = visible
      .slice(start)
      .map((video) =>
        byCard.get(video.id) || createCard(video)
      );

    const sameOrder =
      !append &&
      grid.childElementCount === nextCards.length &&
      nextCards.every(
        (card, index) => card === grid.children[index]
      );

    if (append ? nextCards.length > 0 : !sameOrder) {
      const fragment = document.createDocumentFragment();

      nextCards.forEach((card) => fragment.append(card));

      if (append) {
        grid.append(fragment);
      } else {
        grid.replaceChildren(fragment);
      }

      if (!reducedMotion.matches) {
        nextCards.forEach((card, index) => {
          cardAnimations.get(card)?.cancel();

          const animation = card.animate(
            [
              {
                opacity: initial || append ? 0 : 0.58,
                transform: "translateY(6px)"
              },
              {
                opacity: 1,
                transform: "translateY(0)"
              }
            ],
            {
              duration: 260,
              delay: Math.min(index, 5) * 22,
              easing: "ease-out",
              fill: "backwards"
            }
          );

          cardAnimations.set(card, animation);
        });
      }
    }

    empty.hidden = matches.length !== 0;
    more.hidden = matches.length <= visible.length;

    if (clear) {
      clear.hidden = search.value === "";
    }

    const result =
      visible.length === matches.length
        ? `${number.format(matches.length)} ویدیو`
        : `${number.format(visible.length)} از ${number.format(matches.length)} ویدیو`;

    if (count && count.textContent !== result) {
      count.textContent = result;
    }

    if (moveFocus && nextCards.length) {
      find(".cmg-card-open-vid", nextCards[0]).focus();
    }
  }

  function selectCategory(category) {
    state.category = category;

    for (const button of categoryList.children) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.categoryVid === category)
      );
    }
  }

  function restartResults() {
    state.visible = defaultPageSize();
    render();
  }

  // --------------------------------------------------
  // دسته‌بندی‌ها
  // --------------------------------------------------

  function createCategories() {
    categoryList.replaceChildren();

    for (const [category, label] of Object.entries(categories)) {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "cmg-category-vid";
      button.dataset.categoryVid = category;
      button.textContent = label;

      categoryList.append(button);
    }

    selectCategory("all");
  }

  // --------------------------------------------------
  // ویدیوی منتخب
  // --------------------------------------------------

  function renderFeatured() {
    if (!videos.length) {
      featureButton.hidden = true;
      return;
    }

    featuredVideo =
      videos.find((video) => video.featured) ||
      videos[0];

    if (featureImage) {
      featureImage.addEventListener(
        "error",
        () => useImageFallback(featureImage),
        { once: true }
      );

      featureImage.src =
        featuredVideo.thumbnail || FALLBACK_IMAGE;

      featureImage.alt = featuredVideo.alt;
    }

    find("#cmg-feature-title-vid").textContent =
      featuredVideo.title;

    find(".cmg-feature-description-vid").textContent =
      featuredVideo.description;

    find(".cmg-feature-category-vid").textContent =
      categories[featuredVideo.category] ||
      featuredVideo.category;

    find("[data-feature-views-vid]").textContent =
      `${number.format(featuredVideo.views)} بازدید`;

    setDuration(
      find("[data-feature-duration-vid]"),
      featuredVideo.duration
    );

    const featureDate = find(
      ".cmg-feature-meta-vid time"
    );

    if (featuredVideo.date) {
      setDate(featureDate, featuredVideo.date);
    }

    featureButton.dataset.videoVid = featuredVideo.id;
    featureButton.hidden = false;
  }


  async function registerVideoView(video) {
  if (!video || !video.id) return;

  try {
    const response = await fetch(
      `/videoview/${encodeURIComponent(video.id)}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json"
        }
      }
    );

    if (!response.ok) {
      throw new Error("ثبت بازدید ناموفق بود.");
    }

    const result = await response.json();

    if (result.success && Number.isFinite(Number(result.view))) {
      video.views = Number(result.view);
    } else {
      video.views += 1;
    }

    // به‌روزرسانی تعداد بازدید روی کارت
    const card = byCard.get(video.id);

    if (card) {
      const viewsElement = find("[data-views-vid]", card);

      if (viewsElement) {
        viewsElement.textContent = number.format(video.views);
      }
    }

    // به‌روزرسانی تعداد بازدید ویدیوی منتخب
    if (featuredVideo?.id === video.id) {
      const featureViews = find("[data-feature-views-vid]");

      if (featureViews) {
        featureViews.textContent =
          `${number.format(video.views)} بازدید`;
      }
    }

  } catch (error) {
    console.error("Video view registration error:", error);
  }
}

  // --------------------------------------------------
  // پخش‌کننده ویدیو
  // --------------------------------------------------

  function showLoading() {
    playerStatus.textContent = "در حال آماده‌سازی ویدیو…";
    playerStatus.hidden = false;
  }

  function loadVideo() {
    if (!selectedVideo?.source) return;

    const request = ++mediaRequest;

    playerError.hidden = true;
    showLoading();

    player.src = selectedVideo.source;
    player.load();

    const playPromise = player.play();

    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        if (request !== mediaRequest || !dialog.open) return;

        // ممکن است مرورگر پخش خودکار را مسدود کرده باشد.
        // کنترل‌های خود ویدیو همچنان در دسترس خواهند بود.
        if (player.error) {
          playerStatus.hidden = true;
        }
      });
    }
  }

  function updateMetadata() {
    find(".cmg-dialog-category-vid", dialog).textContent =
      categories[selectedVideo.category] ||
      selectedVideo.category;

    find("#cmg-dialog-title-vid", dialog).textContent =
      selectedVideo.title;

    find("#cmg-dialog-description-vid", dialog).textContent =
      selectedVideo.description;

    find(".cmg-clip-note-vid", dialog).textContent =
      selectedVideo.information || "";

    player.poster = selectedVideo.thumbnail || FALLBACK_IMAGE;

    player.setAttribute(
      "aria-label",
      `پخش ویدیوی ${selectedVideo.title}`
    );

    // اگر مدت ویدیو در دیتابیس ثبت نشده باشد،
    // پس از دریافت metadata مقدار آن را به‌روزرسانی می‌کنیم.
    if (!selectedVideo.duration) {
      player.addEventListener(
        "loadedmetadata",
        () => {
          if (
            selectedVideo &&
            Number.isFinite(player.duration) &&
            player.duration > 0
          ) {
            selectedVideo.duration = Math.floor(player.duration);

            const card = byCard.get(selectedVideo.id);

            if (card) {
              setDuration(
                find(".cmg-card-duration-vid time", card),
                selectedVideo.duration
              );
            }

            if (featuredVideo?.id === selectedVideo.id) {
              setDuration(
                find("[data-feature-duration-vid]"),
                selectedVideo.duration
              );
            }
          }
        },
        { once: true }
      );
    }
  }

  function openVideo(video, trigger) {
  if (dialog.open || !video) return;

  selectedVideo = video;
  returnFocus = trigger;

  updateMetadata();

  dialog.showModal();
  loadVideo();

  // ثبت بازدید فقط هنگام باز شدن پنجره ویدیو
  registerVideoView(video);
}

  function releaseVideo() {
    mediaRequest += 1;

    player.pause();
    player.removeAttribute("src");
    player.removeAttribute("poster");
    player.load();
  }

  function closeVideo() {
    if (
      !dialog.open ||
      dialog.classList.contains("cmg-closing-vid")
    ) {
      return;
    }

    player.pause();

    if (reducedMotion.matches) {
      dialog.close();
      return;
    }

    dialog.classList.add("cmg-closing-vid");

    const transitions = dialog.getAnimations();

    Promise.allSettled(
      transitions.map((animation) => animation.finished)
    ).then(() => {
      if (dialog.open) {
        dialog.close();
      }
    });
  }

  // --------------------------------------------------
  // رویدادهای جست‌وجو و مرتب‌سازی
  // --------------------------------------------------

  search.addEventListener("input", (event) => {
    if (!event.isComposing) {
      restartResults();
    }
  });

  search.addEventListener("compositionend", restartResults);

  sort.addEventListener("change", () => {
    state.sort = sort.value;
    restartResults();
  });

  wideGrid.addEventListener("change", () => {
    if (state.visible <= 8) {
      const shouldAppend =
        defaultPageSize() > state.visible;

      state.visible = defaultPageSize();

      render({ append: shouldAppend });
    }
  });

  // --------------------------------------------------
  // رویدادهای کلیک گالری
  // --------------------------------------------------

  gallery.addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (!button) return;

    if (button.dataset.videoVid) {
      openVideo(
        byId.get(button.dataset.videoVid),
        button
      );
    }

    if (
      button.dataset.categoryVid &&
      button.dataset.categoryVid !== state.category
    ) {
      selectCategory(button.dataset.categoryVid);
      restartResults();
    }

    switch (button.dataset.actionVid) {
      case "clear":
        search.value = "";
        restartResults();
        search.focus();
        break;

      case "reset":
        search.value = "";
        sort.value = "newest-vid";
        state.sort = sort.value;

        selectCategory("all");
        restartResults();
        search.focus();
        break;

      case "more":
        state.visible += defaultPageSize();

        render({
          append: true,
          moveFocus: event.detail === 0
        });

        if (
          more.hidden &&
          document.activeElement === button &&
          grid.lastElementChild
        ) {
          find(
            ".cmg-card-open-vid",
            grid.lastElementChild
          ).focus({ preventScroll: true });
        }
        break;

      case "close":
        closeVideo();
        break;

      case "retry":
        loadVideo();
        closeButton?.focus();
        break;
    }
  });

  // --------------------------------------------------
  // رویدادهای پنجره پخش
  // --------------------------------------------------

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeVideo();
  });

  dialog.addEventListener("pointerdown", (event) => {
    pressedBackdrop = event.target === dialog;
  });

  dialog.addEventListener("click", (event) => {
    if (pressedBackdrop && event.target === dialog) {
      closeVideo();
    }

    pressedBackdrop = false;
  });

  dialog.addEventListener("close", () => {
    releaseVideo();

    dialog.classList.remove("cmg-closing-vid");

    selectedVideo = null;

    if (returnFocus?.isConnected) {
      returnFocus.focus({ preventScroll: true });
    } else {
      find("#cmg-library-title-vid")?.focus({
        preventScroll: true
      });
    }

    returnFocus = null;
  });

  player.addEventListener("waiting", () => {
    if (
      dialog.open &&
      !dialog.classList.contains("cmg-closing-vid") &&
      !player.error &&
      !player.paused
    ) {
      showLoading();
    }
  });

  for (const type of ["loadeddata", "playing", "pause", "ended"]) {
    player.addEventListener(type, () => {
      playerStatus.hidden = true;
    });
  }

  player.addEventListener("error", () => {
    if (!dialog.open || !player.hasAttribute("src")) {
      return;
    }

    playerStatus.hidden = true;
    playerError.hidden = false;
  });

  // --------------------------------------------------
  // راه‌اندازی گالری
  // --------------------------------------------------

  async function initializeGallery() {
    try {
      if (initError) initError.hidden = true;

      const loadedVideos = await fetchVideos();

      videos = loadedVideos;

      if (!videos.length) {
        if (initError) {
          initError.hidden = false;
          initError.textContent =
            "در حال حاضر ویدیوی منتشرشده‌ای برای نمایش وجود ندارد.";
        }

        toolbar.hidden = true;
        featureButton.hidden = true;
        grid.replaceChildren();
        empty.hidden = false;

        if (count) {
          count.textContent = "۰ ویدیو";
        }

        return;
      }

      prepareVideos();
      createCategories();
      renderFeatured();

      toolbar.hidden = false;

      render({ initial: true });

    } catch (error) {
      console.error("Video gallery error:", error);

      toolbar.hidden = true;
      featureButton.hidden = true;

      if (initError) {
        initError.hidden = false;
        initError.textContent =
          "دریافت ویدیوها با خطا مواجه شد. لطفاً صفحه را دوباره بارگذاری کنید.";
      }
    }
  }

  initializeGallery();
})();
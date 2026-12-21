
(() => {
  "use strict";

  const app = window.CafeMadanVideoAdminVid;

  if (!app) {
    console.error("CafeMadanVideoAdminVid is not initialized.");
    return;
  }

  const fallbackImage = "/assets/icons/image-fallback.svg";

  const defaultFilters = {
    query: "",
    category: "all",
    status: "all",
    sort: "newest",
    size: 10
  };

  const kinds = ["source", "thumbnail"];
  const mounted = new WeakMap();

  const sampleNotes = {
    motion: "نمونهٔ تصویری کوتاه با حرکت روی تصویر و متن فارسی",
    excavator: "گزیده‌ای از فعالیت بیل مکانیکی در یک معدن روباز در آلمان · ویکی‌انبار",
    quarry: "گزیده‌ای از نمای یک معدن سنگ در شمال غنا · ویکی‌انبار",
    local: "رسانهٔ انتخاب‌شده از این دستگاه"
  };

  const actionLabels = {
    preview: "مشاهده",
    edit: "ویرایش",
    delete: "حذف",
    feature: "انتخاب به‌عنوان ویژه"
  };

  // --------------------------------------------------
  // DOM HELPERS
  // --------------------------------------------------

  function element(tag, className, content) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;

    return node;
  }

  function icon(name, size = 18) {
    const image = element("img");

    image.src = `/assets/icons/${name}.svg`;
    image.alt = "";
    image.width = size;
    image.height = size;

    return image;
  }

  function option(value, title) {
    const node = element("option", "", title);
    node.value = value;
    return node;
  }

  function mediaImage(node, source, alt) {
    const url = source || fallbackImage;

    node.alt = alt || "";

    if (node.getAttribute("src") !== url) {
      node.src = url;
    }
  }

  function addImageFallback(node) {
    node.addEventListener("error", () => {
      if (node.getAttribute("src") !== fallbackImage) {
        node.src = fallbackImage;
      }
    });
  }

  // --------------------------------------------------
  // DATE HELPERS
  // --------------------------------------------------

  function normalizeDate(value) {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "";
    }

    let date;

    if (value instanceof Date) {
      date = value;
    } else if (typeof value === "number") {
      date = new Date(
        value < 1000000000000
          ? value * 1000
          : value
      );
    } else {
      const dateString = String(value).trim();

      if (!dateString) return "";

      // YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        date = new Date(`${dateString}T12:00:00Z`);
      } else {
        date = new Date(dateString);
      }
    }

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toISOString().slice(0, 10);
  }

  function labelDate(node, value) {
    const normalized = normalizeDate(value);

    if (!normalized) {
      node.textContent = "—";
      node.removeAttribute("datetime");
      return;
    }

    try {
      node.textContent = app.displayDate(normalized);
    } catch (error) {
      console.warn("Date display error:", error);

      node.textContent = normalized;
    }

    node.dateTime = normalized;
  }

  function actionButton(
    action,
    id,
    iconName,
    label,
    iconOnly = false
  ) {
    const button = element(
      "button",
      `cva-button-vid${iconOnly ? " cva-icon-button-vid" : ""}`
    );

    button.type = "button";
    button.dataset.cvaActVid = action;
    button.dataset.cvaIdVid = id;

    button.append(icon(iconName));

    if (iconOnly) {
      button.setAttribute("aria-label", label);
      button.title = label;
    } else {
      button.append(label);
    }

    return button;
  }

  function cell(node, label) {
    const td = element("td");

    td.setAttribute("role", "cell");

    if (label) {
      td.dataset.cvaLabelVid = label;
    }

    td.append(node);

    return td;
  }

  function stat(name, value, label) {
    const item = element("span");

    item.append(
      icon(name, 15),
      element("span", "cva-sr-vid", label),
      app.number.format(Number(value || 0))
    );

    return item;
  }

  // --------------------------------------------------
  // API
  // --------------------------------------------------

  const API = {
    getAll: "/videoget",
    create: "/videopost",
    update: id => `/videoput/${encodeURIComponent(id)}`,
    remove: id => `/videodelete/${encodeURIComponent(id)}`
  };

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.headers || {})
      }
    });

    const responseText = await response.text();

    let result = {};

    try {
      result = responseText
        ? JSON.parse(responseText)
        : {};
    } catch {
      result = {
        message: responseText
      };
    }

    if (!response.ok) {
      throw new Error(
        result.message ||
        result.error ||
        `خطای سرور: ${response.status}`
      );
    }

    return result;
  }

  function extractVideos(result) {
    if (Array.isArray(result)) return result;

    if (Array.isArray(result?.data)) {
      return result.data;
    }

    if (Array.isArray(result?.videos)) {
      return result.videos;
    }

    if (Array.isArray(result?.result)) {
      return result.result;
    }

    return [];
  }

  // --------------------------------------------------
  // NORMALIZE SERVER VIDEO
  // --------------------------------------------------

  function normalizeVideo(item) {
    const created = normalizeDate(
      item.created ||
      item.creatAT ||
      item.createdAt ||
      item.date
    );

    return {
      ...item,

      id: String(item._id || item.id || ""),

      title: item.title || "",
      information: item.information || "",
      description: item.description || "",
      alt: item.alt || "",

      category: item.ticket || item.category || "learning",

      views: Number(item.view ?? item.views ?? 0),
      likes: Number(item.likes || 0),

      source: item.video || item.source || "",
      thumbnail: item.cover || item.thumbnail || "",

      status: item.status === "draft"
        ? "draft"
        : "published",

      featured: Boolean(item.featured),

      duration: Number(item.duration || 0),

      created,
      date: created,

      sample: "local",

      localFiles: {},

      files: {
        source: null,
        thumbnail: null
      }
    };
  }

  // --------------------------------------------------
  // MOUNT
  // --------------------------------------------------

  function mount(root) {
    if (mounted.has(root)) {
      return mounted.get(root);
    }

    const q = selector => root.querySelector(selector);
    const part = name =>
      q(`[data-cva-vid="${name}"]`);

    const action = name =>
      q(`[data-cva-act-vid="${name}"]`);

    const filePart = (partName, kind) =>
      q(`[data-cva-${partName}-vid="${kind}"]`);

    const listTitle = q("#cva-list-title-vid");
    const editorTitle = part("editor-title");
    const form = part("form");
    const tableRows = part("rows");

    const confirmDialog = part("confirm");
    const playerDialog = part("player-dialog");
    const player = part("player");

    const store = app.createStore();

    const field = name =>
      form.elements.namedItem(name);

    const pending = new Map();
    const filters = { ...defaultFilters };

    const filterControls = Array.from(
      root.querySelectorAll("[data-cva-filter-vid]")
    );

    let page = 1;
    let view = "list";

    let working = null;
    let editedId = null;

    let dirty = false;
    let formSubmitted = false;

    let confirmation = null;
    let activePlayerId = null;

    let toastTimer = 0;
    let rowAnimation = null;

    // --------------------------------------------------
    // NOTIFICATIONS
    // --------------------------------------------------

    function notify(message, tone = "success") {
      clearTimeout(toastTimer);

      const toast = part("toast");
      const toastText = part("toast-text");

      toast.dataset.cvaToneVid = tone;
      toastText.textContent = message;

      part("announce").textContent = message;

      toast.hidden = false;

      toastTimer = setTimeout(() => {
        toast.hidden = true;
      }, 6000);
    }

    // --------------------------------------------------
    // SERVER DATA
    // --------------------------------------------------

    async function loadVideos({ silent = false } = {}) {
      try {
        const result = await apiRequest(API.getAll);

        const videos = extractVideos(result)
          .map(normalizeVideo)
          .filter(video => video.id);

        store.records.splice(
          0,
          store.records.length,
          ...videos
        );

        renderList();

        return true;

      } catch (error) {
        console.error("loadVideos error:", error);

        if (!silent) {
          notify(
            `دریافت ویدیوها ناموفق بود: ${error.message}`,
            "error"
          );
        }

        return false;
      }
    }

    // --------------------------------------------------
    // METADATA FORMDATA
    // --------------------------------------------------

    function createMetadataFormData(video, overrides = {}) {
      const data = {
        ...video,
        ...overrides
      };

      const formData = new FormData();

      formData.append(
        "ticket",
        data.category || "learning"
      );

      formData.append("title", data.title || "");

      formData.append(
        "information",
        data.information || ""
      );

      formData.append(
        "description",
        data.description || ""
      );

      formData.append("alt", data.alt || "");

      formData.append(
        "view",
        String(data.views || 0)
      );

      formData.append(
        "status",
        data.status === "draft"
          ? "draft"
          : "published"
      );

      formData.append(
        "featured",
        String(
          data.status === "published" &&
          Boolean(data.featured)
        )
      );

      formData.append(
        "duration",
        String(Number(data.duration || 0))
      );

      return formData;
    }

    async function updateVideoOnServer(video, overrides = {}) {
      const formData = createMetadataFormData(
        video,
        overrides
      );

      return apiRequest(API.update(video.id), {
        method: "PUT",
        body: formData
      });
    }

    // --------------------------------------------------
    // VIEW
    // --------------------------------------------------

    function setView(next) {
      view = next;

      part("list").hidden = next !== "list";
      part("editor").hidden = next !== "editor";

      const title = next === "list"
        ? listTitle
        : editorTitle;

      title.focus();
    }

    function resetFilters() {
      Object.assign(filters, defaultFilters, {
        size: filters.size
      });

      filterControls.forEach(control => {
        control.value =
          filters[control.dataset.cvaFilterVid];
      });

      page = 1;
    }

    // --------------------------------------------------
    // TABLE ROW
    // --------------------------------------------------

    function makeRow(video) {
      const tr = element("tr", "cva-row-vid");

      tr.setAttribute("role", "row");

      const videoCell = element(
        "div",
        "cva-video-cell-vid"
      );

      const cover = element("img");

      cover.width = 88;
      cover.height = 50;
      cover.loading = "lazy";
      cover.decoding = "async";

      addImageFallback(cover);

      mediaImage(
        cover,
        video.thumbnail,
        video.alt
      );

      const text = element("div");

      const title = element(
        "button",
        "cva-row-title-vid",
        video.title || "پیش‌نویس بدون عنوان"
      );

      title.type = "button";
      title.setAttribute("aria-haspopup", "dialog");
      title.dataset.cvaActVid = "preview";
      title.dataset.cvaIdVid = video.id;

      const flags = element("div", "cva-row-flags-vid");

      if (video.featured) {
        const flag = element("span");

        flag.append(icon("star", 13), "ویژه");
        flags.append(flag);
      }

      if (!video.source || !video.thumbnail) {
        const flag = element("span");

        flag.append(icon("info", 13), "رسانه ناقص");
        flags.append(flag);
      }

      text.append(title, flags);
      videoCell.append(cover, text);

      const date = element("time");

      labelDate(date, video.created);

      const duration = element(
        "time",
        "",
        video.duration
          ? app.displayDuration(video.duration)
          : "–"
      );

      duration.dir = "ltr";

      if (video.duration) {
        duration.dateTime = `PT${video.duration}S`;
      }

      const stats = element("div", "cva-row-stats-vid");

      stats.append(
        stat("eye", video.views, "بازدید "),
        stat("heart", video.likes, "پسند ")
      );

      const status = element(
        "span",
        "cva-status-vid",
        app.statusLabels[video.status] || video.status
      );

      status.dataset.cvaStateVid = video.status;

      const actions = element("div", "cva-actions-vid");

      const edit = actionButton(
        "edit",
        video.id,
        "edit",
        actionLabels.edit,
        true
      );

      const details = element("details");

      const summary = element(
        "summary",
        "cva-button-vid cva-icon-button-vid"
      );

      summary.setAttribute(
        "aria-label",
        `عملیات ${video.title || "پیش‌نویس"}`
      );

      summary.append(icon("more"));

      const menu = element("div", "cva-menu-vid");

      const previewButton = actionButton(
        "preview",
        video.id,
        "play",
        actionLabels.preview
      );

      previewButton.setAttribute("aria-haspopup", "dialog");

      const toggle = actionButton(
        "status",
        video.id,
        video.status === "draft" ? "check" : "draft",
        video.status === "draft"
          ? "انتشار"
          : "انتقال به پیش‌نویس"
      );

      menu.append(previewButton, toggle);

      if (
        video.status === "published" &&
        !video.featured
      ) {
        menu.append(
          actionButton(
            "feature",
            video.id,
            "star",
            actionLabels.feature
          )
        );
      }

      const remove = actionButton(
        "delete",
        video.id,
        "trash",
        actionLabels.delete
      );

      remove.setAttribute("aria-haspopup", "dialog");

      menu.append(remove);
      details.append(summary, menu);

      actions.append(edit, details);

      tr.append(
        cell(videoCell),
        cell(
          app.categories[video.category] || "–",
          "دسته‌بندی"
        ),
        cell(date, "تاریخ ثبت"),
        cell(duration, "مدت"),
        cell(stats, "بازدید و پسند"),
        cell(status, "وضعیت"),
        cell(actions)
      );

      return tr;
    }

    // --------------------------------------------------
    // LIST
    // --------------------------------------------------

    function listSummary() {
      const values = store.records.reduce(
        (summary, video) => {
          summary[video.status] += 1;
          summary.views += Number(video.views || 0);

          return summary;
        },
        {
          published: 0,
          draft: 0,
          views: 0
        }
      );

      values.total = store.records.length;

      Object.entries(values).forEach(([name, value]) => {
        const target = part(name);

        if (target) {
          target.textContent = app.number.format(value);
        }
      });

      part("total-text").textContent =
        `${app.number.format(values.total)} ویدیو`;
    }

    function renderList({ focusTitle = false } = {}) {
      listSummary();

      const matches = app.search(
        store.records,
        filters
      );

      const pages = Math.max(
        1,
        Math.ceil(matches.length / filters.size)
      );

      page = Math.min(page, pages);

      const start = (page - 1) * filters.size;

      tableRows.replaceChildren(
        ...matches
          .slice(start, start + filters.size)
          .map(makeRow)
      );

      if (
        matches.length &&
        !matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
      ) {
        rowAnimation?.cancel();

        rowAnimation = tableRows.animate(
          [
            { opacity: 0.75 },
            { opacity: 1 }
          ],
          { duration: 166 }
        );
      }

      part("table").hidden = matches.length === 0;
      part("empty").hidden = matches.length !== 0;
      part("pagination").hidden = matches.length === 0;

      const result = part("results");
      const resultText =
        `${app.number.format(matches.length)} ویدیو`;

      if (result.textContent !== resultText) {
        result.textContent = resultText;
      }

      part("page").textContent =
        `صفحهٔ ${app.number.format(page)} از ${app.number.format(pages)}`;

      action("previous").disabled = page === 1;
      action("next").disabled = page === pages;

      action("reset").hidden =
        !filters.query &&
        filters.category === "all" &&
        filters.status === "all" &&
        filters.sort === "newest";

      if (!matches.length) {
        const emptyAction = part("empty-action");
        const noVideos = store.records.length === 0;

        const messages = noVideos
          ? "هنوز ویدیویی ثبت نشده است."
          : filters.query.trim()
            ? "ویدیویی مطابق جست‌وجوی شما پیدا نشد."
            : filters.category !== "all"
              ? "در دسته‌بندی انتخاب‌شده ویدیویی پیدا نشد."
              : "ویدیویی با وضعیت انتشار انتخاب‌شده وجود ندارد.";

        part("empty-title").textContent = messages;

        emptyAction.textContent = noVideos
          ? "افزودن ویدیو"
          : "پاک کردن فیلترها";

        emptyAction.dataset.cvaActVid = noVideos
          ? "add"
          : "reset";
      }

      if (focusTitle) {
        listTitle.focus();
      }
    }

    // --------------------------------------------------
    // FORM ERRORS
    // --------------------------------------------------

    function setError(name, text = "") {
      const note = filePart("error", name);

      const control =
        field(name) ||
        filePart("drop", name);

      if (!note || !control) return;

      note.hidden = !text;
      note.textContent = text;

      if (text) {
        control.setAttribute("aria-invalid", "true");
      } else {
        control.removeAttribute("aria-invalid");
      }
    }

    function showErrors(errors) {
      const first = Object.keys(errors)[0];

      if (!first) return false;

      formSubmitted = true;

      Object.entries(errors).forEach(([name, message]) => {
        setError(name, message);
      });

      const control =
        field(first) ||
        filePart("file", first)?.querySelector(
          "[data-cva-act-vid='choose']"
        );

      control?.focus();

      notify(
        "موارد مشخص‌شده را برای انتشار بررسی کنید.",
        "error"
      );

      return true;
    }

    // --------------------------------------------------
    // EDITOR DATA
    // --------------------------------------------------

    function readFields() {
      if (!working) return;

      for (const name of [
        "title",
        "information",
        "description",
        "category",
        "alt"
      ]) {
        const control = field(name);

        if (control) {
          working[name] = control.value.trim();
        }
      }

      working.status = field("status").value;

      working.featured =
        working.status === "published" &&
        field("featured").checked;
    }

    function updateCard() {
      if (!working) return;

      const image = part("card-image");

      mediaImage(
        image,
        working.thumbnail,
        working.alt
      );

      part("card-title").textContent =
        working.title || "عنوان ویدیو";

      part("card-category").textContent =
        app.categories[working.category] || "دسته‌بندی";

      const duration = part("card-duration");

      duration.textContent =
        app.displayDuration(working.duration);

      if (working.duration) {
        duration.dateTime = `PT${working.duration}S`;
      } else {
        duration.removeAttribute("datetime");
      }

      labelDate(
        part("card-date"),
        working.date ||
        (working.status === "published" ? app.today() : "")
      );

      part("card-views").textContent =
        app.number.format(working.views || 0);

      part("card-likes").textContent =
        app.number.format(working.likes || 0);

      const previewButton =
        image.parentElement?.querySelector("button");

      if (previewButton) {
        previewButton.disabled = !working.source;
      }

      part("title-count").textContent =
        `${app.number.format(field("title").value.length)} از ۱۲۰`;

      part("description-count").textContent =
        `${app.number.format(field("description").value.length)} از ۱۲۰۰`;

      const informationCount = part("information-count");

      if (informationCount) {
        informationCount.textContent =
          `${app.number.format(field("information").value.length)} از ۱۲۰۰`;
      }
    }

    function updatePublishing() {
      if (!working) return;

      const published =
        field("status").value === "published";

      const otherPublished = store.records.filter(video =>
        video.status === "published" &&
        video.id !== editedId
      );

      const only = otherPublished.length === 0;
      const check = field("featured");

      if (!published) {
        check.checked = false;
        check.disabled = true;
        working.featured = false;
      } else {
        check.disabled = only;

        if (only) {
          check.checked = true;
          working.featured = true;
        }
      }

      part("feature-note").textContent =
        !published
          ? "ویدیوی ویژه از میان ویدیوهای منتشرشده انتخاب می‌شود."
          : only
            ? "این ویدیو پس از انتشار، ویدیوی ویژه خواهد بود."
            : "در هر زمان یک ویدیوی ویژه در گالری نمایش داده می‌شود.";

      part("submit").textContent =
        editedId
          ? "ذخیره تغییرات"
          : published
            ? "انتشار ویدیو"
            : "ذخیره پیش‌نویس";

      part("draft-button").hidden = !published;
    }

    // --------------------------------------------------
    // MEDIA
    // --------------------------------------------------

    function renderFile(kind) {
      const url = working[kind];
      const info = working.localFiles[kind];

      const source = kind === "source";

      const file = filePart("file", kind);
      const name = filePart("file-name", kind);
      const meta = filePart("file-info", kind);

      const chooser = file.querySelector(
        "[data-cva-act-vid='choose']"
      );

      const replaceLabel = source
        ? "جایگزینی فایل ویدیو"
        : "جایگزینی تصویر کاور";

      const chooseLabel = source
        ? "انتخاب فایل ویدیو"
        : "انتخاب تصویر کاور";

      name.dir = url || info ? "auto" : "rtl";

      name.textContent =
        info?.name ||
        (url
          ? url.split("/").at(-1)
          : source
            ? "فایل ویدیو را اینجا رها کنید."
            : "تصویر کاور را اینجا رها کنید.");

      chooser.textContent = url
        ? replaceLabel
        : info
          ? source
            ? "انتخاب دوبارهٔ ویدیو"
            : "انتخاب دوبارهٔ کاور"
          : chooseLabel;

      file.querySelector(
        "[data-cva-act-vid='remove-file']"
      ).hidden = !url && !info;

      if (source) {
        file.querySelector(
          "[data-cva-act-vid='media-preview']"
        ).hidden = !url;
      }

      const parts = [];

      if (url) {
        parts.push([
          info?.format ||
            url.split(".").at(-1).toUpperCase(),
          "ltr"
        ]);
      }

      if (info?.size) {
        parts.push([
          `${app.number.format(Math.round(info.size / 1024))} کیلوبایت`,
          "rtl"
        ]);
      }

      if (info?.width) {
        parts.push([
          `${app.number.format(info.width)} × ${app.number.format(info.height)}`,
          "ltr"
        ]);
      }

      if (source && working.duration) {
        parts.push([
          app.displayDuration(working.duration),
          "ltr"
        ]);
      }

      meta.replaceChildren();

      parts.forEach(([text, direction], index) => {
        const item = element("bdi", "", text);

        item.dir = direction;

        if (index) {
          meta.append(" · ");
        }

        meta.append(item);
      });

      if (!url && info) {
        setError(
          kind,
          "فایل محلی این نشست در دسترس نیست. دوباره آن را انتخاب کنید."
        );
      }

      if (!source) {
        part("crop-note").hidden =
          !url ||
          !info?.width ||
          !info?.height ||
          Math.abs(
            info.width / info.height - 16 / 9
          ) < 0.015;
      }
    }

    function updateFile(kind, url, info, file = null) {
      if (!working) return;

      const previous = working[kind];

      if (
        previous &&
        previous !== working.originalMedia[kind]
      ) {
        app.revoke(previous);
      }

      working[kind] = url;
      working.localFiles[kind] = info;
      working.files[kind] = file;

      if (kind === "source") {
        working.duration = Number(info?.duration || 0);
        working.sample = "local";
      }

      dirty = true;

      setError(kind);
      renderFile(kind);
      updateCard();
    }

    async function chooseFile(kind, file) {
      if (!working || !file) return;

      pending.get(kind)?.abort();

      const operation = new AbortController();

      pending.set(kind, operation);

      const zone = filePart("drop", kind);
      const name = filePart("file-name", kind);

      zone.setAttribute("aria-busy", "true");

      name.dir = "rtl";
      name.textContent = "در حال خواندن فایل…";

      setError(kind);

      try {
        const { url, info } = await app.prepareFile(
          file,
          kind,
          operation.signal
        );

        if (
          pending.get(kind) !== operation ||
          !working
        ) {
          app.revoke(url);
          return;
        }

        updateFile(kind, url, info, file);

        part("announce").textContent =
          "فایل برای پیش‌نمایش محلی آماده است.";

      } catch (error) {
        if (
          error.name === "AbortError" ||
          pending.get(kind) !== operation
        ) {
          return;
        }

        renderFile(kind);
        setError(kind, error.message);

        notify(error.message, "error");

      } finally {
        if (pending.get(kind) === operation) {
          pending.delete(kind);
          zone.removeAttribute("aria-busy");
        }
      }
    }

    // --------------------------------------------------
    // EDITOR LIFECYCLE
    // --------------------------------------------------

    function discardEditor() {
      for (const [kind, operation] of pending) {
        operation.abort();

        filePart("drop", kind)
          .removeAttribute("aria-busy");
      }

      pending.clear();

      if (working) {
        kinds.forEach(kind => {
          const current = working[kind];
          const original = working.originalMedia[kind];

          if (current && current !== original) {
            app.revoke(current);
          }
        });
      }

      working = null;
      dirty = false;
    }

    function openEditor(record = null) {
      discardEditor();

      editedId = record?.id || null;

      working = record
        ? {
            ...record,

            localFiles: {
              ...(record.localFiles || {})
            },

            originalMedia: {
              source: record.source || "",
              thumbnail: record.thumbnail || ""
            },

            files: {
              source: null,
              thumbnail: null
            }
          }
        : {
            ...app.blankRecord(),

            originalMedia: {
              source: "",
              thumbnail: ""
            },

            files: {
              source: null,
              thumbnail: null
            }
          };

      form.reset();
      formSubmitted = false;

      for (const name of [
        "title",
        "information",
        "description",
        "category",
        "alt",
        "status"
      ]) {
        const control = field(name);

        if (control) {
          control.value = working[name] || "";
        }
      }

      field("featured").checked =
        Boolean(working.featured);

      for (const name of [
        "title",
        "information",
        "description",
        "category",
        "alt",
        ...kinds
      ]) {
        setError(name);
      }

      for (const kind of kinds) {
        filePart("drop", kind).classList.remove(
          "cva-drop-active-vid"
        );

        renderFile(kind);
      }

      editorTitle.textContent = editedId
        ? "ویرایش ویدیو"
        : "افزودن ویدیو";

      updatePublishing();
      readFields();
      updateCard();

      setView("editor");
    }

    // --------------------------------------------------
    // CONFIRMATION
    // --------------------------------------------------

    function confirm(title, message, buttonLabel, onAccept) {
      confirmation = onAccept;

      part("confirm-title").textContent = title;
      part("confirm-text").textContent = message;
      part("confirm-button").textContent = buttonLabel;

      confirmDialog.showModal();
    }

    function withDiscardPermission(task) {
      if (
        view !== "editor" ||
        (!dirty && !pending.size)
      ) {
        task();
        return;
      }

      confirm(
        "تغییرات ذخیره نشده‌اند",
        "از خروج و کنار گذاشتن تغییرات این فرم مطمئن هستید؟",
        "کنار گذاشتن تغییرات",
        task
      );
    }

    function goList() {
      withDiscardPermission(() => {
        discardEditor();
        renderList();
        setView("list");
      });
    }

    // --------------------------------------------------
    // SAVE EDITOR
    // --------------------------------------------------

    async function saveEditor(statusOverride) {
      if (!working) return;

      if (pending.size) {
        notify(
          "آماده‌سازی فایل در حال انجام است. کمی صبر کنید.",
          "error"
        );

        return;
      }

      readFields();

      const status = statusOverride || working.status;

      working.status = status;

      // هماهنگ‌کردن مقدار فرم با وضعیت ذخیره
      field("status").value = status;

      if (status === "draft") {
        working.featured = false;
        field("featured").checked = false;
      }

      const errors = app.validate(working, status);

      if (showErrors(errors)) return;

      const isEditing = Boolean(editedId);
      const files = working.files || {};

      if (!isEditing && !files.source) {
        notify(
          "برای ثبت ویدیو باید فایل ویدیو را انتخاب کنید.",
          "error"
        );

        return;
      }

      const formData = createMetadataFormData(
        working,
        {
          status,
          featured: working.featured,
          duration: working.duration
        }
      );

      if (files.source) {
        formData.append("video", files.source);
      }

      if (files.thumbnail) {
        formData.append("cover", files.thumbnail);
      }

      const submitButton = part("submit");

      submitButton.disabled = true;

      try {
        await apiRequest(
          isEditing
            ? API.update(editedId)
            : API.create,
          {
            method: isEditing ? "PUT" : "POST",
            body: formData
          }
        );

        const oldWorking = working;

        working = null;
        dirty = false;

        // آزادسازی آدرس‌های موقت محلی
        kinds.forEach(kind => {
          const current = oldWorking[kind];
          const original = oldWorking.originalMedia[kind];

          if (current && current !== original) {
            app.revoke(current);
          }
        });

        if (!isEditing) {
          resetFilters();
        }

        const loaded = await loadVideos();

        setView("list");

        if (loaded) {
          notify(
            isEditing
              ? "تغییرات ویدیو با موفقیت ذخیره شد."
              : "ویدیو با موفقیت ثبت شد."
          );
        } else {
          notify(
            "اطلاعات در سرور ذخیره شد، اما دریافت دوباره فهرست با مشکل مواجه شد.",
            "error"
          );
        }

      } catch (error) {
        console.error("saveEditor error:", error);

        notify(
          `ذخیره ویدیو ناموفق بود: ${error.message}`,
          "error"
        );

      } finally {
        submitButton.disabled = false;
      }
    }

    // --------------------------------------------------
    // PLAYER
    // --------------------------------------------------

    function unavailable(message, canRecover) {
      part("player-status").hidden = true;

      part("player-error-text").textContent = message;
      part("player-error").hidden = false;

      part("recover").hidden = !canRecover;
    }

    function preview(video, fromForm = false) {
      if (playerDialog.open) return;

      activePlayerId = fromForm ? null : video.id;

      part("player-title").textContent =
        video.title || "پیش‌نویس بدون عنوان";

      part("player-category").textContent =
        app.categories[video.category] || "";

      part("player-description").textContent =
        video.description || "";

      const information = part("player-information");

      if (information) {
        information.textContent =
          video.information || "";

        information.hidden = !video.information;
      }

      part("player-note").textContent =
        video.source
          ? sampleNotes[video.sample] || ""
          : "";

      part("player-error").hidden = true;
      part("player-status").hidden = true;

      player.poster = video.thumbnail || fallbackImage;

      playerDialog.showModal();

      if (!video.source) {
        unavailable(
          "برای این ویدیو هنوز فایل انتخاب نشده است.",
          !fromForm
        );

        return;
      }

      part("player-status").textContent =
        "در حال آماده‌سازی ویدیو…";

      part("player-status").hidden = false;

      player.src = video.source;

      player.play().catch(() => {
        if (
          playerDialog.open &&
          player.readyState >= 2
        ) {
          part("player-status").hidden = true;
        }
      });
    }

    function releasePlayer() {
      player.pause();

      player.removeAttribute("src");
      player.removeAttribute("poster");

      player.load();

      activePlayerId = null;
    }

    function closePlayer() {
      releasePlayer();
      playerDialog.close();
    }

    // --------------------------------------------------
    // DELETE
    // --------------------------------------------------

    function deleteVideo(video) {
      confirm(
        "حذف ویدیو",
        `آیا از حذف «${video.title || "ویدیو"}» مطمئن هستید؟`,
        "حذف ویدیو",

        async () => {
          try {
            await apiRequest(API.remove(video.id), {
              method: "DELETE"
            });

            const loaded = await loadVideos();

            if (loaded) {
              renderList({ focusTitle: true });
              notify("ویدیو با موفقیت حذف شد.");
            }

          } catch (error) {
            notify(
              `حذف ویدیو ناموفق بود: ${error.message}`,
              "error"
            );
          }
        }
      );
    }

    // --------------------------------------------------
    // STATUS UPDATE
    // --------------------------------------------------

    async function toggleStatus(video) {
      const status = video.status === "published"
        ? "draft"
        : "published";

      const errors = app.validate(video, status);

      if (Object.keys(errors).length) {
        openEditor(video);

        field("status").value = status;

        updatePublishing();
        readFields();
        updateCard();

        showErrors(errors);

        return;
      }

      const otherPublished = store.records.filter(item =>
        item.id !== video.id &&
        item.status === "published"
      );

      const featured =
        status === "published" &&
        (
          video.featured ||
          otherPublished.length === 0
        );

      try {
        await updateVideoOnServer(video, {
          status,
          featured
        });

        const loaded = await loadVideos();

        if (loaded) {
          renderList({ focusTitle: true });

          notify(
            status === "draft"
              ? "ویدیو به پیش‌نویس منتقل شد."
              : "ویدیو با موفقیت منتشر شد."
          );
        }

      } catch (error) {
        notify(
          `تغییر وضعیت ناموفق بود: ${error.message}`,
          "error"
        );
      }
    }

    // --------------------------------------------------
    // FEATURE UPDATE
    // --------------------------------------------------

    async function setFeatured(video) {
      if (video.status !== "published") {
        notify(
          "فقط ویدیوی منتشرشده می‌تواند ویژه باشد.",
          "error"
        );

        return;
      }

      try {
        await updateVideoOnServer(video, {
          status: "published",
          featured: true
        });

        const loaded = await loadVideos();

        if (loaded) {
          renderList({ focusTitle: true });
          notify("ویدیوی ویژهٔ گالری تغییر کرد.");
        }

      } catch (error) {
        notify(
          `تغییر ویدیوی ویژه ناموفق بود: ${error.message}`,
          "error"
        );
      }
    }

    // --------------------------------------------------
    // MENU
    // --------------------------------------------------

    function closeMenus(keep = null) {
      tableRows.querySelectorAll("details[open]").forEach(details => {
        if (details !== keep) {
          details.open = false;
        }
      });
    }

    // --------------------------------------------------
    // ACTION HANDLER
    // --------------------------------------------------

    function handleAction(event) {
      const target = event.target.closest(
        "[data-cva-act-vid], summary"
      );

      if (!target || !root.contains(target)) {
        closeMenus();
        return;
      }

      if (target.tagName === "SUMMARY") {
        closeMenus(target.parentElement);
        return;
      }

      const command = target.dataset.cvaActVid;
      const location = target.closest("details");

      if (
        location &&
        command !== "preview" &&
        command !== "delete"
      ) {
        location.open = false;
      } else if (!location) {
        closeMenus();
      }

      const video = store.get(target.dataset.cvaIdVid);
      const kind = target.dataset.cvaKindVid;

      switch (command) {
        case "add":
          withDiscardPermission(() => openEditor());
          break;

        case "list":
          goList();
          break;

        case "edit":
          if (video) openEditor(video);
          break;

        case "reset":
          resetFilters();
          renderList();
          q("#cva-search-vid").focus();
          break;

        case "previous":
          if (page > 1) {
            page -= 1;
            renderList();
          }
          break;

        case "next":
          page += 1;
          renderList();
          break;

        case "preview":
          if (video) preview(video);
          break;

        case "delete":
          if (video) deleteVideo(video);
          break;

        case "status":
          if (video) toggleStatus(video);
          break;

        case "feature":
          if (video) setFeatured(video);
          break;

        case "choose":
          filePart("picker", kind).click();
          break;

        case "remove-file": {
          if (!working) break;

          pending.get(kind)?.abort();
          pending.delete(kind);

          filePart("drop", kind)
            .removeAttribute("aria-busy");

          const original = working.originalMedia[kind];

          if (working[kind] === original) {
            notify(
              "برای حذف رسانه ذخیره‌شده روی سرور، باید قابلیت حذف رسانه به API اضافه شود.",
              "error"
            );

            break;
          }

          updateFile(kind, original, null, null);

          filePart("file", kind)
            .querySelector(
              "[data-cva-act-vid='choose']"
            )
            .focus();

          break;
        }

        case "media-preview":
          if (working?.source) {
            readFields();
            preview(working, true);
          }
          break;

        case "draft-save":
          saveEditor("draft");
          break;

        case "confirm": {
          const accept = confirmation;

          confirmation = null;
          confirmDialog.close();

          accept?.();

          break;
        }

        case "close-dialog":
          if (target.closest("dialog") === playerDialog) {
            closePlayer();
          } else {
            confirmDialog.close();
          }
          break;

        case "recover-media": {
          const record = store.get(activePlayerId);

          if (record) {
            closePlayer();
            openEditor(record);

            filePart("file", "source")
              .querySelector(
                "[data-cva-act-vid='choose']"
              )
              .focus();
          }

          break;
        }

        case "dismiss-toast":
          part("toast").hidden = true;

          (
            view === "list"
              ? listTitle
              : editorTitle
          ).focus();

          break;
      }
    }

    // --------------------------------------------------
    // FILTERS
    // --------------------------------------------------

    function handleFilter(event) {
      const control = event.target;
      const name = control.dataset.cvaFilterVid;

      if (
        !name ||
        event.isComposing ||
        (
          event.type === "input" &&
          name !== "query"
        )
      ) {
        return;
      }

      const value = name === "size"
        ? Number(control.value)
        : control.value;

      if (filters[name] === value) return;

      filters[name] = value;
      page = 1;

      renderList();
    }

    // --------------------------------------------------
    // INITIALIZE SELECT OPTIONS
    // --------------------------------------------------

    for (const [key, label] of Object.entries(app.categories)) {
      if (key === "all") continue;

      q("[data-cva-filter-vid='category']")
        .append(option(key, label));

      field("category").append(option(key, label));
    }

    // --------------------------------------------------
    // FILE INPUTS
    // --------------------------------------------------

    for (const kind of kinds) {
      const picker = filePart("picker", kind);
      const zone = filePart("drop", kind);

      picker.addEventListener("change", () => {
        chooseFile(kind, picker.files[0]);
        picker.value = "";
      });

      zone.addEventListener("dragover", event => {
        if (
          !Array.from(event.dataTransfer.types)
            .includes("Files")
        ) {
          return;
        }

        event.preventDefault();

        event.dataTransfer.dropEffect = "copy";

        zone.classList.add("cva-drop-active-vid");
      });

      zone.addEventListener("dragleave", event => {
        if (!zone.contains(event.relatedTarget)) {
          zone.classList.remove("cva-drop-active-vid");
        }
      });

      zone.addEventListener("drop", event => {
        event.preventDefault();

        zone.classList.remove("cva-drop-active-vid");

        if (event.dataTransfer.files.length > 1) {
          notify("هر بار یک فایل انتخاب کنید.", "error");
          return;
        }

        chooseFile(kind, event.dataTransfer.files[0]);
      });
    }

    // --------------------------------------------------
    // EVENT LISTENERS
    // --------------------------------------------------

    addImageFallback(part("card-image"));

    part("video-limit").textContent =
      app.number.format(app.limits.source);

    part("cover-limit").textContent =
      app.number.format(app.limits.thumbnail);

    root.addEventListener("click", handleAction);

    part("list").addEventListener("input", handleFilter);
    part("list").addEventListener("change", handleFilter);
    part("list").addEventListener("compositionend", handleFilter);

    form.addEventListener("input", event => {
      if (!working || !field(event.target.name)) {
        return;
      }

      dirty = true;

      updatePublishing();
      readFields();

      if (
        formSubmitted &&
        event.target.name !== "featured" &&
        event.target.name !== "status"
      ) {
        const errors = app.validate(
          working,
          working.status
        );

        setError(
          event.target.name,
          errors[event.target.name] || ""
        );
      }

      updateCard();
    });

    form.addEventListener("change", event => {
      if (!working) return;

      if (
        event.target.name === "status" ||
        event.target.name === "featured"
      ) {
        dirty = true;

        updatePublishing();
        readFields();
        updateCard();
      }
    });

    form.addEventListener("submit", event => {
      event.preventDefault();
      saveEditor();
    });

    tableRows.addEventListener("focusout", event => {
      const details = event.target.closest("details");

      if (
        event.relatedTarget &&
        details &&
        !details.contains(event.relatedTarget) &&
        !confirmDialog.open &&
        !playerDialog.open
      ) {
        details.open = false;
      }
    });

    tableRows.addEventListener("keydown", event => {
      const details =
        event.target.closest("details[open]");

      if (event.key === "Escape" && details) {
        event.preventDefault();

        details.open = false;
        details.querySelector("summary").focus();
      }
    });

    confirmDialog.addEventListener("close", () => {
      confirmation = null;
    });

    playerDialog.addEventListener("cancel", event => {
      event.preventDefault();
      closePlayer();
    });

    playerDialog.addEventListener("close", () => {
      if (
        !playerDialog.open &&
        player.hasAttribute("poster")
      ) {
        releasePlayer();
      }
    });

    for (const eventName of [
      "loadeddata",
      "playing",
      "pause",
      "ended"
    ]) {
      player.addEventListener(eventName, () => {
        part("player-status").hidden = true;
      });
    }

    player.addEventListener("waiting", () => {
      if (
        playerDialog.open &&
        !player.paused &&
        !player.error
      ) {
        part("player-status").hidden = false;
      }
    });

    player.addEventListener("error", () => {
      if (
        playerDialog.open &&
        player.hasAttribute("src")
      ) {
        unavailable(
          "پخش فایل ممکن نشد. فایل را دوباره بررسی کنید.",
          Boolean(activePlayerId)
        );
      }
    });

    window.addEventListener("beforeunload", event => {
      if (
        root.isConnected &&
        view === "editor" &&
        (dirty || pending.size)
      ) {
        event.preventDefault();
      }
    });

    // --------------------------------------------------
    // PUBLIC NAVIGATION
    // --------------------------------------------------

    const navigation = {
      showList: goList,

      showAdd: () => {
        withDiscardPermission(() => openEditor());
      }
    };

    mounted.set(root, navigation);

    renderList();
    loadVideos();

    return navigation;
  }

  // --------------------------------------------------
  // START
  // --------------------------------------------------

  app.mount = mount;

  const root = document.querySelector(
    ".cafe-video-admin[data-cva-root-vid]"
  );

  if (root) {
    mount(root);
  }

})();

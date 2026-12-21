(() => {
  "use strict";

  const app = window.CafeMadanVideoAdminVid;
  const limits = { source: 250, thumbnail: 10 };
  const extensions = {
    source: { mp4: ["video/mp4", "application/mp4"], webm: ["video/webm"] },
    thumbnail: { jpg: ["image/jpeg"], jpeg: ["image/jpeg"], png: ["image/png"], webp: ["image/webp"] }
  };

  function inspect(url, kind, signal) {
    return new Promise((resolve, reject) => {
      const video = kind === "source";
      const media = video ? document.createElement("video") : new Image();
      const message = video ? "مرورگر نتوانست فایل ویدیو را بخواند." : "مرورگر نتوانست تصویر را بخواند.";
      const event = video ? "loadedmetadata" : "load";
      const timer = setTimeout(fail, 12000);

      function dispose() {
        clearTimeout(timer);
        media.removeEventListener(event, loaded);
        media.removeEventListener("error", fail);
        signal.removeEventListener("abort", abort);
        media.removeAttribute("src");
        if (video) media.load();
      }

      function fail() { dispose(); reject(new Error(message)); }
      function abort() { dispose(); reject(new DOMException("Aborted", "AbortError")); }

      function loaded() {
        const width = video ? media.videoWidth : media.naturalWidth;
        const height = video ? media.videoHeight : media.naturalHeight;
        const duration = video ? media.duration : 0;
        if (!width || !height || !Number.isFinite(duration) || (video && duration <= 0)) {
          fail();
          return;
        }
        dispose();
        resolve({ width, height, duration: video ? Math.max(1, Math.round(duration)) : 0 });
      }

      if (signal.aborted) { abort(); return; }
      signal.addEventListener("abort", abort, { once: true });
      media.addEventListener(event, loaded, { once: true });
      media.addEventListener("error", fail, { once: true });
      if (video) media.preload = "metadata";
      media.src = url;
    });
  }

  async function prepareFile(file, kind, signal) {
    const extension = file.name.split(".").at(-1).toLowerCase();
    const types = extensions[kind][extension];
    if (!types || (file.type && file.type !== "application/octet-stream" && !types.includes(file.type))) {
      throw new Error(kind === "source" ? "فقط فایل MP4 یا WebM انتخاب کنید." : "فقط تصویر JPG، PNG یا WebP انتخاب کنید.");
    }
    if (!file.size) throw new Error("فایل انتخاب‌شده خالی است.");
    if (file.size > limits[kind] * 1024 ** 2) {
      throw new Error(`حجم فایل باید حداکثر ${app.number.format(limits[kind])} مگابایت باشد.`);
    }
    const url = URL.createObjectURL(file);
    try {
      const metadata = await inspect(url, kind, signal);
      return { url, info: { ...metadata, name: file.name, size: file.size, format: extension.toUpperCase() } };
    } catch (error) {
      app.revoke(url);
      throw error;
    }
  }

  Object.assign(app, { prepareFile, limits });
})();

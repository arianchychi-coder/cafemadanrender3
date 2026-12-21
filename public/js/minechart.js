(() => {
  'use strict';

  const root = document.getElementById('cafemadan-market');
  if (!root) return;

  const $ = id => root.querySelector('#' + id);

  const params = new URL(location.href).searchParams;
  const full = params.get('view') === 'all';

  root.dataset.view = full ? 'full' : 'overview';

  document.title = full
    ? 'تابلوی قیمت جهانی فلزات | کافه معدن'
    : 'قیمت جهانی فلزات | کافه معدن';

  const DOCS = {
  gold: 'https://gold-api.com/docs',
  croncopia: 'https://croncopia.com/docs/metals'
};

  const M = [
    {
      id: 'copper',
      fa: 'مس',
      en: 'Copper',
      sym: 'Cu',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'copper'
    },
    {
      id: 'aluminum',
      fa: 'آلومینیوم',
      en: 'Aluminum',
      sym: 'Al',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'aluminum'
    },
    {
      id: 'zinc',
      fa: 'روی',
      en: 'Zinc',
      sym: 'Zn',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'zinc'
    },
    {
      id: 'nickel',
      fa: 'نیکل',
      en: 'Nickel',
      sym: 'Ni',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'nickel'
    },
    {
      id: 'lead',
      fa: 'سرب',
      en: 'Lead',
      sym: 'Pb',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'lead'
    },
    {
      id: 'tin',
      fa: 'قلع',
      en: 'Tin',
      sym: 'Sn',
      group: 'industrial',
      baseUnit: 't',
      displayUnit: 'kg',
      market: 'tin'
    },
    {
      id: 'gold',
      fa: 'طلا',
      en: 'Gold',
      sym: 'Au',
      group: 'precious',
      baseUnit: 'ozt',
      displayUnit: 'g',
      market: 'gold',
      gold: 'XAU'
    },
    {
      id: 'silver',
      fa: 'نقره',
      en: 'Silver',
      sym: 'Ag',
      group: 'precious',
      baseUnit: 'ozt',
      displayUnit: 'g',
      market: 'silver',
      gold: 'XAG'
    },
    {
      id: 'platinum',
      fa: 'پلاتین',
      en: 'Platinum',
      sym: 'Pt',
      group: 'precious',
      baseUnit: 'ozt',
      displayUnit: 'g',
      market: 'platinum',
      gold: 'XPT'
    },
    {
      id: 'palladium',
      fa: 'پالادیوم',
      en: 'Palladium',
      sym: 'Pd',
      group: 'precious',
      baseUnit: 'ozt',
      displayUnit: 'g',
      market: 'palladium',
      gold: 'XPD'
    }
  ];

  const byId = new Map(M.map(m => [m.id, m]));

  const featureIds = [
    'copper',
    'gold',
    'aluminum',
    'silver'
  ];

  const UNITFA = {
    kg: 'کیلوگرم',
    g: 'گرم',
    t: 'تن',
    ozt: 'اونس تروا'
  };

  const quote = new Map();
  const historyCache = new Map();

  let fx = null;
  let fxDaily = [];

  let loading = false;
  let initialDone = false;

  let selected = byId.has(params.get('material'))
    ? params.get('material')
    : 'copper';

  let range = 30;
  let category = 'all';
  let query = '';
  let chartSerial = 0;

  const number = new Intl.NumberFormat('fa-IR', {
    maximumFractionDigits: 0
  });

  const precise = new Intl.NumberFormat('fa-IR', {
    maximumFractionDigits: 2
  });

  const compactNumber = new Intl.NumberFormat('fa-IR', {
    maximumFractionDigits: 1
  });

  const escapeHtml = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

  function positive(value) {
    const n = typeof value === 'number'
      ? value
      : Number(String(value ?? '').replace(/,/g, ''));

    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function epoch(value) {
    if (value == null || value === '') return null;

    let n;

    if (
      typeof value === 'number' ||
      /^\d{10,13}$/.test(String(value))
    ) {
      n = Number(value);
      if (n < 1e11) n *= 1000;
    } else {
      n = Date.parse(String(value));
    }

    return Number.isFinite(n) &&
      n > 978307200000 &&
      n < Date.now() + 3600000
      ? n
      : null;
  }

  function dateTime(timestamp) {
    return timestamp
      ? new Intl.DateTimeFormat('fa-IR', {
          timeZone: 'Asia/Tehran',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }).format(new Date(timestamp))
      : 'زمان نامشخص';
  }

  function onlyDate(timestamp) {
    return timestamp
      ? new Intl.DateTimeFormat('fa-IR', {
          timeZone: 'Asia/Tehran',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        }).format(new Date(timestamp))
      : '—';
  }

  function tehranDate(timestamp) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date(timestamp));

    const get = key =>
      parts.find(part => part.type === key)?.value;

    return `${get('year')}-${get('month')}-${get('day')}`;
  }

  function normalizeUSD(value, unit, target) {
    const price = positive(value);
    if (!price) return null;

    const from = String(unit || '')
      .toLowerCase()
      .replace(/\s+/g, '')
      .split('/')
      .pop();

    const tag =
      /^(t|mt|ton|tonne|metricton|metric_ton|metrictonne)$/.test(from)
        ? 't'
        : /^(kg|kilogram)$/.test(from)
          ? 'kg'
          : /^(lb|lbs|pound)$/.test(from)
            ? 'lb'
            : /^(oz|ozt|troyounce|troy_ounce)$/.test(from)
              ? 'ozt'
              : /^(g|gram)$/.test(from)
                ? 'g'
                : null;

    if (!tag) return null;

    const grams = {
      t: 1000000,
      kg: 1000,
      lb: 453.59237,
      ozt: 31.1034768,
      g: 1
    };

    return price * grams[target] / grams[tag];
  }

  function divisor(m) {
    if (m.baseUnit === 't' && m.displayUnit === 'kg') {
      return 1000;
    }

    if (m.baseUnit === 'ozt' && m.displayUnit === 'g') {
      return 31.1034768;
    }

    return 1;
  }

  function usdPerDisplayUnit(m, usd) {
    return positive(usd) ? usd / divisor(m) : null;
  }

  function fxGood() {

    return !!(
        fx &&
        !fx.stale &&
        positive(fx.price) &&
        fx.timestamp &&
        Date.now() - fx.timestamp < 96 * 3600000
    );

}


  // -------------------------
// دریافت نرخ دلار به تومان
// NerkhAra API
// -------------------------

async function loadFxRate() {

    const data = await json(
        'https://nerkhara.com/api/v1/latest/usd.json',
        12000
    );

    const item = data?.item;

    if (
        item?.id !== 'usd' ||
        item?.unit !== 'IRT' ||
        !positive(item?.price)
    ) {
        throw new Error('پاسخ نرخ دلار معتبر نیست');
    }

    const updated = item.updated_utc;

    const timestamp = updated
        ? Date.parse(
            /Z$|[+-]\d{2}:\d{2}$/.test(updated)
                ? updated
                : updated + 'Z'
        )
        : null;

    if (!Number.isFinite(timestamp)) {
        throw new Error('زمان بروزرسانی دلار معتبر نیست');
    }

    fx = {
        price: Number(item.price),
        timestamp: timestamp,
        source: 'NerkhAra',
        stale: item.stale === true
    };

}

  function toToman(m, usd, rate = fx?.price) {
    if (!positive(usd) || !positive(rate)) return null;
    return usd * rate / divisor(m);
  }

  async function json(url, timeout = 12000) {
    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      timeout
    );

    try {
      const response = await fetch(url, {
        mode: 'cors',
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          Accept: 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function sourceName(source) {
    return ({
      metal: 'MetalMarket',
      gold: 'Gold API',
      fx: 'NerkhAra'
    })[source] || source || '—';
  }

  function status(q) {
    if (!q) return 'ناموجود';
    if (!q.timestamp) return 'زمان نامشخص';

    const age = Date.now() - q.timestamp;

    if (age < 4 * 3600000) return 'تازه';
    if (age < 48 * 3600000) return 'با تأخیر';

    return 'آرشیوی';
  }

  const quoteUsable = q =>
    !!(
      q?.timestamp &&
      q?.usd &&
      Date.now() - q.timestamp <= 7 * 86400000
    );

  function offer(m, source, value, timestamp, unit, change = null) {
    const usd = normalizeUSD(
      value,
      unit || `USD/${m.baseUnit}`,
      m.baseUnit
    );

    // زمان ساختگی به‌عنوان زمان قیمت استفاده نمی‌شود.
    const t = epoch(timestamp);
    if (!usd || !t) return;

    const data = {
      usd,
      timestamp: t,
      source,
      change: Number.isFinite(Number(change))
        ? Number(change)
        : null
    };

    const old = quote.get(m.id);

    if (!old || data.timestamp >= old.timestamp) {
      quote.set(m.id, data);
    }
  }

  // NerkhAra و MetalMarket به دلیل خطای دسترسی/CORS غیرفعال هستند.
  // Gold API تنها سرویسی است که دسترسی آن در تست مرورگر تأیید شد.

  async function updateGoldFallback(m) {
    const data = await json(
      `https://api.gold-api.com/price/${m.gold}`,
      10000
    );

    if (
      data?.symbol !== m.gold ||
      (data.currency && data.currency !== 'USD')
    ) {
      throw new Error('پاسخ API برای نماد ' + m.gold + ' معتبر نیست');
    }

    offer(
      m,
      'gold',
      data.price,
      data.updatedAt || data.updated_at || data.timestamp,
      'USD/ozt'
    );
  }



  async function updateCroncopia(m) {
  const data = await json(
    `https://croncopia.com/api/metals/${m.market}.json`,
    12000
  );

  if (
    data?.base !== 'USD' ||
    !data?.price ||
    !data?.timestamp
  ) {
    throw new Error('پاسخ نامعتبر برای ' + m.id);
  }

  const price = data.price.metric_ton;

  if (!positive(price)) {
    throw new Error('قیمت معتبر نیست: ' + m.id);
  }

  offer(
    m,
    'croncopia',
    price,
    data.timestamp,
    'USD/t'
  );
}

  async function updatePrices() {
  if (loading) return;

  loading = true;
  renderSync();

  const jobs = M.map(m => {
    if (m.group === 'industrial') {
      return updateCroncopia(m).catch(error => {
        console.warn(
          `[Croncopia] ${m.id}:`,
          error.message
        );
      });
    }

    return updateGoldFallback(m).catch(async error => {
      console.warn(
        `[Gold API] ${m.id}:`,
        error.message
      );

      // در صورت خطای Gold API، منبع جایگزین
      try {
        const data = await json(
          `https://croncopia.com/api/metals/${m.market}.json`,
          12000
        );

        if (
          data?.base === 'USD' &&
          positive(data?.price?.troy_ounce) &&
          data?.timestamp
        ) {
          offer(
            m,
            'croncopia',
            data.price.troy_ounce,
            data.timestamp,
            'USD/ozt'
          );
        }
      } catch (fallbackError) {
        console.warn(
          `[Croncopia fallback] ${m.id}:`,
          fallbackError.message
        );
      }
    });
  });

  // دریافت نرخ دلار به تومان
jobs.push(
    loadFxRate().catch(error => {
        console.warn(
            '[NerkhAra FX]:',
            error.message
        );
    })
);

  await Promise.allSettled(jobs);

  loading = false;
  initialDone = true;

  render();
}
    // -------------------------
  // Historical FX
  // -------------------------

  // Historical endpoints are disabled because NerkhAra and MetalMarket timed out/failed.
  async function loadFxHistory() {
    return [];
  }

  function matchHistoricalRate() {
    return null;
  }

  function normalizeHistory() {
    return [];
  }

  async function getHistory(id, days) {
    const key = `${id}:${days}`;
    const cached = historyCache.get(key);
    if (cached) return cached;

    const result = {
      created: Date.now(),
      source: 'تاریخچه در دسترس نیست',
      points: [],
      finalTime: null
    };

    historyCache.set(key, result);
    return result;
  }

  // -------------------------
  // Formatting
  // -------------------------

  function formatPrice(value) {
    return value == null
      ? '—'
      : number.format(Math.round(value));
  }

  function compact(value) {
    if (value >= 1e9) {
      return compactNumber.format(value / 1e9) + ' میلیارد';
    }

    if (value >= 1e6) {
      return compactNumber.format(value / 1e6) + ' میلیون';
    }

    if (value >= 1e3) {
      return compactNumber.format(value / 1e3) + ' هزار';
    }

    return number.format(value);
  }

  function ageText(q) {
    if (!q) return 'بدون قیمت معتبر';

    return `${status(q)} · ${dateTime(q.timestamp)}`;
  }

  // -------------------------
  // Navigation
  // -------------------------

  function marketLink(id) {
    const url = new URL(location.href);

    url.searchParams.set('view', 'all');

    if (id) {
      url.searchParams.set('material', id);
    } else {
      url.searchParams.delete('material');
    }

    url.hash = '';

    return url.pathname + url.search;
  }

  function firstLink() {
    const url = new URL(location.href);

    url.searchParams.delete('view');
    url.searchParams.delete('material');
    url.hash = '';

    return url.pathname + url.search;
  }

  $('cm-more').href = marketLink();
  $('cm-back').href = firstLink();

  // -------------------------
  // Render FX
  // -------------------------

  function renderFx() {

    if (!fxGood()) {

        $('cm-fx-price').textContent =
            'نرخ دلار به تومان در دسترس نیست';

        $('cm-fx-meta').textContent =
            'در انتظار دریافت نرخ معتبر از بازار آزاد';

        $('cm-exchange').classList.add('is-unavailable');

        return;
    }

    $('cm-fx-price').textContent =
        number.format(Math.round(fx.price)) + ' تومان';

    $('cm-fx-meta').innerHTML =
        'منبع: <a href="https://nerkhara.com/" target="_blank" rel="noopener noreferrer">NerkhAra</a>' +
        ' · آخرین بروزرسانی: ' +
        escapeHtml(dateTime(fx.timestamp));

    $('cm-exchange').classList.remove('is-unavailable');

}

  // -------------------------
  // Render Sync
  // -------------------------

  function renderSync() {
    const count = Array.from(quote.values())
      .filter(quoteUsable).length;

    const dot = $('cm-sync-light');

    dot.classList.toggle('is-good', count > 0);
    dot.classList.toggle('is-bad', initialDone && count === 0);

    $('cm-sync-text').textContent = loading
      ? 'در حال بروزرسانی…'
      : count
        ? number.format(count) + ' نرخ جهانی دریافت شد'
        : 'قیمت معتبر در دسترس نیست';
  }



  // -------------------------
// Render Market Marquee
// -------------------------

function renderMarquee() {

    const icons = {
        gold: '🟡',
        silver: '⚪',
        platinum: '💎',
        palladium: '🔘',
        copper: '🟠'
    };

    const metals = [
        'gold',
        'silver',
        'platinum',
        'palladium',
        'copper'
    ];

    metals.forEach(id => {

        const m = byId.get(id);
        if (!m) return;

        const q = quote.get(id);

        const price = quoteUsable(q)
            ? usdPerDisplayUnit(m, q.usd)
            : null;

        const text = price !== null
            ? `${icons[id]} قیمت ${m.fa}: ${precise.format(price)} دلار / ${UNITFA[m.displayUnit]}`
            : `${icons[id]} قیمت ${m.fa}: در انتظار دریافت قیمت`;

        document.querySelectorAll(
            `[data-metal="${id}"]`
        ).forEach(item => {
            item.textContent = text;
        });

    });
}

  // -------------------------
  // Render Feature Cards
  // -------------------------

  function spark(points) {
    if (!points || points.length < 2) {
      return `
        <div class="cm-card-chart-empty">
          تاریخچه معتبر در دسترس نیست
        </div>
      `;
    }

    const data = points.slice(-150);

    const W = 380;
    const H = 110;
    const pad = 8;

    const low = Math.min(...data.map(point => point.p));
    const high = Math.max(...data.map(point => point.p));

    const spread = high - low || Math.max(high * 0.01, 1);

    const min = low - spread * 0.12;
    const max = high + spread * 0.12;

    const start = data[0].t;
    const end = data.at(-1).t;

    const coords = data.map(point => ({
      x: pad + (
        (point.t - start) / Math.max(1, end - start)
      ) * (W - pad * 2),

      y: pad + (
        (max - point.p) / (max - min)
      ) * (H - pad * 2)
    }));

    const path = coords.map((point, index) =>
      `${index ? 'L' : 'M'}${point.x.toFixed(1)},${point.y.toFixed(1)}`
    ).join(' ');

    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <path
          d="${path}"
          stroke="#f3b300"
          stroke-width="2"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    `;
  }

  function renderFeatures() {
    if (full) return;

    $('cm-feature-grid').innerHTML = featureIds.map(id => {
      const m = byId.get(id);
      const q = quote.get(id);

      const local = quoteUsable(q)
        ? usdPerDisplayUnit(m, q.usd)
        : null;

      const h = historyCache.get(id + ':30');

      return `
        <a
          href="${escapeHtml(marketLink(id))}"
          class="cm-card"
          aria-label="مشاهده جزئیات ${escapeHtml(m.fa)}"
        >
          <span class="cm-card-top">
            <span class="cm-card-title">
              <span class="cm-card-symbol" dir="ltr">
                ${escapeHtml(m.sym)}
              </span>

              <span class="cm-card-title-name">
                <strong>${escapeHtml(m.fa)}</strong>
                <small>${escapeHtml(m.en)}</small>
              </span>
            </span>

            <span class="cm-card-go" aria-hidden="true">↖</span>
          </span>

          <span class="cm-card-price-label">
            قیمت جهانی
            <em>/ ${UNITFA[m.displayUnit]}</em>
          </span>

          <span class="cm-card-price">
            <span class="cm-card-value" dir="rtl">
              ${local == null ? '—' : precise.format(local)}
            </span>

            ${local != null
              ? '<span class="cm-card-money">دلار</span>'
              : ''}
          </span>

          <span class="cm-card-status">
            <span class="cm-card-status-dot ${
              status(q) === 'تازه' ? 'fresh' : ''
            }"></span>

            ${escapeHtml(ageText(q))}
          </span>

          <span class="cm-card-chart">
            ${h
              ? spark(h.points)
              : '<div class="cm-card-chart-empty">تاریخچه در دسترس نیست</div>'}
          </span>

          <span class="cm-card-foot">
            <span>
              ${h
                ? `${h.points.length} داده · ${onlyDate(h.finalTime)}`
                : 'تاریخچه در دسترس نیست'}
            </span>

            <span>${escapeHtml(sourceName(q?.source))}</span>
          </span>
        </a>
      `;
    }).join('');
  }
    // -------------------------
  // Render List
  // -------------------------

  function renderList() {
    if (!full) return;

    const visible = M.filter(m =>
      (category === 'all' || m.group === category) &&
      (!query ||
        [m.fa, m.en, m.sym]
          .join(' ')
          .toLowerCase()
          .includes(query))
    );

    $('cm-result-count').textContent =
      number.format(visible.length) + ' مورد';

    $('cm-instruments-list').innerHTML = visible.length
      ? visible.map(m => {
          const q = quote.get(m.id);
          const price = quoteUsable(q)
            ? usdPerDisplayUnit(m, q.usd)
            : null;

          return `
            <button
              type="button"
              class="cm-asset${selected === m.id ? ' is-on' : ''}"
              data-id="${m.id}"
              aria-pressed="${selected === m.id}"
            >
              <span class="cm-asset-id">
                <span class="cm-asset-sign">
                  ${escapeHtml(m.sym)}
                </span>

                <span>
                  <strong>${escapeHtml(m.fa)}</strong>
                  <small>${escapeHtml(m.en)}</small>
                </span>
              </span>

              <span class="cm-asset-price">
                <strong>
                  ${price == null ? '—' : precise.format(price)}
                </strong>

                <small>
                  ${price != null
                    ? 'دلار / ' + UNITFA[m.displayUnit]
                    : ageText(q)}
                </small>
              </span>
            </button>
          `;
        }).join('')
      : '<div class="cm-asset-empty">موردی پیدا نشد.</div>';
  }

  // -------------------------
  // Render Selected
  // -------------------------

  function renderSelected() {
    if (!full) return;

    const m = byId.get(selected);
    const q = quote.get(m.id);

    const local = quoteUsable(q)
      ? usdPerDisplayUnit(m, q.usd)
      : null;

    $('cm-selected-fa').textContent = m.fa;

    $('cm-selected-en').textContent =
      `${m.en.toUpperCase()} / ${m.group.toUpperCase()}`;

    $('cm-selected-symbol').textContent = m.sym;

    $('cm-selected-unit').textContent =
      'دلار / ' + UNITFA[m.displayUnit];

    $('cm-selected-price').textContent =
      local == null
        ? '—'
        : precise.format(local) + ' دلار';

    $('cm-selected-status').textContent = status(q);

    $('cm-selected-description').textContent =
      !q
        ? 'قیمت جهانی معتبر دریافت نشده است.'
        : !quoteUsable(q)
          ? 'قیمت موجود قدیمی است و به‌عنوان قیمت فعلی نمایش داده نمی‌شود.'
          : `قیمت جهانی: ${precise.format(q.usd)} دلار / ${UNITFA[m.baseUnit]} · معادل هر ${UNITFA[m.displayUnit]}: ${precise.format(usdPerDisplayUnit(m, q.usd))} دلار · زمان: ${dateTime(q.timestamp)}`;

    $('cm-source-description').textContent =
      q
        ? `${sourceName(q.source)} · ${dateTime(q.timestamp)}`
        : 'هنوز نرخ معتبر دریافت نشده است.';

    $('cm-source-link').href =
      DOCS[q?.source] || DOCS.gold;
  }

  function render() {
    renderFx();
    renderFeatures();
    renderSync();
    renderList();
    renderSelected();

    // بروزرسانی قیمت های مارکیو
    renderMarquee();
}

  // -------------------------
  // Main Chart
  // -------------------------

  function renderLarge(h) {
    const frame = $('cm-graph-frame');
    const note = $('cm-graph-note');

    if (!full) return;

    const points = h.points || [];

    if (points.length < 2) {
      frame.innerHTML = '';
      note.hidden = false;

      note.textContent =
        'سرویس تاریخچه قیمت فعلاً در دسترس نیست.';

      ['cm-min', 'cm-max', 'cm-delta'].forEach(id => {
        $(id).textContent = '—';
      });

      $('cm-chart-label').textContent =
        'تاریخچه در دسترس نیست';

      return;
    }

    note.hidden = true;

    const W = 880;
    const H = 300;

    const pad = {
      l: 75,
      r: 10,
      t: 20,
      b: 35
    };

    const low = Math.min(...points.map(p => p.p));
    const high = Math.max(...points.map(p => p.p));

    const spread = high - low || Math.max(1, high * 0.01);

    const min = low - spread * 0.14;
    const max = high + spread * 0.14;

    const start = points[0].t;
    const end = points.at(-1).t;

    const x = timestamp =>
      pad.l +
      (timestamp - start) / Math.max(1, end - start) *
      (W - pad.l - pad.r);

    const y = value =>
      pad.t +
      (max - value) / (max - min) *
      (H - pad.t - pad.b);

    const coords = points.map(point => ({
      ...point,
      x: x(point.t),
      y: y(point.p)
    }));

    const line = coords.map((point, index) =>
      `${index ? 'L' : 'M'}${point.x.toFixed(1)},${point.y.toFixed(1)}`
    ).join(' ');

    const area =
      line +
      ` L${coords.at(-1).x},${H - pad.b}` +
      ` L${coords[0].x},${H - pad.b} Z`;

    const grid = [0, 0.5, 1].map(position => {
      const value = min + (max - min) * position;
      const cy = y(value);

      return `
        <line
          x1="${pad.l}"
          y1="${cy}"
          x2="${W - pad.r}"
          y2="${cy}"
          stroke="#444036"
          stroke-opacity=".45"
          stroke-dasharray="3 6"
        />

        <text
          x="${pad.l - 10}"
          y="${cy + 4}"
          font-size="10"
          fill="#b8a78c"
          text-anchor="end"
        >
          ${escapeHtml(compact(value))}
        </text>
      `;
    }).join('');

    const dates = [0, 0.33, 0.67, 1].map(position => `
      <text
        x="${pad.l + position * (W - pad.l - pad.r)}"
        y="294"
        font-size="10"
        fill="#968a75"
        text-anchor="middle"
      >
        ${escapeHtml(onlyDate(start + position * (end - start)))}
      </text>
    `).join('');

    frame.innerHTML = `
      <svg
        viewBox="0 0 880 300"
        preserveAspectRatio="none"
        role="img"
        aria-label="نمودار قیمت جهانی"
      >
        <defs>
          <linearGradient
            id="cm-full-gradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0" stop-color="#f3b300" stop-opacity=".2"/>
            <stop offset="1" stop-color="#f3b300" stop-opacity="0"/>
          </linearGradient>
        </defs>

        ${grid}
        ${dates}

        <path d="${area}" fill="url(#cm-full-gradient)"/>

        <path
          d="${line}"
          fill="none"
          stroke="#f3b300"
          stroke-width="2.5"
          stroke-linejoin="round"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    `;

    $('cm-min').textContent = compact(low);
    $('cm-max').textContent = compact(high);

    const change = 100 * (
      points.at(-1).p / points[0].p - 1
    );

    $('cm-delta').textContent =
      (change > 0 ? '+' : '') +
      precise.format(change) +
      '٪';

    $('cm-delta').style.color =
      change > 0
        ? '#74d0ab'
        : change < 0
          ? '#ff9889'
          : '#eee';

    const m = byId.get(selected);

    $('cm-chart-label').textContent =
      `دلار / ${UNITFA[m.displayUnit]} · ${h.source} · تا ${onlyDate(h.finalTime)}`;
  }

  async function loadFullChart() {
    if (!full) return;

    const id = selected;
    const days = range;
    const serial = ++chartSerial;

    $('cm-graph-frame').innerHTML = '';

    $('cm-graph-note').hidden = false;

    $('cm-graph-note').textContent =
      'تاریخچه قیمت فعلاً در دسترس نیست.';

    try {
      const result = await getHistory(id, days);

      if (serial !== chartSerial) return;

      renderLarge(result);
    } catch (error) {
      if (serial === chartSerial) {
        $('cm-graph-note').textContent =
          'دریافت تاریخچه با خطا مواجه شد.';

        console.warn(error);
      }
    }
  }

  async function loadFeatureCharts() {
    if (full) return;

    // سرویس‌های تاریخچه قبلی در دسترس نیستند.
    renderFeatures();
  }

  // -------------------------
  // Events
  // -------------------------

  root.addEventListener('click', event => {
    const chosen = event.target.closest('[data-id]');

    if (chosen) {
      selected = chosen.dataset.id;

      renderList();
      renderSelected();
      loadFullChart();

      return;
    }

    const cat = event.target.closest('[data-category]');

    if (cat) {
      category = cat.dataset.category;

      root.querySelectorAll('[data-category]').forEach(button => {
        const active = button === cat;

        button.classList.toggle('is-on', active);
        button.setAttribute('aria-pressed', String(active));
      });

      renderList();

      return;
    }

    const period = event.target.closest('[data-range]');

    if (period) {
      range = Number(period.dataset.range);

      root.querySelectorAll('[data-range]').forEach(button => {
        const active = button === period;

        button.classList.toggle('is-on', active);
        button.setAttribute('aria-pressed', String(active));
      });

      loadFullChart();
    }
  });

  $('cm-search').addEventListener('input', event => {
    query = String(event.target.value || '')
      .toLowerCase()
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .trim();

    renderList();
  });

  $('cm-refresh-overview').addEventListener(
    'click',
    updatePrices
  );

  $('cm-refresh-full').addEventListener(
    'click',
    updatePrices
  );

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && initialDone) {
      updatePrices();
    }
  });

  setInterval(() => {
    if (!document.hidden) {
      updatePrices();
    }
  }, 2 * 60 * 1000);

  // -------------------------
  // Start
  // -------------------------

  render();

  if (full) {
    loadFullChart();
  } else {
    loadFeatureCharts();
  }

  updatePrices();

})();
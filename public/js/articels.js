document.addEventListener('DOMContentLoaded', () => {

    /* =========================================================
       متغیرهای سراسری برای مدیریت هوشمند فیلتر و جستجو
       ========================================================= */
    let activeFilter = 'all'; // 'all', 'article', 'video'
    let searchQuery = '';
    const searchInput = document.querySelector('.search-input');
    const clearBtn = document.getElementById('clearBtn');
    const dropdown = document.querySelector('.dropdown');
    const tabLinks = document.querySelectorAll('.tab-link');
    const cards = document.querySelectorAll('.article-card');

    /* =========================================================
       تابع هسته‌ای: اعمال همزمان فیلتر تب و جستجو
       ========================================================= */
    function applyFilters() {
        let visibleCount = 0;

        document.querySelectorAll('.article-card').forEach(card => {
            const type = card.getAttribute('data-type');
            const name = (card.getAttribute('data-name') || '').toLowerCase();

            // بررسی تطابق با فیلتر تب
            const matchesType = (activeFilter === 'all') || (activeFilter === type);
            // بررسی تطابق با متن جستجو
            const matchesSearch = (searchQuery === '') || name.includes(searchQuery);

            if (matchesType && matchesSearch) {
                card.style.display = 'block';
                // اگر کارت قبلاً fade-in شده، نیازی به تکرار نیست، اما اگر مخفی بوده، دوباره انیمیشن اجرا می‌شود
                if (!card.classList.contains('fade-in')) {
                    card.classList.add('fade-in');
                }
                visibleCount++;
            } else {
                card.style.display = 'none';
            }
        });

        // مدیریت پیام "موردی یافت نشد"
        let noResultsMsg = document.getElementById('no-results-msg');
        if (!noResultsMsg) {
            noResultsMsg = document.createElement('div');
            noResultsMsg.id = 'no-results-msg';
            noResultsMsg.className = 'no-results';
            noResultsMsg.innerHTML = `
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    <line x1="8" y1="8" x2="14" y2="14"/><line x1="14" y1="8" x2="8" y2="14"/>
                </svg>
                <p>متأسفانه مقاله‌ای با این مشخصات یافت نشد.</p>
            `;
            document.querySelector('.articles-grid').parentNode.appendChild(noResultsMsg);
        }
        noResultsMsg.style.display = visibleCount === 0 ? 'flex' : 'none';
    }

    /* =========================================================
       بخش ۱: مدیریت جستجو و دکمه پاک‌سازی
       ========================================================= */
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            searchQuery = this.value.trim().toLowerCase();
            
            // نمایش/مخفی کردن دکمه ضربدر
            if (clearBtn) {
                if (searchQuery.length > 0) {
                    clearBtn.classList.add('visible');
                } else {
                    clearBtn.classList.remove('visible');
                }
            }
            
            applyFilters();
        });

        // عملکرد دکمه پاک‌سازی
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                searchInput.value = '';
                searchQuery = '';
                clearBtn.classList.remove('visible');
                searchInput.focus();
                applyFilters();
            });
        }
    }

    /* =========================================================
       بخش ۲: مدیریت فیلتر تب‌ها و بستن خودکار منو در موبایل
       ========================================================= */
    tabLinks.forEach(tab => {
        tab.addEventListener('click', function(e) {
            e.preventDefault();

            // ۱. به‌روزرسانی کلاس active
            tabLinks.forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            // ۲. تعیین فیلتر بر اساس متن
            activeFilter = this.dataset.filter;

            // ۳. بستن خودکار منوی کشویی (حل مشکل موبایل)
            if (dropdown) {
                dropdown.classList.remove('dropdown-open');
                // خارج کردن فوکوس از لینک برای جلوگیری از ماندن حالت hover در موبایل
                if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur();
                }
            }

            // ۴. اعمال فیلتر
            applyFilters();
        });
    });

    // باز و بسته کردن منو با کلیک روی دکمه اصلی (مخصوص موبایل)
    const allArticlesBtn = document.getElementById('allArticlesBtn');
    if (allArticlesBtn && dropdown) {
        allArticlesBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('dropdown-open');
        });
    }

    // بستن منو با کلیک در هر جای دیگر صفحه
    document.addEventListener('click', (e) => {
        if (dropdown && !dropdown.contains(e.target)) {
            dropdown.classList.remove('dropdown-open');
        }
    });

    /* =========================================================
       بخش ۳: HERO SECTION (همان کدهای قبلی با بهینه‌سازی جزئی)
       ========================================================= */
    const heroSection = document.getElementById('heroSection');
    if (heroSection) {
        const bgImage = heroSection.querySelector('.hero-bg-image');
        const topoPattern = heroSection.querySelector('.hero-topo-pattern');
        const heroContent = heroSection.querySelector('.hero-content');

        setTimeout(() => heroSection.classList.add('loaded'), 200);

        let ticking = false;
        function updateParallax() {
            const scrollY = window.pageYOffset;
            const heroHeight = heroSection.offsetHeight;
            if (scrollY <= heroHeight) {
                if (bgImage) bgImage.style.transform = `scale(1) translateY(${scrollY * 0.3}px)`;
                if (topoPattern) topoPattern.style.transform = `translateY(${scrollY * 0.15}px)`;
                if (heroContent) {
                    const opacity = 1 - (scrollY / heroHeight) * 1.5;
                    heroContent.style.opacity = Math.max(0, opacity);
                    heroContent.style.transform = `translateY(${scrollY * 0.4}px)`;
                }
            }
            ticking = false;
        }

        window.addEventListener('scroll', () => {
            if (!ticking) { requestAnimationFrame(updateParallax); ticking = true; }
        }, { passive: true });

        let desktopParallaxEnabled = window.innerWidth > 768;
        function handleMouseMove(e) {
            if (!desktopParallaxEnabled || !bgImage || !topoPattern) return;
            const rect = heroSection.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            bgImage.style.transform = `scale(1.05) translate(${x * -15}px, ${y * -10}px)`;
            topoPattern.style.transform = `translate(${x * 8}px, ${y * 5}px)`;
        }
        function resetParallaxTransforms() {
            if (bgImage) bgImage.style.transform = 'scale(1)';
            if (topoPattern) topoPattern.style.transform = 'translate(0, 0)';
        }

        heroSection.addEventListener('mousemove', handleMouseMove);
        heroSection.addEventListener('mouseleave', resetParallaxTransforms);
        window.addEventListener('resize', () => {
            desktopParallaxEnabled = window.innerWidth > 768;
            if (!desktopParallaxEnabled) resetParallaxTransforms();
        });

        function addDynamicTopoLines() {
            if (!topoPattern) return;
            const ns = 'http://www.w3.org/2000/svg';
            for (let i = 0; i < 5; i++) {
                const path = document.createElementNS(ns, 'path');
                const startY = 50 + Math.random() * 500;
                path.setAttribute('d', `M0,${startY} C${200 + Math.random()*400},${startY - 50 + Math.random()*100} ${600 + Math.random()*400},${startY + 20 - Math.random()*60} ${1200 + Math.random()*240},${startY - 20 + Math.random()*80}`);
                path.setAttribute('fill', 'none');
                path.setAttribute('stroke', 'url(#topoGrad)');
                path.setAttribute('stroke-width', (0.4 + Math.random() * 0.8).toFixed(2));
                path.classList.add('topo-line');
                path.style.animationDelay = `${1.5 + i * 0.2}s`;
                topoPattern.appendChild(path);
            }
        }
        addDynamicTopoLines();

        function createGoldParticles() {
            const isSmallScreen = window.innerWidth <= 480;
            const fragment = document.createDocumentFragment();
            for (let i = 0; i < (isSmallScreen ? 8 : 15); i++) {
                const particle = document.createElement('div');
                particle.className = 'gold-particle';
                particle.style.cssText = `position: absolute; width: ${1 + Math.random() * 2}px; height: ${1 + Math.random() * 2}px; background: rgba(212, 160, 23, ${0.1 + Math.random() * 0.3}); border-radius: 50%; top: ${Math.random() * 100}%; left: ${Math.random() * 100}%; z-index: 5; pointer-events: none; animation: goldFloat ${3 + Math.random() * 4}s ease-in-out infinite alternate; animation-delay: ${Math.random() * 3}s;`;
                fragment.appendChild(particle);
            }
            heroSection.appendChild(fragment);
            if (!document.getElementById('goldParticleStyle')) {
                const style = document.createElement('style');
                style.id = 'goldParticleStyle';
                style.textContent = `@keyframes goldFloat { 0% { transform: translate(0, 0) scale(1); opacity: 0.3; } 50% { transform: translate(15px, -20px) scale(1.5); opacity: 0.6; } 100% { transform: translate(-10px, 10px) scale(0.8); opacity: 0.2; } }`;
                document.head.appendChild(style);
            }
        }
        createGoldParticles();

        const heroObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => { if (entry.isIntersecting) heroSection.classList.add('loaded'); });
        }, { threshold: 0.1 });
        heroObserver.observe(heroSection);
    }

    /* =========================================================
       بخش ۴: ARTICLE CARDS ANIMATION & LAZY LOAD
       ========================================================= */
    if (cards.length) {
        const fadeObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const domIndex = Array.prototype.indexOf.call(cards, entry.target);
                    setTimeout(() => entry.target.classList.add('fade-in'), domIndex * 120);
                    fadeObserver.unobserve(entry.target);
                }
            });
        }, { root: null, rootMargin: '0px 0px -40px 0px', threshold: 0.15 });
        cards.forEach(card => fadeObserver.observe(card));

        const images = document.querySelectorAll('.card-image');
        const imgObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    const revealImage = () => {
                        img.style.transition = 'opacity 0.6s ease';
                        img.style.opacity = '1';
                    };
                    if (img.complete && img.naturalWidth !== 0) revealImage();
                    else img.addEventListener('load', revealImage, { once: true });
                    imgObserver.unobserve(img);
                }
            });
        }, { threshold: 0.1 });
        images.forEach(img => imgObserver.observe(img));
    }

    console.log('✅ تمام ماژول‌های صفحه مقالات با موفقیت بارگذاری شدند.');
});




"use strict";

/* =========================================
   تنظیمات و متغیرها
========================================= */

let allContent = [];
let activeFilter = "all";
let searchText = "";

const articlesGrid = document.getElementById("articlesGrid");
const searchInput = document.getElementById("searchInput");
const clearBtn = document.getElementById("clearBtn");
const allArticlesBtn = document.getElementById("allArticlesBtn");
const activeFilterText = document.getElementById("activeFilterText");


/* =========================================
   ابزارهای کمکی
========================================= */

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function getId(item) {
    return item._id || item.id || "";
}

function getArticleImage(image) {
    if (!image) return "/images/Asset 1.png";

    if (
        image.startsWith("http://") ||
        image.startsWith("https://") ||
        image.startsWith("/")
    ) {
        return image;
    }

    return "/images/" + encodeURIComponent(image);
}

function getPDFUrl(pdf) {

    const file =
        pdf.pdfUrl ||
        pdf.file ||
        pdf.filename ||
        pdf.pdf ||
        pdf.url ||
        "";

    if (!file) return "";

    const value = String(file);

    if (
        value.startsWith("http://") ||
        value.startsWith("https://") ||
        value.startsWith("/")
    ) {
        return value;
    }

    return "/pdfs/" + encodeURIComponent(value);
}

function normalizeDate(value) {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("fa-IR");
}


/* =========================================
   دریافت مقالات
========================================= */

async function fetchArticles() {

    const response = await fetch("/api/articels");

    if (!response.ok) {
        throw new Error("دریافت مقالات ناموفق بود");
    }

    const data = await response.json();

    if (Array.isArray(data)) return data;

    if (Array.isArray(data.articles)) return data.articles;

    if (Array.isArray(data.articels)) return data.articels;

    return [];
}


/* =========================================
   دریافت PDFها
========================================= */

async function fetchPDFs() {

    const token = localStorage.getItem("accessToken");

    const response = await fetch("/api/articels/pdf", {
        headers: token ? {
            "Authorization": `Bearer ${token}`
        } : {}
    });

    if (!response.ok) {
        throw new Error("دریافت فایل‌های PDF ناموفق بود");
    }

    const data = await response.json();

    if (Array.isArray(data)) return data;

    if (Array.isArray(data.pdfs)) return data.pdfs;

    return [];
}


/* =========================================
   ساخت کارت مقاله و ویدیو
========================================= */

function createArticleCard(article) {

    const isVideo = !!article.video;

    const card = document.createElement("article");

    card.className = "article-card";

    card.dataset.type = isVideo ? "video" : "article";

    card.dataset.id = getId(article);

    card.dataset.name = article.title || "";

    const imageUrl = getArticleImage(article.image);

    const title = article.title || "بدون عنوان";

    const description = article.information || "";

    const date = normalizeDate(article.date || article.createdAt);

    card.innerHTML = `

        <div class="card-image-wrapper ${isVideo ? "video-cover" : ""}">

            <img
                src="${escapeHtml(imageUrl)}"
                class="card-image"
                alt="${escapeHtml(title)}"
                loading="lazy"
            >

            ${
                isVideo
                ? `
                    <div class="video-play-overlay">
                        <div class="video-play-button">
                            <i class="fas fa-play"></i>
                        </div>
                    </div>
                `
                : ""
            }

        </div>

        <div class="card-content">

            <time class="card-date">
                ${escapeHtml(date)}
            </time>

            <h3 class="card-title">
                ${escapeHtml(title)}
            </h3>

            <p class="card-description">
                ${escapeHtml(description)}
            </p>

            <div class="article-views">

                <i class="bi bi-eye"></i>

                <span>${escapeHtml(article.views || 0)}</span>

                <small>بازدید</small>

            </div>

            <button
                type="button"
                class="article-detail-btn"
                data-action="open-article"
            >
                مشاهده جزئیات
            </button>

        </div>
    `;

    // باز کردن ویدیو
    if (isVideo) {

        card.querySelector(".video-cover")
            .addEventListener("click", function () {

                openVideoModal(article);

            });

    }

    // رفتن به صفحه مقاله
    card.querySelector("[data-action='open-article']")
        .addEventListener("click", function (event) {

            event.stopPropagation();

            openArticle(article);

        });

    return card;
}


/* =========================================
   ساخت کارت PDF
========================================= */

function createPDFCard(pdf) {

    const card = document.createElement("article");

    card.className = "article-card pdf-card";

    card.dataset.type = "pdf";

    card.dataset.id = getId(pdf);

    const title =
        pdf.title ||
        pdf.name ||
        pdf.filename ||
        "فایل PDF";

    const description =
        pdf.description ||
        pdf.information ||
        pdf.desc ||
        "برای مطالعه این فایل روی دکمه زیر کلیک کنید.";

    const date = normalizeDate(pdf.date || pdf.createdAt);

    const pdfUrl = getPDFUrl(pdf);

    card.innerHTML = `

        <div class="card-image-wrapper pdf-cover">

            <div class="pdf-icon">

                <i class="bi bi-file-earmark-pdf-fill"></i>

                <span>PDF</span>

            </div>

        </div>

        <div class="card-content">

            <time class="card-date">
                ${escapeHtml(date)}
            </time>

            <h3 class="card-title">
                ${escapeHtml(title)}
            </h3>

            <p class="card-description">
                ${escapeHtml(description)}
            </p>

            ${
                pdfUrl
                ? `
                    <a
                        href="${escapeHtml(pdfUrl)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="article-detail-btn pdf-open-btn"
                    >
                        مشاهده فایل PDF

                        <i class="bi bi-box-arrow-up-left"></i>
                    </a>
                `
                : `
                    <span class="article-detail-btn">
                        فایل در دسترس نیست
                    </span>
                `
            }

        </div>
    `;

    return card;
}


/* =========================================
   دریافت و نمایش همه محتواها
========================================= */

async function loadArticles() {

    if (!articlesGrid) {
        console.error("articlesGrid پیدا نشد");
        return;
    }

    articlesGrid.innerHTML = `
        <p class="content-loading">در حال دریافت محتوا...</p>
    `;

    const [articlesResult, pdfResult] = await Promise.allSettled([
        fetchArticles(),
        fetchPDFs()
    ]);

    const articles = articlesResult.status === "fulfilled"
        ? articlesResult.value
        : [];

    const pdfs = pdfResult.status === "fulfilled"
        ? pdfResult.value
        : [];

    if (articlesResult.status === "rejected") {
        console.error("Articles Error:", articlesResult.reason);
    }

    if (pdfResult.status === "rejected") {
        console.error("PDF Error:", pdfResult.reason);
    }

    allContent = [
        ...articles.map(item => ({
            type: item.video ? "video" : "article",
            data: item
        })),

        ...pdfs.map(item => ({
            type: "pdf",
            data: item
        }))
    ];

    renderContent();

    document.dispatchEvent(new Event("articlesLoaded"));
    document.dispatchEvent(new Event("pdfsLoaded"));

    console.log("Articles:", articles.length);
    console.log("PDFs:", pdfs.length);
}


/* =========================================
   نمایش و فیلتر محتوا
========================================= */

function renderContent() {

    if (!articlesGrid) return;

    articlesGrid.innerHTML = "";

    const filteredContent = allContent.filter(item => {

        const data = item.data;

        const matchesFilter =
            activeFilter === "all" ||
            item.type === activeFilter;

        const searchableText = [
            data.title,
            data.name,
            data.information,
            data.description,
            data.desc
        ].join(" ").toLowerCase();

        const matchesSearch =
            searchableText.includes(searchText.toLowerCase());

        return matchesFilter && matchesSearch;

    });

    if (filteredContent.length === 0) {

        articlesGrid.innerHTML = `
            <div class="articles-empty">
                <i class="bi bi-search"></i>
                <p>محتوایی برای نمایش پیدا نشد.</p>
            </div>
        `;

        return;
    }

    filteredContent.forEach((item, index) => {

        let card;

        if (item.type === "pdf") {
            card = createPDFCard(item.data);
        } else {
            card = createArticleCard(item.data);
        }

        articlesGrid.appendChild(card);

        setTimeout(() => {
            card.classList.add("fade-in");
        }, index * 80);

    });

}


/* =========================================
   فیلتر دسته‌بندی
========================================= */

document.querySelectorAll(".tab-link[data-filter]")
    .forEach(link => {

        link.addEventListener("click", function (event) {

            event.preventDefault();

            document.querySelectorAll(".tab-link")
                .forEach(item => item.classList.remove("active"));

            this.classList.add("active");

            activeFilter = this.dataset.filter;

            if (activeFilterText) {
                activeFilterText.textContent = this.textContent.trim();
            }

            renderContent();

        });

    });


/* =========================================
   جستجو
========================================= */

if (searchInput) {

    searchInput.addEventListener("input", function () {

        searchText = this.value.trim();

        renderContent();

    });

}


/* =========================================
   پاک کردن جستجو
========================================= */

if (clearBtn) {

    clearBtn.addEventListener("click", function () {

        if (searchInput) {
            searchInput.value = "";
        }

        searchText = "";

        renderContent();

    });

}


/* =========================================
   باز کردن صفحه مقاله
========================================= */

async function openArticle(article) {

    const id = getId(article);

    if (!id) {
        console.error("شناسه مقاله پیدا نشد");
        return;
    }

    const token = localStorage.getItem("accessToken");

    try {

        await fetch(`/api/articels/view/${encodeURIComponent(id)}`, {
            method: "POST",
            headers: token ? {
                "Authorization": `Bearer ${token}`
            } : {}
        });

    } catch (error) {

        console.error("ثبت بازدید ناموفق بود:", error);

    }

    window.location.href =
        `/cafemadan/k4559677-9988-48ef-a606-606060606060/magale?id=${encodeURIComponent(id)}`;

}


/* =========================================
   باز کردن مودال ویدیو
========================================= */

function openVideoModal(article) {

    const modal = document.getElementById("videoModal");
    const video = document.getElementById("modalVideo");

    if (!modal || !video) {
        console.error("مودال یا ویدیو پیدا نشد");
        return;
    }

    const source = video.querySelector("source");

    const title = document.getElementById("videoTitle");
    const description = document.getElementById("videoDesc");

    if (title) {
        title.textContent = article.title || "";
    }

    if (description) {
        description.textContent = article.information || "";
    }

    let videoUrl = article.video;

    if (
        !videoUrl.startsWith("http://") &&
        !videoUrl.startsWith("https://") &&
        !videoUrl.startsWith("/")
    ) {
        videoUrl = "/videos/" + encodeURIComponent(videoUrl);
    }

    source.src = videoUrl;

    video.load();

    modal.style.display = "flex";

    document.body.classList.add("modal-open");

    video.play().catch(error => {
        console.warn("پخش خودکار ویدیو انجام نشد:", error);
    });

}


/* =========================================
   بستن مودال ویدیو
========================================= */

function closeVideoModal() {

    const modal = document.getElementById("videoModal");
    const video = document.getElementById("modalVideo");

    if (!modal || !video) return;

    video.pause();

    video.currentTime = 0;

    modal.style.display = "none";

    document.body.classList.remove("modal-open");

}


/* =========================================
   رویدادهای مودال
========================================= */

document.querySelector(".close-modal")
    ?.addEventListener("click", closeVideoModal);

document.getElementById("videoModal")
    ?.addEventListener("click", function (event) {

        if (event.target === this) {
            closeVideoModal();
        }

    });


/* =========================================
   شروع برنامه
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    loadArticles();

});

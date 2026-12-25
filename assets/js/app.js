/* ==========================================================================
   المسلم — مكتبة إسلامية رقمية
   تطبيق واحد خفيف بلا اعتماديات خارجية، يعمل على GitHub Pages وعلى القرص المحلي.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const app = $("#app");
  const modalRoot = $("#modalRoot");
  const modalTitle = $("#modalTitle");
  const modalBody = $("#modalBody");
  const toastEl = $("#toast");
  const header = $("#siteHeader");
  const mainNav = $("#mainNav");

  const LS = {
    get(key, fallback = null) {
      try {
        const v = localStorage.getItem("almuslim:" + key);
        return v === null ? fallback : JSON.parse(v);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem("almuslim:" + key, JSON.stringify(value));
      } catch {}
    },
  };

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const arNum = (n) => {
    try {
      return Number(n).toLocaleString("ar-EG");
    } catch {
      return String(n);
    }
  };

  const fmtSize = (bytes) => {
    const n = Number(bytes) || 0;
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)} غ.ب`;
    if (n >= 1 << 20) return `${(n / (1 << 20)).toFixed(1)} م.ب`;
    if (n >= 1 << 10) return `${Math.round(n / (1 << 10))} ك.ب`;
    return `${n} بايت`;
  };

  const norm = (text) =>
    String(text ?? "")
      .replace(/و[\u0670]/g, "ا")
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/[ىئ]/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  const debounce = (fn, ms = 200) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  };

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4V4z"/>',
    bookmarkFilled: '<path d="M6 4h12v17l-6-4-6 4V4z" fill="currentColor"/>',
    bookOpen: '<path d="M2 5.5A2.5 2.5 0 014.5 3H11v17H4.5A2.5 2.5 0 012 17.5v-12zM22 5.5A2.5 2.5 0 0019.5 3H13v17h6.5A2.5 2.5 0 0022 17.5v-12z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 016.5 17H20V4H6.5A2.5 2.5 0 004 6.5v13zM4 19.5A2.5 2.5 0 006.5 22H20"/>',
    scroll: '<path d="M8 3h10a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V7"/><path d="M8 3a3 3 0 00-3 3v11"/><path d="M10 8h6M10 12h6M10 16h4"/>',
    library: '<path d="M4 19V5a2 2 0 012-2h2a2 2 0 012 2v14M10 19V5a2 2 0 012-2h2a2 2 0 012 2v14M16 19V7a2 2 0 012-2h0a2 2 0 012 2v12"/><path d="M2 19h20"/>',
    microphone: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0014 0M12 17v5M8 22h8"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18"/>',
    fileText: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
    headphones: '<path d="M4 14v-2a8 8 0 0116 0v2"/><rect x="2" y="14" width="4" height="6" rx="1.5"/><rect x="18" y="14" width="4" height="6" rx="1.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5M3 17l9 5 9-5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M10 6H5a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    chevronRight: '<path d="M9 6l6 6-6 6"/>',
    chevronLeft: '<path d="M15 6l-6 6 6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    quote: '<path d="M10 11H6a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2v6a4 4 0 01-4 4M20 11h-4a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2v6a4 4 0 01-4 4"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a2 2 0 002 2h10a2 2 0 002-2V9M10 13h4"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  };

  const icon = (name, size = 18, extraClass = "") =>
    `<svg class="${extraClass}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  const VIEW_LABEL = { home: "الرئيسية", quran: "القرآن الكريم", hadith: "الحديث", library: "المكتبة", khutbah: "خطب الجمعة", sources: "المصادر والتراخيص" };

  /* --------------------------- Toast & clipboard --------------------------- */
  let toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("تم النسخ إلى الحافظة");
      return true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        toast(ok ? "تم النسخ إلى الحافظة" : "تعذّر النسخ");
        return ok;
      } catch {
        toast("تعذّر النسخ من المتصفح");
        return false;
      }
    }
  }

  /* ------------------------------- Modal -------------------------------- */
  let lastFocused = null;
  function openModal(title, html) {
    lastFocused = document.activeElement;
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalRoot.hidden = false;
    document.body.classList.add("modal-open");
    $(".modal-close", modalRoot).focus();
  }
  function closeModal() {
    if (modalRoot.hidden) return;
    modalRoot.hidden = true;
    modalBody.innerHTML = "";
    modalBody.onclick = null;
    document.body.classList.remove("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }
  modalRoot.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalRoot.hidden) closeModal();
  });

  /* ------------------------------ Data loader ------------------------------ */
  const scriptPromises = {};
  function loadScript(file, varName) {
    if (window[varName]) return Promise.resolve(window[varName]);
    if (!scriptPromises[file]) {
      scriptPromises[file] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = file;
        s.async = true;
        s.onload = () => {
          if (window[varName]) resolve(window[varName]);
          else reject(new Error("data missing: " + varName));
        };
        s.onerror = () => {
          delete scriptPromises[file];
          reject(new Error("failed to load " + file));
        };
        document.head.appendChild(s);
      });
    }
    return scriptPromises[file];
  }

  const loadingBlock = (text = "جارٍ التحميل…") => `
    <section class="view-loading">
      <div class="spinner" aria-hidden="true"></div>
      <p>${esc(text)}</p>
    </section>`;

  const errorBlock = (text) => `
    <div class="empty-state" style="margin-top:40px">
      ${icon("info", 36)}
      <h3>تعذّر فتح القسم</h3>
      <p>${esc(text)}</p>
      <p style="margin-top:12px"><a class="btn btn-soft" href="#/">العودة للرئيسية</a></p>
    </div>`;

  /* ------------------------------ Bookmarks ------------------------------ */
  const bookmarkStore = {
    get(kind) {
      const arr = LS.get("bookmarks:" + kind, []);
      return new Set(Array.isArray(arr) ? arr : []);
    },
    save(kind, set) {
      LS.set("bookmarks:" + kind, Array.from(set));
    },
    toggle(kind, key) {
      const set = this.get(kind);
      if (set.has(key)) set.delete(key);
      else set.add(key);
      this.save(kind, set);
      return set.has(key);
    },
  };

  /* -------------------------------- Theme -------------------------------- */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0b1512" : "#0f4c3f");
    const btn = $("#themeToggle");
    if (btn) {
      btn.setAttribute("aria-label", theme === "dark" ? "تبديل المظهر النهاري" : "تبديل المظهر الليلي");
      btn.setAttribute("title", theme === "dark" ? "المظهر النهاري" : "المظهر الليلي");
    }
  }

  /* ======================================================================== */
  /*                                  HOME                                    */
  /* ======================================================================== */
  async function renderHome(token) {
    app.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <span class="hero-badge"><span class="dot"></span><span id="heroDate">مكتبة إسلامية رقمية</span></span>
          <h1>المُسلِم<span class="accent">معرفةٌ تُحفَظ، وهدىً <em>يُقرأ</em></span></h1>
          <p class="hero-lead">مكتبة عربية هادئة تجمع القرآن الكريم كاملًا بالرسم العثماني، وموسوعة الحديث النبوي، وكتبًا ومخطوطات نادرة محفوظة من الضياع، في تجربة واحدة تعمل دون إنترنت.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/quran">${icon("bookOpen", 18)} اقرأ القرآن الكريم</a>
            <a class="btn" href="#/library">${icon("library", 18)} تصفّح المكتبة</a>
          </div>
          <div class="hero-stats" aria-label="إحصاءات المكتبة">
            <div class="hero-stat"><strong data-stat="ayahCount">٦٬٢٣٦</strong><span>آية كريمة</span></div>
            <div class="hero-stat"><strong data-stat="hadithCount">٣٬٥٧٤</strong><span>حديثًا مشروحًا</span></div>
            <div class="hero-stat"><strong data-stat="collectionCount">٣٥</strong><span>كتابًا ومجموعة</span></div>
            <div class="hero-stat"><strong data-stat="fileCount">٨٦٠</strong><span>ملفًا في المكتبة</span></div>
          </div>
        </div>
        <div class="hero-art">
          <div class="hero-float f1">
            <span class="f-icon">${icon("bookOpen", 16)}</span>
            <span><strong>١١٤ سورة</strong>بالرسم العثماني</span>
          </div>
          <div class="hero-float f2">
            <span class="f-icon">${icon("scroll", 16)}</span>
            <span><strong>٣٬٥٧٤ حديثًا</strong>مع التخريج والشرح</span>
          </div>
          <div class="arch">
            <div class="arch-inner">
              <span class="arch-label">آية اليوم</span>
              <p class="arch-verse" id="dailyAyahText">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</p>
              <span class="arch-ref" id="dailyAyahRef"></span>
              <button class="arch-copy" id="dailyAyahCopy" type="button">${icon("copy", 14)} نسخ الآية</button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="exploreTitle">
        <div class="section-head">
          <div>
            <p class="eyebrow">أقسام المكتبة</p>
            <h2 id="exploreTitle">ابدأ من حيث تحب</h2>
            <p>أربعة أبواب تجمع لك زبدة المحتوى، بترتيب مريح وبحث فوري يعمل محليًا.</p>
          </div>
        </div>
        <div class="feature-grid">
          <article class="card feature-card">
            <span class="feature-icon">${icon("bookOpen", 23)}</span>
            <h3>القرآن الكريم</h3>
            <p>المصحف كاملًا بالرسم العثماني، مع خمس ترجمات لمعاني القرآن، والبحث في الآيات، وحفظ مواضعك المفضلة.</p>
            <div class="feature-foot"><span>١١٤ سورة · ٦٬٢٣٦ آية</span><a href="#/quran">رابط القراءة ${icon("chevronLeft", 14)}</a></div>
          </article>
          <article class="card feature-card gold">
            <span class="feature-icon">${icon("scroll", 23)}</span>
            <h3>الموسوعة الحديثية</h3>
            <p>٣٬٥٧٤ حديثًا فريدًا بالعربية مع الدرجة والتخريج والشرح وفوائد الحديث، مصنّفة بالأبواب وقابلة للبحث.</p>
            <div class="feature-foot"><span>٧ أبواب رئيسية</span><a href="#/hadith">تصفّح الأحاديث ${icon("chevronLeft", 14)}</a></div>
          </article>
          <article class="card feature-card">
            <span class="feature-icon">${icon("library", 23)}</span>
            <h3>مكتبة الكتب</h3>
            <p>تفاسير وكتب حديث وفقه وسيرة وخطب، مع مخطوطات نادرة وكتب إنجليزية عامة الملك، وروابط موثقة لمصادرها.</p>
            <div class="feature-foot"><span>+٤٠ كتابًا ومجموعة</span><a href="#/library">دخول المكتبة ${icon("chevronLeft", 14)}</a></div>
          </article>
          <article class="card feature-card gold">
            <span class="feature-icon">${icon("headphones", 23)}</span>
            <h3>خطب الجمعة</h3>
            <p>أرشيف خطب الحرمين الشريفين الصوتية، وخطب الحرم المدني المكتوبة، مرتّبة بالتواريخ والأئمة.</p>
            <div class="feature-foot"><span>٢٤ خطبة صوتية</span><a href="#/khutbah">تصفّح الخطب ${icon("chevronLeft", 14)}</a></div>
          </article>
        </div>
      </section>

      <section aria-labelledby="dailyTitle">
        <div class="section-head">
          <div>
            <p class="eyebrow">من كنوز المكتبة</p>
            <h2 id="dailyTitle">زاد اليوم</h2>
          </div>
          <a class="section-link" href="#/hadith">المزيد من الأحاديث ${icon("chevronLeft", 14)}</a>
        </div>
        <div class="daily-grid">
          <article class="card hadith-daily">
            <span class="quote-mark" aria-hidden="true">”</span>
            <blockquote id="dailyHadithText">جارٍ اختيار حديث اليوم…</blockquote>
            <div class="h-meta" id="dailyHadithMeta"></div>
            <div class="h-actions">
              <button class="btn btn-primary btn-sm" id="dailyHadithOpen" type="button">${icon("bookOpen", 15)} اقرأ الشرح والتخريج</button>
              <button class="btn btn-sm" id="dailyHadithCopy" type="button">${icon("copy", 15)} نسخ</button>
            </div>
          </article>
          <article class="card purpose-card">
            <div class="section-head" style="margin:0 0 4px">
              <div>
                <p class="eyebrow">لماذا المسلم؟</p>
                <h2 style="font-size:27px">حفظٌ وإسناد</h2>
              </div>
            </div>
            <ul class="purpose-list">
              <li><span class="p-icon">${icon("shield", 17)}</span><span><strong>حفظ ما قد يضيع</strong>مخطوطات نادرة وطبعات عمرها قرون، مع بصمات SHA-256 لكل ملف للتحقق من سلامته.</span></li>
              <li><span class="p-icon">${icon("layers", 17)}</span><span><strong>إسناد واضح</strong>لكل كتاب مصدره، ولكل نص أصله؛ ولا ننسب شيئًا لغير أهله.</span></li>
              <li><span class="p-icon">${icon("bookOpen", 17)}</span><span><strong>قراءة مريحة</strong>خط عربي أصيل، ألوان هادئة، ووضع ليلي، وبحث فوري دون اتصال.</span></li>
            </ul>
            <div class="p-foot">
              <a class="btn btn-soft btn-sm" href="#/sources">${icon("info", 15)} المصادر والتراخيص</a>
              <a class="btn btn-sm" href="data/manifest.csv" download>${icon("download", 15)} فهرس المكتبة</a>
            </div>
          </article>
        </div>
      </section>`;

    const daily = await loadScript("data/daily.js", "ALMUSLIM_DAILY").catch(() => null);
    if (token !== routeSeq || !daily) return;

    // date
    const dateEl = $("#heroDate");
    if (dateEl) {
      try {
        const now = new Date();
        const hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(now);
        dateEl.textContent = hijri;
      } catch {
        dateEl.textContent = "مكتبة إسلامية رقمية";
      }
    }

    // stats
    $$("[data-stat]").forEach((el) => {
      const key = el.dataset.stat;
      if (daily.stats && daily.stats[key] !== undefined) {
        el.textContent = key === "fileCount" || key === "hadithCount" || key === "ayahCount" || key === "collectionCount" ? arNum(daily.stats[key]) : String(daily.stats[key]);
      }
    });

    // daily pick deterministic by day
    const doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    const ayah = daily.ayahs && daily.ayahs.length ? daily.ayahs[doy % daily.ayahs.length] : null;
    const hadith = daily.hadiths && daily.hadiths.length ? daily.hadiths[doy % daily.hadiths.length] : null;

    if (ayah) {
      const textEl = $("#dailyAyahText");
      const refEl = $("#dailyAyahRef");
      if (textEl) {
        textEl.textContent = ayah.text;
        textEl.style.fontSize = ayah.text.length > 120 ? "22px" : ayah.text.length > 85 ? "26px" : "";
      }
      if (refEl) refEl.textContent = `سورة ${ayah.surah} · الآية ${ayah.ref.split(":")[1]}`;
      const copyBtn = $("#dailyAyahCopy");
      if (copyBtn) copyBtn.addEventListener("click", () => copyText(`﴿ ${ayah.text} ﴾\nسورة ${ayah.surah} — الآية ${ayah.ref.split(":")[1]}`));
    }

    if (hadith) {
      const textEl = $("#dailyHadithText");
      const metaEl = $("#dailyHadithMeta");
      if (textEl) textEl.textContent = hadith.text;
      if (metaEl) {
        metaEl.innerHTML = `
          <span class="badge badge-green">${esc(hadith.grade || "حديث")}</span>
          <span class="badge badge-brand">${esc(hadith.category || "")}</span>`;
      }
      const openBtn = $("#dailyHadithOpen");
      if (openBtn)
        openBtn.addEventListener("click", () => {
          sessionStorage.setItem("almuslim_open_hadith", hadith.id);
          navigate("#/hadith");
        });
      const copyBtn = $("#dailyHadithCopy");
      if (copyBtn) copyBtn.addEventListener("click", () => copyText(hadith.text));
    }
  }

  /* ======================================================================== */
  /*                                  QURAN                                   */
  /* ======================================================================== */
  const TRANSLATION_META = [
    { id: "19", short: "English — Pickthall" },
    { id: "234", short: "اردو — جالندھری" },
    { id: "136", short: "Français — Montada" },
    { id: "134", short: "Indonesia — KFSH" },
    { id: "83", short: "Español — Isa García" },
  ];

  async function renderQuran(token, parts) {
    const lastSurah = LS.get("lastSurah", 1);
    let chapterId = Math.min(114, Math.max(1, parseInt(parts[1], 10) || Number(lastSurah) || 1));
    let verseTarget = parseInt(parts[2], 10) || null;
    const searchHash = parts[1] === "search";

    app.innerHTML = loadingBlock("جارٍ فتح المصحف الشريف…");
    let data;
    try {
      data = await loadScript("data/quran.js", "ALMUSLIM_QURAN");
    } catch {
      if (token === routeSeq) app.innerHTML = errorBlock("تعذّر تحميل ملف القرآن الكريم.");
      return;
    }
    if (token !== routeSeq) return;

    let currentChapter = data.chapters.find((c) => c.id === chapterId) || data.chapters[0];
    let translationId = LS.get("translation", "");
    let quranFont = Number(LS.get("quranFont", 30)) || 30;
    let sidebarFilter = "";
    let readerSearchQuery = "";
    const bookmarks = bookmarkStore.get("ayah");
    let lastSearchResults = [];

    document.documentElement.style.setProperty("--quran-size", quranFont + "px");

    const verseLookup = new Map();
    for (const c of data.chapters) {
      for (const v of c.verses) {
        verseLookup.set(v.n, { chapter: c, verse: v });
      }
    }

    app.innerHTML = `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <p class="eyebrow">المصحف الشريف</p>
            <h1>القرآن الكريم</h1>
            <p>نص القرآن الكريم كاملًا بالرسم العثماني، مع إمكانية القراءة بأحجام مختلفة، والبحث في الآيات، والاطلاع على ترجمات مختارة لمعاني القرآن.</p>
          </div>
          <div class="head-aside">
            <button class="btn btn-soft" id="quranBookmarksBtn" type="button">${icon("bookmark", 16)} المحفوظات <span class="badge badge-gold" id="quranBookmarksCount">٠</span></button>
          </div>
        </div>
        <div class="quran-layout">
          <aside class="card surah-sidebar" aria-label="قائمة سور القرآن">
            <div class="sidebar-search">
              ${icon("search", 17)}
              <input type="search" id="surahFilter" placeholder="ابحث عن سورة…" aria-label="البحث عن سورة" autocomplete="off">
            </div>
            <div class="sidebar-label"><span>السور</span><span>١١٤ سورة</span></div>
            <div class="surah-list" id="surahList"></div>
          </aside>
          <section class="card reader-card" aria-live="polite">
            <div id="readerTop"></div>
            <div id="readerNormal"></div>
            <div id="readerSearchPanel" class="quran-search-panel is-hidden"></div>
          </section>
        </div>
      </div>`;

    const surahListEl = $("#surahList");
    const readerTop = $("#readerTop");
    const readerNormal = $("#readerNormal");
    const searchPanel = $("#readerSearchPanel");
    const bookmarksCountEl = $("#quranBookmarksCount");

    function updateBookmarksCount() {
      if (bookmarksCountEl) bookmarksCountEl.textContent = arNum(bookmarks.size);
    }

    function renderSidebar() {
      const f = norm(sidebarFilter);
      const list = data.chapters.filter((c) => !f || norm(c.name).includes(f) || norm(c.name_en).includes(f));
      surahListEl.innerHTML = list.length
        ? list
            .map(
              (c) => `
          <button class="surah-item ${c.id === currentChapter.id ? "active" : ""}" type="button" data-surah="${c.id}">
            <span class="surah-num">${arNum(c.id)}</span>
            <span class="s-name">${esc(c.name)}</span>
            <span class="s-meta">${arNum(c.count)} آية</span>
          </button>`
            )
            .join("")
        : `<p class="muted small" style="padding:12px 8px">لا توجد سورة بهذا الاسم</p>`;
    }

    function translationOptions() {
      return `<option value="">بدون ترجمة</option>${TRANSLATION_META.map((t) => `<option value="${t.id}" ${String(translationId) === String(t.id) ? "selected" : ""}>${esc(t.short)}</option>`).join("")}`;
    }

    function renderReader() {
      const c = currentChapter;
      const place = c.place === "makkah" ? "مكية" : "مدنية";
      searchPanel.classList.add("is-hidden");
      readerNormal.classList.remove("is-hidden");
      readerTop.innerHTML = `
        <div class="reader-top">
          <div class="reader-title-row">
            <div>
              <h2 class="reader-surah-name">سورة ${esc(c.name)}</h2>
              <div class="reader-meta">
                <span class="badge badge-brand">${icon("bookOpen", 13)} ${place}</span>
                <span class="badge badge-muted">${arNum(c.count)} آية</span>
                <span class="badge badge-muted">ترتيبها ${arNum(c.id)}</span>
                <span class="badge badge-gold">${esc(c.name_en)}</span>
              </div>
            </div>
            <div class="reader-controls">
              <select id="translationSelect" aria-label="اختيار ترجمة معاني القرآن">${translationOptions()}</select>
              <div class="font-controls" aria-label="تكبير وتصغير خط المصحف">
                <button type="button" id="fontMinus" aria-label="تصغير الخط">ـ</button>
                <span id="fontValue">${arNum(quranFont)}</span>
                <button type="button" id="fontPlus" aria-label="تكبير الخط">+</button>
              </div>
            </div>
          </div>
          <div class="reader-search-row">
            <div class="reader-search">
              ${icon("search", 17)}
              <input type="search" id="quranSearch" placeholder="ابحث في آيات القرآن الكريم…" aria-label="البحث في آيات القرآن" autocomplete="off" value="${esc(readerSearchQuery)}">
            </div>
            <button class="btn btn-sm" id="quranSearchClear" type="button" ${readerSearchQuery ? "" : "hidden"}>مسح البحث</button>
          </div>
        </div>`;
      readerNormal.innerHTML = `
        ${c.bismillah ? `<div class="bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ<small>بسم الله الرحمن الرحيم</small></div>` : ""}
        <div class="verses" id="verses">
          ${c.verses
            .map((v) => {
              const key = v.n;
              const marked = bookmarks.has(key);
              const ayahNo = v.n.split(":")[1];
              return `<div class="ayah" id="ayah-${v.n.replace(":", "-")}" data-ayah="${v.n}">
                <span class="ayah-num" aria-label="الآية ${ayahNo}">${arNum(ayahNo)}</span>
                <div class="ayah-content">
                  <p class="ayah-text">${esc(v.t)}</p>
                  <div class="ayah-actions">
                    <button type="button" data-copy-ayah="${v.n}">${icon("copy", 13)} نسخ</button>
                    <button type="button" class="${marked ? "bookmarked" : ""}" data-bookmark-ayah="${v.n}">${icon(marked ? "bookmarkFilled" : "bookmark", 13)} ${marked ? "محفوظة" : "حفظ"}</button>
                  </div>
                </div>
              </div>`;
            })
            .join("")}
        </div>
        <div class="reader-footer">
          <button class="btn btn-sm" id="prevSurah" type="button" ${c.id <= 1 ? "disabled" : ""}>${icon("chevronRight", 15)} السورة السابقة</button>
          <span class="surah-indicator">${arNum(c.id)} / ${arNum(114)}</span>
          <button class="btn btn-sm" id="nextSurah" type="button" ${c.id >= 114 ? "disabled" : ""}>السورة التالية ${icon("chevronLeft", 15)}</button>
        </div>`;

      // events
      $("#translationSelect").addEventListener("change", onTranslationChange);
      $("#fontMinus").addEventListener("click", () => setFont(quranFont - 2));
      $("#fontPlus").addEventListener("click", () => setFont(quranFont + 2));
      const searchInput = $("#quranSearch");
      searchInput.addEventListener("input", debounce(() => onReaderSearch(searchInput.value), 180));
      $("#quranSearchClear").addEventListener("click", () => {
        searchInput.value = "";
        onReaderSearch("");
      });
      $("#verses").addEventListener("click", onVerseClick);
      $("#prevSurah").addEventListener("click", () => selectChapter(currentChapter.id - 1));
      $("#nextSurah").addEventListener("click", () => selectChapter(currentChapter.id + 1));

      applyTranslations();

      if (verseTarget) {
        const el = document.getElementById("ayah-" + String(verseTarget).replace(":", "-"));
        const target = el || document.querySelector(`[data-ayah="${currentChapter.id}:${verseTarget}"]`);
        if (target) {
          target.classList.add("highlight");
          setTimeout(() => target.scrollIntoView({ behavior: "auto", block: "center" }), 30);
        }
        verseTarget = null;
      }
    }

    function setFont(size) {
      quranFont = Math.min(44, Math.max(24, size));
      LS.set("quranFont", quranFont);
      document.documentElement.style.setProperty("--quran-size", quranFont + "px");
      const v = $("#fontValue");
      if (v) v.textContent = arNum(quranFont);
    }

    async function onTranslationChange(e) {
      translationId = e.target.value;
      LS.set("translation", translationId);
      if (!translationId) {
        $$(".ayah-translation").forEach((n) => n.remove());
        return;
      }
      toast("جارٍ تحميل الترجمة…");
      try {
        await loadScript("data/translations.js", "ALMUSLIM_TRANSLATIONS");
        applyTranslations();
      } catch {
        toast("تعذّر تحميل الترجمة");
      }
    }

    function applyTranslations() {
      $$(".ayah-translation").forEach((n) => n.remove());
      if (!translationId || !window.ALMUSLIM_TRANSLATIONS) return;
      const tr = window.ALMUSLIM_TRANSLATIONS[String(translationId)];
      if (!tr) return;
      const arr = tr.chapters[String(currentChapter.id)];
      if (!arr) return;
      currentChapter.verses.forEach((v, idx) => {
        const text = arr[idx];
        if (!text) return;
        const content = document.querySelector(`[data-ayah="${v.n}"] .ayah-content`);
        if (!content) return;
        const div = document.createElement("div");
        div.className = "ayah-translation";
        div.setAttribute("dir", tr.dir || "ltr");
        div.setAttribute("lang", tr.lang || "en");
        div.textContent = text;
        content.insertBefore(div, content.querySelector(".ayah-actions"));
      });
    }

    function onVerseClick(e) {
      const copyBtn = e.target.closest("[data-copy-ayah]");
      if (copyBtn) {
        const key = copyBtn.dataset.copyAyah;
        const item = verseLookup.get(key);
        if (!item) return;
        const ayahNo = key.split(":")[1];
        copyText(`﴿ ${item.verse.t} ﴾\nسورة ${item.chapter.name} — الآية ${ayahNo}`);
        return;
      }
      const markBtn = e.target.closest("[data-bookmark-ayah]");
      if (markBtn) {
        const key = markBtn.dataset.bookmarkAyah;
        const active = bookmarkStore.toggle("ayah", key);
        if (active) bookmarks.add(key);
        else bookmarks.delete(key);
        markBtn.classList.toggle("bookmarked", active);
        markBtn.innerHTML = `${icon(active ? "bookmarkFilled" : "bookmark", 13)} ${active ? "محفوظة" : "حفظ"}`;
        updateBookmarksCount();
        toast(active ? "أُضيفت الآية إلى المحفوظات" : "أُزيلت الآية من المحفوظات");
      }
    }

    function onReaderSearch(value) {
      readerSearchQuery = value.trim();
      const clearBtn = $("#quranSearchClear");
      if (clearBtn) clearBtn.hidden = !readerSearchQuery;
      if (readerSearchQuery.length < 2) {
        showSearchPanel(false);
        return;
      }
      const q = norm(readerSearchQuery);
      const results = [];
      for (const c of data.chapters) {
        const place = c.place === "makkah" ? "مكية" : "مدنية";
        for (const v of c.verses) {
          if (norm(v.t).includes(q)) {
            results.push({ c, v, place });
            if (results.length >= 60) break;
          }
        }
        if (results.length >= 60) break;
      }
      lastSearchResults = results;
      showSearchPanel(true, results);
    }

    function showSearchPanel(show, results = []) {
      if (!show) {
        searchPanel.classList.add("is-hidden");
        readerNormal.classList.remove("is-hidden");
        return;
      }
      readerNormal.classList.add("is-hidden");
      searchPanel.classList.remove("is-hidden");
      searchPanel.innerHTML = `
        <h3>نتائج البحث في القرآن</h3>
        <p class="search-summary">${lastSearchResults.length ? `وُجدت ${arNum(lastSearchResults.length)} آية تطابق «${esc(readerSearchQuery)}»${lastSearchResults.length >= 60 ? " (تُعرض أول ٦٠ نتيجة)" : ""}` : `لا توجد آيات تطابق «${esc(readerSearchQuery)}». جرّب كلمة أخرى دون تشكيل.`}</p>
        ${lastSearchResults
          .map(
            (r) => `<button type="button" class="search-result" data-goto-surah="${r.c.id}" data-goto-ayah="${r.v.n}">
              <span class="sr-ref">${icon("bookOpen", 13)} سورة ${esc(r.c.name)} · الآية ${arNum(r.v.n.split(":")[1])} · ${r.place}</span>
              <span class="sr-text">${esc(r.v.t)}</span>
            </button>`
          )
          .join("")}`;
      searchPanel.querySelectorAll("[data-goto-surah]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ch = Number(btn.dataset.gotoSurah);
          const ay = btn.dataset.gotoAyah;
          readerSearchQuery = "";
          selectChapter(ch, ay.split(":")[1]);
        });
      });
    }

    function selectChapter(id, ayah = null) {
      const c = data.chapters.find((x) => x.id === id);
      if (!c) return;
      currentChapter = c;
      chapterId = id;
      LS.set("lastSurah", id);
      history.replaceState(null, "", `#/quran/${id}${ayah ? "/" + ayah : ""}`);
      readerSearchQuery = "";
      if (ayah) verseTarget = ayah;
      renderSidebar();
      renderReader();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openBookmarksModal() {
      const saved = Array.from(bookmarks)
        .map((key) => ({ key, item: verseLookup.get(key) }))
        .filter((x) => x.item);
      const html = saved.length
        ? `<div class="bookmarks-list">${saved
            .map(
              ({ key, item }) => `<button type="button" class="bookmark-row" data-jump-ayah="${key}">
                <div class="br-ref">${icon("bookmarkFilled", 12)} سورة ${esc(item.chapter.name)} · الآية ${arNum(key.split(":")[1])}</div>
                <div class="br-text">${esc(item.verse.t)}</div>
              </button>`
            )
            .join("")}</div>`
        : `<div class="empty-state">${icon("bookmark", 32)}<h3>لا توجد آيات محفوظة بعد</h3><p>اضغط على «حفظ» أسفل أي آية لتجدها هنا لاحقًا.</p></div>`;
      openModal("الآيات المحفوظة", html);
      modalBody.onclick = (e) => {
        const row = e.target.closest("[data-jump-ayah]");
        if (!row) return;
        const [ch, ay] = row.dataset.jumpAyah.split(":");
        closeModal();
        selectChapter(Number(ch), ay);
      };
    }

    // init
    renderSidebar();
    renderReader();
    updateBookmarksCount();

    surahListEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-surah]");
      if (btn) selectChapter(Number(btn.dataset.surah));
    });
    $("#surahFilter").addEventListener("input", (e) => {
      sidebarFilter = e.target.value;
      renderSidebar();
    });
    $("#quranBookmarksBtn").addEventListener("click", openBookmarksModal);
    if (searchHash) {
      // optional direct search route not required
    }
    if (translationId) {
      loadScript("data/translations.js", "ALMUSLIM_TRANSLATIONS")
        .then(() => applyTranslations())
        .catch(() => {});
    }
  }

  /* ======================================================================== */
  /*                                  HADITH                                  */
  /* ======================================================================== */
  async function renderHadith(token, parts) {
    app.innerHTML = loadingBlock("جارٍ فتح الموسوعة الحديثية…");
    let data;
    try {
      data = await loadScript("data/hadiths.js", "ALMUSLIM_HADITHS");
    } catch {
      if (token === routeSeq) app.innerHTML = errorBlock("تعذّر تحميل ملف الموسوعة الحديثية.");
      return;
    }
    if (token !== routeSeq) return;

    const hadiths = data.hadiths.map((h) => ({
      ...h,
      _n: norm([h.title, h.text, h.explanation, h.reference, h.category, h.attribution].join(" ")),
    }));
    const byId = new Map(hadiths.map((h) => [String(h.id), h]));
    const grades = Array.from(new Set(hadiths.map((h) => h.grade).filter(Boolean))).slice(0, 30);
    const catCounts = new Map();
    for (const h of hadiths) catCounts.set(String(h.categoryId), (catCounts.get(String(h.categoryId)) || 0) + 1);
    const categories = (data.categories || []).filter((c) => catCounts.get(String(c.id)));
    const bookmarks = bookmarkStore.get("hadith");
    const PAGE_SIZE = 10;

    let state = {
      page: 1,
      category: "all",
      grade: "all",
      query: "",
      bookmarksOnly: false,
    };

    app.innerHTML = `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <p class="eyebrow">الموسوعة الحديثية</p>
            <h1>الحديث النبوي الشريف</h1>
            <p>${arNum(data.count)} حديثًا فريدًا بالعربية من موسوعة HadeethEnc، مع درجة الحديث والتخريج والشرح وفوائد الحديث، مرتبة ومصنّفة لتسهيل الوصول.</p>
          </div>
          <div class="head-aside">
            <button class="btn" id="hadithBookmarksBtn" type="button">${icon("bookmark", 16)} المحفوظات <span class="badge badge-gold" id="hadithBookmarksCount">٠</span></button>
          </div>
        </div>
        <div class="card toolbar">
          <div class="search-box">
            ${icon("search", 18)}
            <input type="search" id="hadithSearch" placeholder="ابحث في نص الحديث أو الشرح أو التخريج…" aria-label="البحث في الأحاديث" autocomplete="off">
          </div>
          <select id="gradeFilter" class="select" aria-label="تصفية حسب درجة الحديث">
            <option value="all">كل الدرجات</option>
            ${grades.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("")}
          </select>
          <button class="btn filter-toggle" id="bookmarksOnlyBtn" type="button">${icon("bookmark", 15)} المحفوظة فقط</button>
        </div>
        <div class="chips" id="hadithChips" role="tablist" aria-label="تصنيفات الأحاديث">
          <button class="chip active" data-cat="all" type="button">الكل <span class="count">${arNum(hadiths.length)}</span></button>
          ${categories.map((c) => `<button class="chip" data-cat="${esc(c.id)}" type="button">${esc(c.title)} <span class="count">${arNum(catCounts.get(String(c.id)))}</span></button>`).join("")}
        </div>
        <div class="result-line"><span id="hadithResultInfo"></span><span>ترتيب: الأحدث في الموسوعة</span></div>
        <div class="hadith-list" id="hadithList"></div>
        <div class="pagination" id="hadithPagination"></div>
      </div>`;

    const listEl = $("#hadithList");
    const pagEl = $("#hadithPagination");
    const infoEl = $("#hadithResultInfo");
    const bookmarksCountEl = $("#hadithBookmarksCount");

    const updateBookmarksCount = () => {
      if (bookmarksCountEl) bookmarksCountEl.textContent = arNum(bookmarks.size);
    };

    function filtered() {
      const tokens = norm(state.query).split(" ").filter(Boolean);
      return hadiths.filter((h) => {
        if (state.category !== "all" && String(h.categoryId) !== String(state.category)) return false;
        if (state.grade !== "all" && h.grade !== state.grade) return false;
        if (state.bookmarksOnly && !bookmarks.has(String(h.id))) return false;
        if (tokens.length && !tokens.every((t) => h._n.includes(t))) return false;
        return true;
      });
    }

    function renderList() {
      const items = filtered();
      const total = items.length;
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      if (state.page > pages) state.page = pages;
      const slice = items.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);
      infoEl.textContent = total
        ? `عرض ${arNum((state.page - 1) * PAGE_SIZE + 1)}–${arNum(Math.min(state.page * PAGE_SIZE, total))} من ${arNum(total)} حديثًا`
        : "لا توجد نتائج";

      if (!slice.length) {
        listEl.innerHTML = `<div class="empty-state">${icon("search", 34)}<h3>لا توجد أحاديث مطابقة</h3><p>جرّب كلمة أبسط، أو امسح الفلاتر؛ البحث يتجاهل التشكيل والهمزات.</p></div>`;
        pagEl.innerHTML = "";
        return;
      }

      listEl.innerHTML = slice
        .map((h) => {
          const isMarked = bookmarks.has(String(h.id));
          const gradeClass = h.grade.includes("صحيح") ? "badge-green" : h.grade.includes("حسن") ? "badge-gold" : "badge-muted";
          return `<article class="card hadith-card">
            <div class="hadith-card-top">
              <h3>${esc(h.title)}</h3>
              <button type="button" class="bookmark-btn ${isMarked ? "active" : ""}" data-bookmark-hadith="${esc(h.id)}" aria-label="${isMarked ? "إزالة من المحفوظات" : "حفظ الحديث"}" title="${isMarked ? "محفوظ" : "حفظ"}">${icon(isMarked ? "bookmarkFilled" : "bookmark", 17)}</button>
            </div>
            <p class="hadith-excerpt">${esc(h.text)}</p>
            <div class="hadith-meta">
              ${h.grade ? `<span class="badge ${gradeClass}">${esc(h.grade)}</span>` : ""}
              ${h.attribution ? `<span class="badge badge-brand">${esc(h.attribution)}</span>` : ""}
              ${h.category ? `<span class="badge badge-muted">${esc(h.category)}</span>` : ""}
            </div>
            <div class="hadith-foot">
              <span class="ref-short" title="${esc(h.reference)}">${icon("fileText", 12)} ${esc((h.reference || "").split("\n")[0])}</span>
              <span class="hadith-actions">
                <button type="button" class="btn btn-soft btn-sm" data-open-hadith="${esc(h.id)}">${icon("bookOpen", 14)} الشرح والتخريج</button>
              </span>
            </div>
          </article>`;
        })
        .join("");

      if (pages > 1) {
        const nums = [];
        const add = (n) => {
          if (!nums.includes(n) && n >= 1 && n <= pages) nums.push(n);
        };
        add(1);
        for (let i = state.page - 1; i <= state.page + 1; i++) add(i);
        add(pages);
        nums.sort((a, b) => a - b);
        let prev = 0;
        const pageBtns = [];
        for (const n of nums) {
          if (n - prev > 1) pageBtns.push('<span class="page-info">…</span>');
          pageBtns.push(`<button type="button" data-page="${n}" class="${n === state.page ? "active" : ""}" aria-current="${n === state.page ? "page" : "false"}">${arNum(n)}</button>`);
          prev = n;
        }
        pagEl.innerHTML = `<button type="button" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""} aria-label="الصفحة السابقة">${icon("chevronRight", 16)}</button>${pageBtns.join("")}<button type="button" data-page="${state.page + 1}" ${state.page >= pages ? "disabled" : ""} aria-label="الصفحة التالية">${icon("chevronLeft", 16)}</button>`;
      } else {
        pagEl.innerHTML = "";
      }
    }

    function refreshCardBookmark(id) {
      const active = bookmarks.has(String(id));
      $$(`[data-bookmark-hadith="${CSS.escape(String(id))}"]`, listEl).forEach((btn) => {
        btn.classList.toggle("active", active);
        btn.innerHTML = icon(active ? "bookmarkFilled" : "bookmark", 17);
        btn.title = active ? "محفوظ" : "حفظ";
        btn.setAttribute("aria-label", active ? "إزالة من المحفوظات" : "حفظ الحديث");
      });
    }

    function openHadith(id) {
      const h = byId.get(String(id));
      if (!h) return;
      const marked = bookmarks.has(String(h.id));
      const gradeClass = h.grade.includes("صحيح") ? "badge-green" : h.grade.includes("حسن") ? "badge-gold" : "badge-muted";
      const meanings = Array.isArray(h.meanings) ? h.meanings : [];
      const meaningsHtml = meanings.length
        ? `<div class="modal-section"><h3>${icon("book", 17)} معاني الكلمات</h3><ul>${meanings
            .map((m) => {
              if (typeof m === "string") return `<li>${esc(m)}</li>`;
              const word = m.word || m.term || m.key || "";
              const meaning = m.meaning || m.text || m.value || "";
              return `<li><strong>${esc(word)}</strong>${word && meaning ? ": " : ""}${esc(meaning)}</li>`;
            })
            .join("")}</ul></div>`
        : "";
      const hintsHtml = h.hints && h.hints.length ? `<div class="modal-section"><h3>${icon("sparkle", 17)} من فوائد الحديث</h3><ol>${h.hints.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>` : "";
      const html = `
        <div class="modal-badges">
          ${h.grade ? `<span class="badge ${gradeClass}">${esc(h.grade)}</span>` : ""}
          ${h.attribution ? `<span class="badge badge-brand">${esc(h.attribution)}</span>` : ""}
          ${h.category ? `<span class="badge badge-muted">${esc(h.category)}</span>` : ""}
        </div>
        <p class="hadith-full">${esc(h.text)}</p>
        ${h.explanation ? `<div class="modal-section"><h3>${icon("bookOpen", 17)} الشرح</h3><p>${esc(h.explanation)}</p></div>` : ""}
        ${hintsHtml}
        ${meaningsHtml}
        ${h.reference ? `<div class="modal-section"><h3>${icon("fileText", 17)} التخريج والمرجع</h3><div class="hadith-ref-box">${esc(h.reference)}</div></div>` : ""}
        <div class="modal-actions">
          <button type="button" class="btn btn-soft btn-sm" id="modalHadithBookmark">${icon(marked ? "bookmarkFilled" : "bookmark", 15)} ${marked ? "محفوظ — إزالة" : "حفظ الحديث"}</button>
          <button type="button" class="btn btn-sm" id="modalHadithCopy">${icon("copy", 15)} نسخ نص الحديث</button>
          <button type="button" class="btn btn-sm" id="modalHadithLink">${icon("external", 15)} رابط الحديث</button>
        </div>`;
      openModal(h.title || "الحديث وشرحه", html);
      modalBody.onclick = (e) => {
        if (e.target.closest("#modalHadithBookmark")) {
          const active = bookmarkStore.toggle("hadith", String(h.id));
          if (active) bookmarks.add(String(h.id));
          else bookmarks.delete(String(h.id));
          updateBookmarksCount();
          refreshCardBookmark(h.id);
          const btn = $("#modalHadithBookmark");
          if (btn) {
            btn.innerHTML = `${icon(active ? "bookmarkFilled" : "bookmark", 15)} ${active ? "محفوظ — إزالة" : "حفظ الحديث"}`;
          }
          if (state.bookmarksOnly) renderList();
          toast(active ? "أُضيف الحديث إلى المحفوظات" : "أُزيل الحديث من المحفوظات");
        } else if (e.target.closest("#modalHadithCopy")) {
          const ref = (h.reference || "").split("\n")[0];
          copyText(`${h.text}${ref ? "\n\n" + ref : ""}`);
        } else if (e.target.closest("#modalHadithLink")) {
          const url = `${location.origin}${location.pathname}#/hadith/${h.id}`;
          copyText(url);
        }
      };
    }

    function openBookmarksModal() {
      const saved = hadiths.filter((h) => bookmarks.has(String(h.id)));
      const html = saved.length
        ? `<div class="bookmarks-list">${saved
            .map(
              (h) => `<button type="button" class="bookmark-row" data-open-saved="${esc(h.id)}">
                <div class="br-ref">${icon("bookmarkFilled", 12)} ${esc(h.grade || "")} ${h.category ? "· " + esc(h.category) : ""}</div>
                <div class="br-text" style="font-size:17px;line-height:1.8">${esc(h.title)}</div>
              </button>`
            )
            .join("")}</div>`
        : `<div class="empty-state">${icon("bookmark", 32)}<h3>لا توجد أحاديث محفوظة بعد</h3><p>اضغط أيقونة الحفظ أعلى أي حديث لتجده هنا لاحقًا.</p></div>`;
      openModal("الأحاديث المحفوظة", html);
      modalBody.onclick = (e) => {
        const row = e.target.closest("[data-open-saved]");
        if (!row) return;
        closeModal();
        openHadith(row.dataset.openSaved);
      };
    }

    // events
    $("#hadithSearch").addEventListener(
      "input",
      debounce((e) => {
        state.query = e.target.value;
        state.page = 1;
        renderList();
      }, 180)
    );
    $("#gradeFilter").addEventListener("change", (e) => {
      state.grade = e.target.value;
      state.page = 1;
      renderList();
    });
    $("#hadithChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-cat]");
      if (!chip) return;
      state.category = chip.dataset.cat;
      state.page = 1;
      $$(".chip", $("#hadithChips")).forEach((n) => n.classList.toggle("active", n === chip));
      renderList();
    });
    $("#bookmarksOnlyBtn").addEventListener("click", () => {
      state.bookmarksOnly = !state.bookmarksOnly;
      state.page = 1;
      $("#bookmarksOnlyBtn").classList.toggle("active", state.bookmarksOnly);
      renderList();
    });
    listEl.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-hadith]");
      if (openBtn) {
        openHadith(openBtn.dataset.openHadith);
        return;
      }
      const markBtn = e.target.closest("[data-bookmark-hadith]");
      if (markBtn) {
        const id = markBtn.dataset.bookmarkHadith;
        const active = bookmarkStore.toggle("hadith", String(id));
        if (active) bookmarks.add(String(id));
        else bookmarks.delete(String(id));
        updateBookmarksCount();
        refreshCardBookmark(id);
        if (state.bookmarksOnly) renderList();
        toast(active ? "أُضيف الحديث إلى المحفوظات" : "أُزيل الحديث من المحفوظات");
      }
    });
    pagEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-page]");
      if (!btn || btn.disabled) return;
      const p = parseInt(btn.dataset.page, 10);
      if (!Number.isFinite(p) || p < 1) return;
      state.page = p;
      renderList();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("#hadithBookmarksBtn").addEventListener("click", openBookmarksModal);

    renderList();
    updateBookmarksCount();

    const deepId = parts[1] || sessionStorage.getItem("almuslim_open_hadith");
    sessionStorage.removeItem("almuslim_open_hadith");
    if (deepId && byId.has(String(deepId))) openHadith(deepId);
  }

  /* ======================================================================== */
  /*                                 LIBRARY                                  */
  /* ======================================================================== */
  function shortLicense(item) {
    if (item.hosted) {
      const l = item.license || "";
      if (l.includes("CC BY")) return "مرخّص CC";
      if (l.includes("Gutenberg")) return "ملك عام";
      return "ملك عام";
    }
    if (item.licenseKind === "open") return "مرخّص";
    return "محفوظ محليًا";
  }

  async function renderLibrary(token) {
    app.innerHTML = loadingBlock("جارٍ ترتيب رفوف المكتبة…");
    let data;
    try {
      data = await loadScript("data/library.js", "ALMUSLIM_LIBRARY");
    } catch {
      if (token === routeSeq) app.innerHTML = errorBlock("تعذّر تحميل فهرس المكتبة.");
      return;
    }
    if (token !== routeSeq) return;

    const items = data.items || [];
    const byId = new Map(items.map((it) => [it.id || it.slug || it.file, it]));
    const categories = data.categories || [];
    let state = { query: "", category: "all" };

    app.innerHTML = `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <p class="eyebrow">مكتبة المسلم</p>
            <h1>رفوف المعرفة</h1>
            <p>${arNum(data.collectionCount)} مجموعة وكتابًا في التفسير والحديث والفقه والسيرة والخطب، يضاف إليها ${arNum(data.hostedCount)} كتابًا ومخطوطًا مفتوحًا متاحًا للقراءة والتحميل مباشرة من المستودع.</p>
          </div>
          <div class="head-aside">
            <a class="btn btn-soft" href="data/manifest.csv" download>${icon("download", 16)} تنزيل الفهرس الكامل</a>
          </div>
        </div>

        <div class="stats-row">
          <div class="card stat-card"><span class="stat-icon">${icon("library", 20)}</span><div><strong>${arNum(data.totalFiles)}</strong><span>ملفًا في النسخة المحلية</span></div></div>
          <div class="card stat-card"><span class="stat-icon">${icon("archive", 20)}</span><div><strong>${fmtSize(data.totalBytes)}</strong><span>الحجم الإجمالي المحفوظ</span></div></div>
          <div class="card stat-card"><span class="stat-icon">${icon("book", 20)}</span><div><strong>${arNum(data.collectionCount)}</strong><span>كتابًا ومجموعة مصنفة</span></div></div>
          <div class="card stat-card"><span class="stat-icon">${icon("download", 20)}</span><div><strong>${arNum(data.hostedCount)}</strong><span>كتابًا متاحًا للتحميل المباشر</span></div></div>
        </div>

        <div class="library-note">
          ${icon("info", 20)}
          <div>الكتب المفتوحة والمخطوطات النادرة (بعلامة «مرخّص» أو «ملك عام») محفوظة داخل المستودع ويمكن قراءتها وتحميلها مباشرة. أما بقية كتب النسخة المحلية التي لا يحمل مصدرها ترخيص نشر واضحًا، ففهرسها وبصماتها (SHA-256) موجودة هنا مع روابط مصادرها الأصلية، وتبقى ملفاتها محفوظة في مجلد المكتبة على جهازك احترامًا لحقوق أصحابها.</div>
        </div>

        <div class="card toolbar">
          <div class="search-box">
            ${icon("search", 18)}
            <input type="search" id="librarySearch" placeholder="ابحث باسم الكتاب أو المؤلف أو الموضوع…" aria-label="البحث في المكتبة" autocomplete="off">
          </div>
          <a class="btn btn-sm" href="data/manifest.json" download>${icon("fileText", 15)} manifest.json</a>
        </div>
        <div class="chips" id="libraryChips" role="tablist" aria-label="أقسام المكتبة">
          <button class="chip active" data-cat="all" type="button">الكل <span class="count">${arNum(items.length)}</span></button>
          ${categories.map((c) => `<button class="chip" data-cat="${esc(c.name)}" type="button">${esc(c.name)} <span class="count">${arNum(c.count)}</span></button>`).join("")}
        </div>
        <div class="result-line"><span id="libraryResultInfo"></span><span>الكتب المفتوحة تظهر أولًا</span></div>
        <div class="library-grid" id="libraryGrid"></div>
        <div class="card resources-box" id="resourcesBox">
          <h3>موارد رقمية نصية</h3>
          <p>ملفات نصية وفهارس مرفقة داخل المكتبة المحلية، مع بصماتها ومصادرها.</p>
          <div id="resourcesList"></div>
        </div>
      </div>`;

    function filteredItems() {
      const q = norm(state.query);
      return items
        .filter((it) => {
          if (state.category !== "all" && it.category !== state.category) return false;
          if (!q) return true;
          return norm([it.title, it.author, it.description, it.note, it.category, it.license].join(" ")).includes(q);
        })
        .sort((a, b) => {
          if (!!b.hosted !== !!a.hosted) return b.hosted ? 1 : -1;
          return String(a.title).localeCompare(String(b.title), "ar");
        });
    }

    function categoryIcon(category) {
      if (category.includes("القرآن")) return "bookOpen";
      if (category.includes("التفسير")) return "book";
      if (category.includes("السنة") || category.includes("الحديث")) return "scroll";
      if (category.includes("الفقه")) return "layers";
      if (category.includes("السيرة")) return "user";
      if (category.includes("خطب")) return "microphone";
      if (category.includes("بلغات")) return "globe";
      return "archive";
    }

    function renderLibrary() {
      const list = filteredItems();
      const info = $("#libraryResultInfo");
      if (info) info.textContent = list.length ? `عرض ${arNum(list.length)} كتابًا ومجموعة` : "لا توجد نتائج";
      const grid = $("#libraryGrid");
      if (!list.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${icon("search", 34)}<h3>لا توجد كتب مطابقة</h3><p>جرّب كلمة أخرى أو اختر «الكل».</p></div>`;
        return;
      }
      grid.innerHTML = list
        .map((it) => {
          const id = it.id || it.slug || it.file;
          const desc = it.description || it.note || "كتاب ضمن مكتبة المسلم.";
          const hosted = !!it.hosted;
          const fileHref = hosted ? it.file : "";
          const isPdf = String(it.file || it.title).toLowerCase().includes(".pdf");
          const meta = [];
          if (hosted) {
            meta.push(`<span class="meta-item">${icon("download", 12)} متاح للتحميل</span>`);
          } else {
            if (it.pdfCount) meta.push(`<span class="meta-item">${icon("fileText", 12)} ${arNum(it.pdfCount)} PDF</span>`);
            if (it.audioCount) meta.push(`<span class="meta-item">${icon("headphones", 12)} ${arNum(it.audioCount)} ملف صوتي</span>`);
            if (it.textCount) meta.push(`<span class="meta-item">${icon("book", 12)} ${arNum(it.textCount)} نص</span>`);
          }
          meta.push(`<span class="meta-item">${icon("layers", 12)} ${fmtSize(it.bytes || it.size || 0)}</span>`);
          return `<article class="card book-card ${hosted ? "hosted" : ""}">
            <div class="book-top">
              <span class="book-cat">${icon(categoryIcon(it.category), 13)} ${esc(it.category)}</span>
              ${hosted ? `<span class="badge badge-gold">${icon("download", 12)} مضاف للمستودع</span>` : it.licenseKind === "open" ? `<span class="badge badge-green">${icon("shield", 12)} مرخّص</span>` : ""}
            </div>
            <h3>${esc(it.title)}</h3>
            <p class="book-author">${esc(it.author || "مؤلف غير مذكور")}${it.year ? ` · ${esc(it.year)}` : ""}</p>
            <p class="book-desc">${esc(desc)}</p>
            <div class="book-meta">${meta.join("")}</div>
            <div class="book-actions">
              ${
                hosted
                  ? `<a class="btn btn-primary btn-sm" href="${esc(fileHref)}" target="_blank" rel="noopener">${icon(isPdf ? "fileText" : "bookOpen", 15)} ${isPdf ? "قراءة PDF" : "قراءة الكتاب"}</a>`
                  : `<button type="button" class="btn btn-soft btn-sm" data-book-detail="${esc(id)}">${icon("library", 15)} عرض الملفات</button>`
              }
              ${it.source ? `<a class="btn btn-sm" href="${esc(it.source)}" target="_blank" rel="noopener">${icon("external", 14)} المصدر</a>` : ""}
              <span class="license-tag ${hosted || it.licenseKind === "open" ? "open" : ""}" title="${esc(it.license || "")}">${icon(hosted || it.licenseKind === "open" ? "shield" : "archive", 12)} ${esc(shortLicense(it))}</span>
            </div>
          </article>`;
        })
        .join("");
    }

    function openBookDetail(id) {
      const it = byId.get(id);
      if (!it) return;
      const hosted = !!it.hosted;
      const files = it.files || [];
      const filesTable = files.length
        ? `<div class="files-table-wrap"><table class="files-table">
            <thead><tr><th>الملف</th><th>النوع</th><th>الحجم</th><th>SHA-256</th></tr></thead>
            <tbody>${files
              .map(
                (f) => `<tr>
                  <td class="name-cell">${esc(f.name)}</td>
                  <td>${esc((f.ext || "").replace(".", "").toUpperCase() || "—")}</td>
                  <td>${fmtSize(f.size)}</td>
                  <td><span class="hash" title="${esc(f.sha256 || "")}">${esc((f.sha256 || "").slice(0, 12))}${f.sha256 ? "…" : ""}</span></td>
                </tr>`
              )
              .join("")}</tbody>
          </table></div>`
        : "";
      const hostedInfo = hosted
        ? `<div class="detail-kv">
            <div><dt>الملف</dt><dd><a href="${esc(it.file)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">فتح الكتاب / تحميله ${icon("external", 12)}</a></dd></div>
            <div><dt>الحجم</dt><dd>${fmtSize(it.size || it.bytes || 0)}</dd></div>
            <div><dt>SHA-256</dt><dd><span class="hash">${esc(it.sha256 || "")}</span></dd></div>
          </div>`
        : "";
      const html = `
        <div class="modal-badges">
          <span class="badge badge-brand">${esc(it.category)}</span>
          ${hosted ? `<span class="badge badge-gold">${icon("download", 12)} متاح للتحميل</span>` : `<span class="badge badge-muted">${icon("archive", 12)} في المكتبة المحلية</span>`}
          <span class="badge ${hosted || it.licenseKind === "open" ? "badge-green" : "badge-muted"}">${esc(it.license || "")}</span>
        </div>
        ${it.description || it.note ? `<p style="margin:0 0 14px;font-size:14px;line-height:1.95;color:var(--ink-soft);white-space:pre-line">${esc(it.description || it.note)}</p>` : ""}
        ${hostedInfo}
        <div class="detail-kv">
          ${it.author ? `<div><dt>المؤلف</dt><dd>${esc(it.author)}</dd></div>` : ""}
          ${it.year ? `<div><dt>السنة</dt><dd>${esc(it.year)}</dd></div>` : ""}
          ${it.localPath ? `<div><dt>المسار المحلي</dt><dd class="ltr" style="direction:ltr;text-align:right">${esc(it.localPath)}</dd></div>` : ""}
          ${it.licenseUrl ? `<div><dt>الترخيص</dt><dd><a href="${esc(it.licenseUrl)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">${esc(it.license)} ${icon("external", 12)}</a></dd></div>` : ""}
          ${it.source ? `<div><dt>المصدر</dt><dd><a href="${esc(it.source)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">${esc(it.sourceLabel || "عرض المصدر")} ${icon("external", 12)}</a></dd></div>` : ""}
        </div>
        ${filesTable ? `<div class="modal-section"><h3>${icon("fileText", 17)} ملفات المجموعة (${arNum(files.length)})</h3>${filesTable}</div>` : ""}
        ${!hosted ? `<p class="src-note" style="font-size:12px;color:var(--muted);background:var(--surface-2);padding:10px 13px;border-radius:11px;line-height:1.85;margin-top:14px">هذه الملفات محفوظة في النسخة المحلية من المكتبة، ولا تُنشر نسخها الكاملة في المستودع العام لعدم وضوح ترخيص إعادة النشر. يمكنك استخدام رابط المصدر أو الرجوع إلى المجلد المحلي أعلاه.</p>` : ""}
        <div class="modal-actions">
          ${hosted ? `<a class="btn btn-primary btn-sm" href="${esc(it.file)}" target="_blank" rel="noopener">${icon("download", 15)} فتح الكتاب</a>` : ""}
          ${it.source ? `<a class="btn btn-soft btn-sm" href="${esc(it.source)}" target="_blank" rel="noopener">${icon("external", 15)} زيارة المصدر</a>` : ""}
          <a class="btn btn-sm" href="data/manifest.csv" download>${icon("download", 15)} فهرس المكتبة</a>
        </div>`;
      openModal(it.title, html);
    }

    function renderResources() {
      const box = $("#resourcesList");
      if (!box) return;
      const res = data.resources || [];
      box.innerHTML = res.length
        ? res
            .map(
              (r) => `<div class="resource-row">
                <span class="r-name">${icon(r.ext === ".json" ? "layers" : "fileText", 14)} ${esc(r.name)}</span>
                <span class="r-meta">${esc(r.category)} · ${fmtSize(r.size)}${r.source && r.source.startsWith("http") ? ` · <a href="${esc(r.source)}" target="_blank" rel="noopener" style="color:var(--brand)">المصدر</a>` : ""}</span>
              </div>`
            )
            .join("")
        : `<p class="muted small">لا توجد موارد نصية مضافة.</p>`;
    }

    $("#librarySearch").addEventListener(
      "input",
      debounce((e) => {
        state.query = e.target.value;
        renderLibrary();
      }, 180)
    );
    $("#libraryChips").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-cat]");
      if (!chip) return;
      state.category = chip.dataset.cat;
      $$(".chip", $("#libraryChips")).forEach((n) => n.classList.toggle("active", n === chip));
      renderLibrary();
    });
    $("#libraryGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-book-detail]");
      if (btn) openBookDetail(btn.dataset.bookDetail);
    });

    renderLibrary();
    renderResources();
  }

  /* ======================================================================== */
  /*                                 KHUTBAH                                  */
  /* ======================================================================== */
  async function renderKhutbah(token) {
    app.innerHTML = loadingBlock("جارٍ فتح أرشيف الخطب…");
    let data;
    try {
      data = await loadScript("data/khutbah.js", "ALMUSLIM_KHUTBAH");
    } catch {
      if (token === routeSeq) app.innerHTML = errorBlock("تعذّر تحميل بيانات الخطب.");
      return;
    }
    if (token !== routeSeq) return;

    let tab = "audio";
    app.innerHTML = `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <p class="eyebrow">أرشيف الجمعة</p>
            <h1>خطب الجمعة</h1>
            <p>${arNum(data.audio.length)} خطبة صوتية حديثة من الحرمين الشريفين، و${arNum(data.written.length)} خطبة مكتوبة من الحرم المدني النبوي سنة 1435هـ، مع ذكر الخطيب والتاريخ والمصدر.</p>
          </div>
          <div class="head-aside">
            <a class="btn btn-soft" href="${esc(data.source)}" target="_blank" rel="noopener">${icon("external", 16)} أرشيف Haramain.info</a>
          </div>
        </div>
        <div class="tabs" role="tablist" aria-label="نوع الخطب">
          <button type="button" data-tab="audio" class="active" role="tab" aria-selected="true">${icon("headphones", 15)} الصوتية (${arNum(data.audio.length)})</button>
          <button type="button" data-tab="written" role="tab" aria-selected="false">${icon("fileText", 15)} المكتوبة (${arNum(data.written.length)})</button>
        </div>
        <div class="library-note khutbah-note">
          ${icon("info", 20)}
          <div>ملفات الخطب الصوتية محفوظة في النسخة المحلية من المكتبة داخل مجلد <span class="ltr" style="direction:ltr;unicode-bidi:embed">06_خطب_يوم_الجمعة/خطب_الحرمين_الصوتية</span> ولا تُرفع إلى المستودع العام؛ هذا الفهرس يعرض تفاصيلها ومسارها المحلي ومصدرها.</div>
        </div>
        <div id="khutbahBody"></div>
      </div>`;

    const body = $("#khutbahBody");
    function renderTab() {
      if (tab === "audio") {
        body.innerHTML = `<div class="khutbah-grid">${data.audio
          .map(
            (k) => `<article class="card khutbah-card">
              <span class="khutbah-num">${arNum(k.num)}</span>
              <div style="flex:1;min-width:0">
                <h3>خطبة الجمعة — ${esc(k.mosque)}</h3>
                <p class="k-imam">${icon("microphone", 12)} ${esc(k.imam)}</p>
                <div class="k-meta">
                  <span class="badge badge-brand">${icon("calendar", 12)} ${esc(k.date)}</span>
                  <span class="badge badge-muted">${icon("headphones", 12)} ${fmtSize(k.size)}</span>
                </div>
                <div class="k-path" dir="ltr" title="المسار المحلي">${esc(k.localPath)}</div>
              </div>
            </article>`
          )
          .join("")}</div>`;
      } else {
        body.innerHTML = `
          <div class="library-note">
            ${icon("info", 20)}
            <div>هذه النسخ المكتوبة منشورة على Internet Archive، ومحفوظة أيضًا في المكتبة المحلية. <a href="${esc(data.writtenSource)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">رابط المصدر</a></div>
          </div>
          <div class="card resources-box">
            <div>${data.written
              .map(
                (w) => `<div class="resource-row">
                  <span class="r-name">${icon("fileText", 14)} ${esc(w.name)}</span>
                  <span class="r-meta">PDF · ${fmtSize(w.size)}</span>
                </div>`
              )
              .join("")}</div>
          </div>`;
      }
    }

    $(".tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab]");
      if (!btn) return;
      tab = btn.dataset.tab;
      $$(".tabs button").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      renderTab();
    });
    renderTab();
  }

  /* ======================================================================== */
  /*                                 SOURCES                                  */
  /* ======================================================================== */
  async function renderSources(token) {
    app.innerHTML = `
      <div class="view-enter">
        <div class="page-head">
          <div>
            <p class="eyebrow">الشفافية العلمية</p>
            <h1>المصادر والتراخيص</h1>
            <p>كل نص في «المسلم» له أصل نذكره، وكل ملف تحتفظ المكتبة ببصمته. هذه الصفحة توضح مصادر المحتوى، وحدود إعادة النشر، وطريقة الحفظ.</p>
          </div>
        </div>

        <div class="sources-grid">
          <article class="card source-card">
            <h3>${icon("bookOpen", 21)} القرآن الكريم</h3>
            <p>نص القرآن الكريم كاملًا (٦٬٢٣٦ آية، ١١٤ سورة) بالرسم العثماني، مستخرج من واجهة Quran.com API v4 التابعة لمؤسسة القرآن.</p>
            <ul>
              <li>النص العربي: <span class="ltr" style="direction:ltr;unicode-bidi:embed">Quran.com API v4</span></li>
              <li>الترجمات المعروضة: الإنجليزية (بيكثال)، الأردية (جالندھری)، الفرنسية (المنتدى الإسلامي)، الإندونيسية (مجمع الملك فهد)، الإسبانية (عيسى غارسيا) عبر الواجهة نفسها، مع نسبة كل ترجمة لصاحبها.</li>
              <li>التلاوة الصوتية الكاملة للشيخ ماهر المعيقلي محفوظة في النسخة المحلية من mp3quran.net.</li>
            </ul>
            <a href="https://quran.com/" target="_blank" rel="noopener">quran.com ${icon("external", 12)}</a>
          </article>

          <article class="card source-card">
            <h3>${icon("scroll", 21)} الموسوعة الحديثية</h3>
            <p>٣٬٥٧٤ حديثًا فريدًا بالعربية مع الدرجة والتخريج والشرح وفوائد الحديث ومعاني الكلمات، من موقع HadeethEnc.com.</p>
            <ul>
              <li>المحتوى محفوظ كما ورد من الموسوعة، والتصنيفات الرئيسية سبعة أبواب.</li>
              <li>يُنسب المحتوى إلى مصدره، ويُستحسن الرجوع إلى الموقع الأصلي والطبعات المعتمدة عند التوثيق العلمي.</li>
            </ul>
            <a href="https://hadeethenc.com/ar/" target="_blank" rel="noopener">hadeethenc.com ${icon("external", 12)}</a>
            <div class="src-note">تنبيه: شرح الأحاديث وأحكامها منقولة كما وردت في المصدر، وليست فتوى ولا بديلًا عن سؤال أهل العلم.</div>
          </article>

          <article class="card source-card">
            <h3>${icon("library", 21)} المكتبة المحلية</h3>
            <p>٤٣ كتابًا ومجموعة (٨٦٠ ملفًا، نحو ٥٫٧٨ غ.ب) في التفسير والحديث والفقه والسيرة والخطب، جُمعت من Internet Archive في مجلد <span class="ltr" style="direction:ltr;unicode-bidi:embed">E:\المسلم</span>.</p>
            <ul>
              <li>معظم النسخ من طبعات معروفة (دار طيبة، دار السلام، الرسالة، ابن كثير، ابن الجوزي وغيرها) دون ترخيص إعادة نشر واضح، ولذلك لا تُرفع ملفاتها الكاملة إلى المستودع العام؛ يُحفظ فهرسها وبصماتها وروابطها فقط.</li>
              <li>ملفات النصوص المستخرجة آليًا (<span class="ltr">_djvu.txt</span>) للبحث فقط، وقد تحتوي أخطاء إملائية أو طباعية؛ يُعتمد على PDF الأصلي عند النقل والاستشهاد.</li>
              <li>فهرس كامل قابل للتنزيل: <a href="data/manifest.csv" download>manifest.csv</a> و<a href="data/manifest.json" download>manifest.json</a>.</li>
            </ul>
            <a href="https://archive.org/" target="_blank" rel="noopener">archive.org ${icon("external", 12)}</a>
          </article>

          <article class="card source-card">
            <h3>${icon("shield", 21)} الكتب المضافة والمفتوحة</h3>
            <p>أُضيفت كتب ومخطوطات نادرة بتراخيص صريحة إلى المستودع العام، وتظهر بعلامة «مضاف للمستودع» في المكتبة.</p>
            <ul id="openLicenseList"><li>جارٍ تحميل قائمة الكتب المضافة…</li></ul>
            <div class="src-note">مخطوطات مكتبات جامعة بنسلفانيا وهافرفورد المصوّرة تُنشر بعلامة الملك العام (Public Domain Mark 1.0). كتب Project Gutenberg ملك عام في الولايات المتحدة وفق شروط المشروع. كتاب «زاد المستقنع» منشور بمشاع إبداعي CC BY-NC-SA 4.0 (غير تجاري).</div>
          </article>

          <article class="card source-card">
            <h3>${icon("headphones", 21)} خطب الجمعة</h3>
            <p>٢٤ خطبة صوتية حديثة من الحرمين الشريفين (١٢ من المسجد الحرام و١٢ من المسجد النبوي) من أرشيف Haramain.info، و٣٢ خطبة مكتوبة للحرم المدني النبوي سنة ١٤٣٥هـ من Internet Archive.</p>
            <a href="https://haramain.info/library/?k=khutbah-friday" target="_blank" rel="noopener">haramain.info ${icon("external", 12)}</a>
          </article>

          <article class="card source-card">
            <h3>${icon("archive", 21)} الحفظ والتحقق</h3>
            <p>لكل ملف في المكتبة بصمة SHA-256 مسجلة في الفهرس، ويمكن التحقق من سلامة أي نسخة بمقارنة البصمة.</p>
            <ul>
              <li>النص القرآني والحديثي والفهرس كلها ملفات ثابتة تعمل دون إنترنت.</li>
              <li>المخطوطات المضافة تحمل بيانات مصدرها الأصلي ومكتبتها الحافظة، ونسخها مصوّرة بدقة من المؤسسات المذكورة.</li>
              <li>تُعاد قراءة النصوص واستخراج البيانات آليًا؛ نرحب بتصحيح أي خطأ مع الإشارة إلى المصدر.</li>
            </ul>
            <a href="data/manifest.csv" download>${icon("download", 12)} تنزيل فهرس البصمات</a>
          </article>
        </div>

        <div class="principles">
          <div class="principle"><strong>حفظ</strong><span>نسخ موثوقة وبصمات تحقق لكل ملف، وعمل دون إنترنت لا يعتمد على خدمة خارجية.</span></div>
          <div class="principle"><strong>إسناد</strong><span>نسبة كل قول لصاحبه، وكل كتاب لمصدره، وكل ترجمة لمترجمها.</span></div>
          <div class="principle"><strong>أمانة</strong><span>لا نجتزئ النصوص ولا نغيرها، ونفرّق بين النص الأصلي والشرح والترجمة.</span></div>
        </div>

        <div class="legal-note">
          <strong>حقوق الطبع:</strong> كتب المكتبة المحلية المنقولة من Internet Archive لأغراض التعلم والاستخدام الشخصي، وحقوق الطبع والنشر لأصحابها ودور النشر الأصلية، ويُنصح بشراء الطبعات الورقية عند الحاجة. أما الملفات المستضافة في هذا المستودع فمقصورة على ما يحمل ترخيصًا مفتوحًا أو علامة ملك عام، مع رابط الترخيص لكل ملف. إذا كنت صاحب حق وتعتقد أن ملفًا مستضافًا يخالف ذلك فتواصل معنا عبر صفحة المستودع لمراجعته.
        </div>
      </div>`;

    try {
      const data = await loadScript("data/library.js", "ALMUSLIM_LIBRARY");
      if (token !== routeSeq) return;
      const list = $("#openLicenseList");
      if (!list) return;
      const hosted = (data.items || []).filter((i) => i.hosted);
      list.innerHTML = hosted
        .map(
          (b) =>
            `<li><a href="${esc(b.file)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:600">${esc(b.title)}</a> — ${esc(b.license || "")}${b.source ? ` · <a href="${esc(b.source)}" target="_blank" rel="noopener">المصدر</a>` : ""}</li>`
        )
        .join("");
    } catch {}
  }

  /* ======================================================================== */
  /*                                 ROUTER                                   */
  /* ======================================================================== */
  let routeSeq = 0;
  function navigate(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }

  function setActiveNav(view) {
    $$(".main-nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === view));
    document.title = `${VIEW_LABEL[view] || "المكتبة"} — المسلم`;
  }

  async function route() {
    const token = ++routeSeq;
    const raw = location.hash.replace(/^#\/?/, "");
    const parts = raw ? raw.split("/").filter(Boolean).map(decodeURIComponent) : [];
    const view = parts[0] || "home";
    setActiveNav(view);
    closeMenu();
    closeModal();
    window.scrollTo({ top: 0, behavior: "auto" });
    try {
      if (view === "quran") await renderQuran(token, parts);
      else if (view === "hadith") await renderHadith(token, parts);
      else if (view === "library") await renderLibrary(token);
      else if (view === "khutbah") await renderKhutbah(token);
      else if (view === "sources") await renderSources(token);
      else await renderHome(token);
    } catch (err) {
      console.error(err);
      if (token === routeSeq) app.innerHTML = errorBlock("حدث خطأ غير متوقع أثناء فتح هذه الصفحة.");
    }
  }

  /* ======================================================================== */
  /*                                 INIT                                     */
  /* ======================================================================== */
  function closeMenu() {
    mainNav.classList.remove("open");
    const btn = $("#menuToggle");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function init() {
    const initialTheme = LS.get("theme", "light");
    applyTheme(initialTheme === "dark" ? "dark" : "light");
    const qfont = Number(LS.get("quranFont", 30)) || 30;
    document.documentElement.style.setProperty("--quran-size", qfont + "px");

    $("#themeToggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      LS.set("theme", next);
      applyTheme(next);
    });

    $("#menuToggle").addEventListener("click", (e) => {
      const open = mainNav.classList.toggle("open");
      e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mainNav.addEventListener("click", (e) => {
      if (e.target.closest("a")) closeMenu();
    });
    document.addEventListener("click", (e) => {
      if (mainNav.classList.contains("open") && !e.target.closest(".site-header")) closeMenu();
    });

    const toTop = $("#toTop");
    window.addEventListener(
      "scroll",
      () => {
        toTop.classList.toggle("visible", window.scrollY > 520);
      },
      { passive: true }
    );
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    const yearEl = $("#footerYear");
    if (yearEl) yearEl.textContent = "· " + new Date().getFullYear();

    window.addEventListener("hashchange", route);
    route();
  }

  init();
})();

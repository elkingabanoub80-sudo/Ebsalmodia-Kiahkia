(function () {
  "use strict";

  const FONTS = {
    naskh: '"Noto Naskh Arabic", "Traditional Arabic", "Amiri", serif',
    cairo: '"Cairo", "Segoe UI", Tahoma, sans-serif',
    amiri: '"Amiri", "Traditional Arabic", serif',
    tajawal: '"Tajawal", "Segoe UI", sans-serif',
    scheherazade: '"Scheherazade New", "Traditional Arabic", serif'
  };

  const DEFAULT_SETTINGS = {
    fontSize: 26,
    fontFamily: "naskh",
    arColor: "#ffffff",
    moColor: "#f5c542",
    darkMode: true,
    bgImage: true,
    bgBlur: 8,
    bgDarkness: 70,
    flipDir: "rtl"
  };

  const SETTINGS_KEY = "ebsalmodia_settings_v1";
  const PROGRESS_PREFIX = "ebsalmodia_progress_";
  const EDITS_PREFIX = "ebsalmodia_edits_";
  const CUSTOM_BG_KEY = "ebsalmodia_custom_bg_v1";
  const CUSTOM_SECTIONS_PREFIX = "ebsalmodia_custom_secs_";

  let settings = loadSettings();
  let currentBook = null;
  let currentPageIdx = 0; // 0-based
  let tocMode = "sections"; // 'sections' | 'text'

  // DOM Elements
  const splashScreen = document.getElementById("splash-screen");
  const libraryView = document.getElementById("library-view");
  const readerView = document.getElementById("reader-view");
  const booksGrid = document.getElementById("books-grid");

  const readerBookTitle = document.getElementById("reader-book-title");
  const readerSectionTitle = document.getElementById("reader-section-title");
  const pageContainer = document.getElementById("page-container");
  const pageContent = document.getElementById("page-content");
  const pageSlider = document.getElementById("page-slider");
  const lblCurrentPage = document.getElementById("lbl-current-page");
  const lblTotalPages = document.getElementById("lbl-total-pages");

  const tocModal = document.getElementById("toc-modal");
  const tocSearchInput = document.getElementById("toc-search-input");
  const tocList = document.getElementById("toc-list");
  const tabTocSections = document.getElementById("tab-toc-sections");
  const tabTocText = document.getElementById("tab-toc-text");

  const settingsModal = document.getElementById("settings-modal");
  const setFontSize = document.getElementById("set-font-size");
  const setFontSizeNum = document.getElementById("set-font-size-num");
  const lblFontSize = document.getElementById("lbl-font-size");

  const editModal = document.getElementById("edit-modal");
  const editPageBadge = document.getElementById("edit-page-badge");
  const editSectionInput = document.getElementById("edit-section-input");
  const editArInput = document.getElementById("edit-ar-input");
  const editMoGroup = document.getElementById("edit-mo-group");
  const editMoInput = document.getElementById("edit-mo-input");
  const setFontFamily = document.getElementById("set-font-family");
  const setArColor = document.getElementById("set-ar-color");
  const setMoColor = document.getElementById("set-mo-color");
  const setDarkMode = document.getElementById("set-dark-mode");
  const setBgImage = document.getElementById("set-bg-image");
  const bgControlsBox = document.getElementById("bg-controls-box");
  const setBgFile = document.getElementById("set-bg-file");
  const btnClearBg = document.getElementById("btn-clear-bg");
  const setBgBlur = document.getElementById("set-bg-blur");
  const lblBgBlur = document.getElementById("lbl-bg-blur");
  const setBgDarkness = document.getElementById("set-bg-darkness");
  const lblBgDarkness = document.getElementById("lbl-bg-darkness");
  const setFlipDir = document.getElementById("set-flip-dir");

  function loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      return Object.assign({}, DEFAULT_SETTINGS, saved);
    } catch (e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  function applySettings() {
    const root = document.documentElement;
    root.style.setProperty("--reader-size", settings.fontSize + "px");
    root.style.setProperty("--reader-font", FONTS[settings.fontFamily] || FONTS.naskh);
    root.style.setProperty("--ar-color", settings.arColor);
    root.style.setProperty("--mo-color", settings.moColor);

    if (settings.darkMode) {
      document.body.classList.add("dark-mode");
      document.body.classList.remove("light-mode");
    } else {
      document.body.classList.remove("dark-mode");
      document.body.classList.add("light-mode");
    }

    let customBg = null;
    try { customBg = localStorage.getItem(CUSTOM_BG_KEY); } catch (e) {}
    const activeBg = settings.bgImage !== false;
    if (activeBg && (customBg !== "none")) {
      document.body.classList.add("bg-image-enabled");
      if (customBg && customBg.startsWith("data:")) {
        root.style.setProperty("--bg-img-url", `url("${customBg}")`);
      } else {
        root.style.setProperty("--bg-img-url", 'url("assets/bg-virgin-mary.jpg")');
      }
    } else {
      document.body.classList.remove("bg-image-enabled");
    }

    const blurVal = typeof settings.bgBlur === "number" ? settings.bgBlur : 8;
    const darkVal = typeof settings.bgDarkness === "number" ? settings.bgDarkness : 70;
    root.style.setProperty("--bg-img-blur", blurVal + "px");
    root.style.setProperty("--bg-img-darkness", (darkVal / 100).toFixed(2));

    if (setBgImage) setBgImage.checked = activeBg;
    if (setBgBlur) setBgBlur.value = blurVal;
    if (lblBgBlur) lblBgBlur.textContent = blurVal + "px";
    if (setBgDarkness) setBgDarkness.value = darkVal;
    if (lblBgDarkness) lblBgDarkness.textContent = darkVal + "%";
    if (bgControlsBox) {
      if (settings.darkMode && activeBg) bgControlsBox.classList.remove("hidden");
      else bgControlsBox.classList.add("hidden");
    }

    setFontSize.value = settings.fontSize;
    if (setFontSizeNum) setFontSizeNum.value = settings.fontSize;
    lblFontSize.textContent = settings.fontSize;
    setFontFamily.value = settings.fontFamily;
    setArColor.value = settings.arColor;
    setMoColor.value = settings.moColor;
    setDarkMode.checked = !!settings.darkMode;
    setFlipDir.value = settings.flipDir;
  }

  function loadBookEdits(bookId) {
    try {
      return JSON.parse(localStorage.getItem(EDITS_PREFIX + bookId) || "{}");
    } catch (e) {
      return {};
    }
  }

  function savePageEdit(bookId, pageNum, editedFields) {
    try {
      const edits = loadBookEdits(bookId);
      edits[String(pageNum)] = editedFields;
      localStorage.setItem(EDITS_PREFIX + bookId, JSON.stringify(edits));
    } catch (e) {}
  }

  function resetPageEdit(bookId, pageNum) {
    try {
      const edits = loadBookEdits(bookId);
      delete edits[String(pageNum)];
      localStorage.setItem(EDITS_PREFIX + bookId, JSON.stringify(edits));
    } catch (e) {}
  }

  function getEffectivePage(bookId, rawPage) {
    if (!rawPage) return rawPage;
    const edits = loadBookEdits(bookId);
    const custom = edits[String(rawPage.p)];
    if (!custom) return rawPage;
    return Object.assign({}, rawPage, custom);
  }


  function loadCustomSections(bookId) {
    try {
      return JSON.parse(localStorage.getItem(CUSTOM_SECTIONS_PREFIX + bookId) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveCustomSections(bookId, list) {
    try {
      localStorage.setItem(CUSTOM_SECTIONS_PREFIX + bookId, JSON.stringify(list));
    } catch (e) {}
  }

  function buildEffectiveBook(bookId) {
    const rawBook = (window.EBSALMODIA_BOOKS || {})[bookId];
    if (!rawBook) return null;
    const customSecs = loadCustomSections(bookId);
    let pages = rawBook.pages.map((p) => Object.assign({}, p));

    customSecs.forEach((sec) => {
      const insertAfterTitle = sec.afterTitle || "";
      let insertIdx = 0;
      if (insertAfterTitle === "__END__") {
        insertIdx = pages.length;
      } else if (insertAfterTitle === "__START__") {
        insertIdx = 0;
      } else {
        // Find the last page belonging to insertAfterTitle
        let lastMatch = -1;
        for (let i = 0; i < pages.length; i++) {
          if (pages[i].s === insertAfterTitle) lastMatch = i;
        }
        insertIdx = lastMatch >= 0 ? lastMatch + 1 : pages.length;
      }

      const newPages = (sec.pages || []).map((cp) => ({
        p: 0,
        s: sec.title,
        t: sec.type || "madaih",
        ar: cp.ar || "",
        mo: cp.mo || "",
        customSecId: sec.id
      }));
      pages.splice(insertIdx, 0, ...newPages);
    });

    // Renumber pages & rebuild TOC
    const toc = [];
    let lastSec = null;
    pages.forEach((pg, idx) => {
      pg.p = idx + 1;
      if (pg.s && pg.s !== lastSec) {
        toc.push({ title: pg.s, page: pg.p, customSecId: pg.customSecId || null });
        lastSec = pg.s;
      }
    });

    return {
      id: rawBook.id,
      title: rawBook.title,
      shortTitle: rawBook.shortTitle,
      totalPages: pages.length,
      toc: toc,
      pages: pages
    };
  }

  function getSavedPage(bookId) {
    try {
      const val = parseInt(localStorage.getItem(PROGRESS_PREFIX + bookId), 10);
      return isNaN(val) || val < 1 ? 1 : val;
    } catch (e) {
      return 1;
    }
  }

  function saveBookPage(bookId, pageNum) {
    try {
      localStorage.setItem(PROGRESS_PREFIX + bookId, String(pageNum));
    } catch (e) {}
  }

  function renderLibrary() {
    const meta = window.EBSALMODIA_META || [];
    booksGrid.innerHTML = "";
    meta.forEach((book) => {
      const eff = buildEffectiveBook(book.id);
      const totalP = eff ? eff.totalPages : book.totalPages;
      const totalT = eff ? eff.toc.length : book.tocCount;
      const lastPage = Math.min(getSavedPage(book.id), totalP);
      const pct = Math.round((lastPage / totalP) * 100);
      const card = document.createElement("div");
      card.className = "book-card";
      card.innerHTML = `
        <div class="book-card-top">
          <span class="book-day-badge">${escapeHtml(book.shortTitle)}</span>
          <span class="book-last-page">صفحة ${lastPage}</span>
        </div>
        <div class="book-title">${escapeHtml(book.title)}</div>
        <div class="book-meta">
          <span>${totalP} صفحة</span>
          <span>${totalT} قسم</span>
        </div>
        <div class="book-progress-bar">
          <div class="book-progress-fill" style="width:${pct}%"></div>
        </div>
      `;
      card.addEventListener("click", () => openBook(book.id));
      booksGrid.appendChild(card);
    });
  }

  function openBook(bookId) {
    const bookData = buildEffectiveBook(bookId);
    if (!bookData) return;
    currentBook = bookData;
    const saved = getSavedPage(bookId);
    currentPageIdx = Math.max(0, Math.min(saved - 1, bookData.pages.length - 1));

    libraryView.classList.add("hidden");
    readerView.classList.remove("hidden");
    document.body.classList.remove("controls-visible");

    readerBookTitle.textContent = bookData.title;
    pageSlider.min = 1;
    pageSlider.max = bookData.pages.length;
    lblTotalPages.textContent = bookData.pages.length;

    renderPage("none");
  }

  function backToLibrary() {
    readerView.classList.add("hidden");
    libraryView.classList.remove("hidden");
    document.body.classList.remove("controls-visible");
    renderLibrary();
  }

  function renderPage(direction) {
    if (!currentBook) return;
    const page = getEffectivePage(currentBook.id, currentBook.pages[currentPageIdx]);
    if (!page) return;

    saveBookPage(currentBook.id, page.p);
    readerSectionTitle.textContent = page.s || "";
    pageSlider.value = page.p;
    lblCurrentPage.textContent = page.p;

    let html = "";
    if (page.t === "bi") {
      html = `
        <div class="bilingual-grid">
          <div class="col-ar">${escapeHtml(page.ar)}</div>
          <div class="col-divider" aria-hidden="true"></div>
          <div class="col-mo">${escapeHtml(page.mo)}</div>
        </div>
      `;
    } else if (page.t === "madaih") {
      const lines = page.ar.split("\n").map((l) => `<div class="madaih-line">${escapeHtml(l)}</div>`).join("");
      html = `<div class="madaih-box">${lines}</div>`;
    } else {
      html = `<div class="ar-only-box">${escapeHtml(page.ar)}</div>`;
    }

    pageContent.classList.remove("wipe-from-left", "wipe-from-right");
    void pageContent.offsetWidth; // trigger reflow
    pageContent.innerHTML = html;
    pageContainer.scrollTop = 0;

    if (direction === "next") {
      pageContent.classList.add(settings.flipDir === "rtl" ? "wipe-from-left" : "wipe-from-right");
    } else if (direction === "prev") {
      pageContent.classList.add(settings.flipDir === "rtl" ? "wipe-from-right" : "wipe-from-left");
    }
  }

  function goNext() {
    if (!currentBook) return;
    if (currentPageIdx < currentBook.pages.length - 1) {
      currentPageIdx++;
      renderPage("next");
    }
  }

  function goPrev() {
    if (!currentBook) return;
    if (currentPageIdx > 0) {
      currentPageIdx--;
      renderPage("prev");
    }
  }

  function goToPage(pageNum) {
    if (!currentBook) return;
    const target = Math.max(0, Math.min(pageNum - 1, currentBook.pages.length - 1));
    const dir = target > currentPageIdx ? "next" : target < currentPageIdx ? "prev" : "none";
    currentPageIdx = target;
    renderPage(dir);
  }

  // Flip direction helper for tap zones & swipes
  function handleSideTap(side) {
    // side is 'right' or 'left'
    if (settings.flipDir === "rtl") {
      // RTL: tap left = next, tap right = prev
      if (side === "left") goNext();
      else goPrev();
    } else {
      // LTR: tap right = next, tap left = prev
      if (side === "right") goNext();
      else goPrev();
    }
  }

  // TOC & Search
  function openToc() {
    if (!currentBook) return;
    tocSearchInput.value = "";
    renderTocList();
    tocModal.classList.remove("hidden");
    setTimeout(() => tocSearchInput.focus(), 60);
  }

  function renderTocList() {
    if (!currentBook) return;
    const q = tocSearchInput.value.trim().toLowerCase();
    tocList.innerHTML = "";
    const curPageNum = currentBook.pages[currentPageIdx]?.p || 1;

    if (tocMode === "sections") {
      const items = currentBook.toc.filter((item) => !q || item.title.toLowerCase().includes(q));
      if (!items.length) {
        tocList.innerHTML = `<div class="toc-item"><span class="toc-item-title">لا توجد نتائج مطابقة في الفهرس</span></div>`;
        return;
      }
      items.forEach((item, i) => {
        const nextItemPage = items[i + 1] ? items[i + 1].page : currentBook.pages.length + 1;
        const isActive = !q && curPageNum >= item.page && curPageNum < nextItemPage;
        const div = document.createElement("div");
        div.className = "toc-item" + (isActive ? " active-sec" : "");
        div.innerHTML = `
          <span class="toc-item-title">${escapeHtml(item.title)}</span>
          <div class="drawer-header-actions">
            ${item.customSecId ? `<button type="button" class="toc-del-btn" data-del-sec="${escapeHtml(item.customSecId)}" title="حذف القسم">🗑</button>` : ""}
            <span class="toc-item-page">ص ${item.page}</span>
          </div>
        `;
        const delBtn = div.querySelector("[data-del-sec]");
        if (delBtn) {
          delBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            const cid = delBtn.getAttribute("data-del-sec");
            const list = loadCustomSections(currentBook.id).filter((x) => x.id !== cid);
            saveCustomSections(currentBook.id, list);
            currentBook = buildEffectiveBook(currentBook.id);
            currentPageIdx = Math.min(currentPageIdx, currentBook.pages.length - 1);
            pageSlider.max = currentBook.pages.length;
            lblTotalPages.textContent = currentBook.pages.length;
            renderPage("none");
            renderTocList();
          });
        }
        div.addEventListener("click", () => {
          tocModal.classList.add("hidden");
          goToPage(item.page);
        });
        tocList.appendChild(div);
      });
    } else {
      // Full-text search across book pages
      if (!q) {
        tocList.innerHTML = `<div class="toc-item"><span class="toc-item-title">اكتب كلمة للبحث في نصوص الكتاب...</span></div>`;
        return;
      }
      const matches = [];
      for (const rawP of currentBook.pages) {
        const p = getEffectivePage(currentBook.id, rawP);
        const combined = (p.s + " " + p.ar + " " + p.mo).toLowerCase();
        if (combined.includes(q)) {
          matches.push(p);
          if (matches.length >= 80) break;
        }
      }
      if (!matches.length) {
        tocList.innerHTML = `<div class="toc-item"><span class="toc-item-title">لا توجد نتائج مطابقة في النصوص</span></div>`;
        return;
      }
      matches.forEach((p) => {
        const snippet = (p.ar || p.mo || "").replace(/\n+/g, " ").slice(0, 75);
        const div = document.createElement("div");
        div.className = "toc-item";
        div.innerHTML = `
          <div>
            <div class="toc-item-title">${escapeHtml(p.s || "صفحة " + p.p)}</div>
            <div class="toc-item-snippet">${escapeHtml(snippet)}...</div>
          </div>
          <span class="toc-item-page">ص ${p.p}</span>
        `;
        div.addEventListener("click", () => {
          tocModal.classList.add("hidden");
          goToPage(p.p);
        });
        tocList.appendChild(div);
      });
    }
  }

  // Fullscreen & Immersive Landscape Handling
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      document.body.classList.add("immersive-mode");
      document.body.classList.remove("controls-visible");
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      document.body.classList.remove("immersive-mode", "controls-visible");
    }
  }

  function syncFullscreenState() {
    const isFs = !!document.fullscreenElement ||
      (window.innerHeight >= screen.height - 2 && window.innerWidth >= screen.width - 2);
    if (isFs) {
      document.body.classList.add("immersive-mode");
    } else {
      document.body.classList.remove("immersive-mode", "controls-visible");
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Event Listeners
  document.getElementById("btn-back-lib").addEventListener("click", backToLibrary);
  document.getElementById("btn-open-toc").addEventListener("click", openToc);
  document.getElementById("btn-close-toc").addEventListener("click", () => tocModal.classList.add("hidden"));
  tocModal.addEventListener("click", (e) => { if (e.target === tocModal) tocModal.classList.add("hidden"); });

  tocSearchInput.addEventListener("input", renderTocList);
  tabTocSections.addEventListener("click", () => {
    tocMode = "sections";
    tabTocSections.classList.add("active");
    tabTocText.classList.remove("active");
    renderTocList();
  });
  tabTocText.addEventListener("click", () => {
    tocMode = "text";
    tabTocText.classList.add("active");
    tabTocSections.classList.remove("active");
    renderTocList();
  });

  // Settings events
  document.getElementById("btn-lib-settings").addEventListener("click", () => settingsModal.classList.remove("hidden"));
  document.getElementById("btn-reader-settings").addEventListener("click", () => settingsModal.classList.remove("hidden"));
  document.getElementById("btn-close-settings").addEventListener("click", () => settingsModal.classList.add("hidden"));
  settingsModal.addEventListener("click", (e) => { if (e.target === settingsModal) settingsModal.classList.add("hidden"); });

  setFontSize.addEventListener("input", () => {
    settings.fontSize = parseInt(setFontSize.value, 10);
    saveSettings();
    applySettings();
  });
  document.getElementById("btn-font-dec").addEventListener("click", () => {
    settings.fontSize = Math.max(16, settings.fontSize - 2);
    saveSettings();
    applySettings();
  });
  document.getElementById("btn-font-inc").addEventListener("click", () => {
    settings.fontSize = Math.min(100, settings.fontSize + 2);
    saveSettings();
    applySettings();
  });

  if (setFontSizeNum) {
    setFontSizeNum.addEventListener("input", () => {
      const v = parseInt(setFontSizeNum.value, 10);
      if (!isNaN(v)) {
        settings.fontSize = Math.max(16, Math.min(100, v));
        saveSettings();
        applySettings();
      }
    });
  }

  // Edit Page Text Modal
  function openEditModal() {
    if (!currentBook) return;
    const page = getEffectivePage(currentBook.id, currentBook.pages[currentPageIdx]);
    if (!page) return;
    editPageBadge.textContent = "ص " + page.p;
    editSectionInput.value = page.s || "";
    editArInput.value = page.ar || "";
    editMoInput.value = page.mo || "";
    if (page.t === "bi" || (page.mo && page.mo.trim())) {
      editMoGroup.classList.remove("hidden");
    } else {
      editMoGroup.classList.add("hidden");
    }
    editModal.classList.remove("hidden");
  }

  document.getElementById("btn-edit-page").addEventListener("click", openEditModal);
  document.getElementById("btn-close-edit").addEventListener("click", () => editModal.classList.add("hidden"));
  editModal.addEventListener("click", (e) => { if (e.target === editModal) editModal.classList.add("hidden"); });

  document.getElementById("btn-save-edit").addEventListener("click", () => {
    if (!currentBook) return;
    const rawPage = currentBook.pages[currentPageIdx];
    if (!rawPage) return;
    savePageEdit(currentBook.id, rawPage.p, {
      s: editSectionInput.value.trim(),
      ar: editArInput.value,
      mo: editMoInput.value
    });
    editModal.classList.add("hidden");
    renderPage("none");
  });

  document.getElementById("btn-reset-edit").addEventListener("click", () => {
    if (!currentBook) return;
    const rawPage = currentBook.pages[currentPageIdx];
    if (!rawPage) return;
    resetPageEdit(currentBook.id, rawPage.p);
    editModal.classList.add("hidden");
    renderPage("none");
  });

  setFontFamily.addEventListener("change", () => {
    settings.fontFamily = setFontFamily.value;
    saveSettings();
    applySettings();
  });
  setArColor.addEventListener("input", () => {
    settings.arColor = setArColor.value;
    saveSettings();
    applySettings();
  });
  setMoColor.addEventListener("input", () => {
    settings.moColor = setMoColor.value;
    saveSettings();
    applySettings();
  });
  document.querySelectorAll(".swatches .swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.parentElement.dataset.target;
      settings[target] = btn.dataset.color;
      saveSettings();
      applySettings();
    });
  });
  if (setBgImage) {
    setBgImage.addEventListener("change", () => {
      settings.bgImage = setBgImage.checked;
      if (settings.bgImage) {
        try {
          if (localStorage.getItem(CUSTOM_BG_KEY) === "none") {
            localStorage.removeItem(CUSTOM_BG_KEY);
          }
        } catch (e) {}
      }
      saveSettings();
      applySettings();
    });
  }
  if (setBgBlur) {
    setBgBlur.addEventListener("input", () => {
      settings.bgBlur = parseInt(setBgBlur.value, 10);
      saveSettings();
      applySettings();
    });
  }
  if (setBgDarkness) {
    setBgDarkness.addEventListener("input", () => {
      settings.bgDarkness = parseInt(setBgDarkness.value, 10);
      saveSettings();
      applySettings();
    });
  }
  // Interactive Image Cropper
  const cropModal = document.getElementById("crop-modal");
  const cropStage = document.getElementById("crop-stage");
  const cropCanvas = document.getElementById("crop-canvas");
  const cropZoom = document.getElementById("crop-zoom");
  let cropImg = null;
  let cropAspect = window.innerWidth / Math.max(1, window.innerHeight);
  let cropScale = 1;
  let cropOffX = 0;
  let cropOffY = 0;
  let cropDragging = false;
  let cropLastX = 0;
  let cropLastY = 0;

  function setupCropCanvasSize() {
    const maxW = Math.min(500, window.innerWidth - 64);
    const maxH = 270;
    let cw = maxW;
    let ch = Math.round(cw / cropAspect);
    if (ch > maxH) {
      ch = maxH;
      cw = Math.round(ch * cropAspect);
    }
    cropCanvas.width = Math.max(120, cw);
    cropCanvas.height = Math.max(120, ch);
    drawCropPreview();
  }

  function drawCropPreview() {
    if (!cropImg) return;
    const ctx = cropCanvas.getContext("2d");
    const cw = cropCanvas.width;
    const ch = cropCanvas.height;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cw, ch);

    const baseScale = Math.max(cw / cropImg.width, ch / cropImg.height);
    const s = baseScale * cropScale;
    const drawW = cropImg.width * s;
    const drawH = cropImg.height * s;
    const maxOffX = Math.max(0, (drawW - cw) / 2);
    const maxOffY = Math.max(0, (drawH - ch) / 2);
    cropOffX = Math.max(-maxOffX, Math.min(maxOffX, cropOffX));
    cropOffY = Math.max(-maxOffY, Math.min(maxOffY, cropOffY));

    const dx = (cw - drawW) / 2 + cropOffX;
    const dy = (ch - drawH) / 2 + cropOffY;
    ctx.drawImage(cropImg, dx, dy, drawW, drawH);
  }

  document.querySelectorAll(".crop-aspect-row .toc-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".crop-aspect-row .toc-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.aspect;
      if (mode === "portrait") cropAspect = 9 / 16;
      else if (mode === "landscape") cropAspect = 16 / 9;
      else cropAspect = window.innerWidth / Math.max(1, window.innerHeight);
      setupCropCanvasSize();
    });
  });

  if (cropZoom) {
    cropZoom.addEventListener("input", () => {
      cropScale = parseFloat(cropZoom.value) || 1;
      drawCropPreview();
    });
  }

  function startCropDrag(x, y) { cropDragging = true; cropLastX = x; cropLastY = y; }
  function moveCropDrag(x, y) {
    if (!cropDragging) return;
    cropOffX += x - cropLastX;
    cropOffY += y - cropLastY;
    cropLastX = x;
    cropLastY = y;
    drawCropPreview();
  }
  function endCropDrag() { cropDragging = false; }

  cropStage.addEventListener("mousedown", (e) => startCropDrag(e.clientX, e.clientY));
  window.addEventListener("mousemove", (e) => moveCropDrag(e.clientX, e.clientY));
  window.addEventListener("mouseup", endCropDrag);
  cropStage.addEventListener("touchstart", (e) => {
    if (e.touches[0]) startCropDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  cropStage.addEventListener("touchmove", (e) => {
    if (e.touches[0]) moveCropDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  cropStage.addEventListener("touchend", endCropDrag);

  document.getElementById("btn-close-crop").addEventListener("click", () => cropModal.classList.add("hidden"));
  document.getElementById("btn-cancel-crop").addEventListener("click", () => cropModal.classList.add("hidden"));
  document.getElementById("btn-apply-crop").addEventListener("click", () => {
    if (!cropImg) return;
    const outMax = 1280;
    const cw = cropCanvas.width;
    const ch = cropCanvas.height;
    const ratio = cw / ch;
    const outW = ratio >= 1 ? outMax : Math.round(outMax * ratio);
    const outH = ratio >= 1 ? Math.round(outMax / ratio) : outMax;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const octx = outCanvas.getContext("2d");

    const baseScale = Math.max(cw / cropImg.width, ch / cropImg.height);
    const s = baseScale * cropScale;
    const drawW = cropImg.width * s;
    const drawH = cropImg.height * s;
    const dx = (cw - drawW) / 2 + cropOffX;
    const dy = (ch - drawH) / 2 + cropOffY;
    const scaleFactor = outW / cw;

    octx.drawImage(cropImg, dx * scaleFactor, dy * scaleFactor, drawW * scaleFactor, drawH * scaleFactor);
    const dataUrl = outCanvas.toDataURL("image/jpeg", 0.85);
    try {
      localStorage.setItem(CUSTOM_BG_KEY, dataUrl);
      settings.bgImage = true;
      saveSettings();
      applySettings();
      cropModal.classList.add("hidden");
    } catch (err) {
      alert("حجم الصورة كبير جداً، جرب تصغيرها.");
    }
  });

  if (setBgFile) {
    setBgFile.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          cropImg = img;
          cropScale = 1;
          cropOffX = 0;
          cropOffY = 0;
          cropZoom.value = "1";
          cropAspect = window.innerWidth / Math.max(1, window.innerHeight);
          cropModal.classList.remove("hidden");
          setupCropCanvasSize();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      setBgFile.value = "";
    });
  }

  // Add Custom Section / Madaih Modal
  const addSecModal = document.getElementById("add-sec-modal");
  const newSecTitle = document.getElementById("new-sec-title");
  const newSecType = document.getElementById("new-sec-type");
  const newSecCount = document.getElementById("new-sec-count");
  const newSecAfter = document.getElementById("new-sec-after");
  const newSecPagesContainer = document.getElementById("new-sec-pages-container");

  function renderNewSecPageInputs() {
    const count = Math.max(1, Math.min(50, parseInt(newSecCount.value, 10) || 1));
    const isBi = newSecType.value === "bi";
    const existing = [];
    newSecPagesContainer.querySelectorAll(".new-sec-page-card").forEach((card) => {
      existing.push({
        ar: card.querySelector(".new-ar")?.value || "",
        mo: card.querySelector(".new-mo")?.value || ""
      });
    });

    newSecPagesContainer.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const prev = existing[i] || { ar: "", mo: "" };
      const card = document.createElement("div");
      card.className = "new-sec-page-card";
      card.innerHTML = `
        <div class="new-sec-page-label">صفحة ${i + 1}</div>
        <textarea class="edit-textarea new-ar" rows="3" placeholder="${isBi ? "النص العربي..." : "اكتب النص أو الربع هنا..."}">${escapeHtml(prev.ar)}</textarea>
        ${isBi ? `<textarea class="edit-textarea new-mo" rows="3" placeholder="النص المعرب...">${escapeHtml(prev.mo)}</textarea>` : ""}
      `;
      newSecPagesContainer.appendChild(card);
    }
  }

  function openAddSecModal() {
    if (!currentBook) return;
    newSecTitle.value = "";
    newSecType.value = "madaih";
    newSecCount.value = "4";

    // Populate "after which section" dropdown
    newSecAfter.innerHTML = "";
    const optStart = document.createElement("option");
    optStart.value = "__START__";
    optStart.textContent = "في بداية الكتاب";
    newSecAfter.appendChild(optStart);

    const curPageNum = currentBook.pages[currentPageIdx]?.p || 1;
    let currentSecTitle = "";
    currentBook.toc.forEach((t, idx) => {
      const nextP = currentBook.toc[idx + 1] ? currentBook.toc[idx + 1].page : currentBook.pages.length + 1;
      if (curPageNum >= t.page && curPageNum < nextP) currentSecTitle = t.title;
      const opt = document.createElement("option");
      opt.value = t.title;
      opt.textContent = "بعد: " + t.title + (currentBook.toc[idx + 1] ? " (قبل: " + currentBook.toc[idx + 1].title + ")" : "");
      newSecAfter.appendChild(opt);
    });

    const optEnd = document.createElement("option");
    optEnd.value = "__END__";
    optEnd.textContent = "في نهاية الكتاب";
    newSecAfter.appendChild(optEnd);

    if (currentSecTitle) newSecAfter.value = currentSecTitle;
    renderNewSecPageInputs();
    addSecModal.classList.remove("hidden");
  }

  document.getElementById("btn-open-add-sec").addEventListener("click", () => {
    tocModal.classList.add("hidden");
    openAddSecModal();
  });
  document.getElementById("btn-close-add-sec").addEventListener("click", () => addSecModal.classList.add("hidden"));
  document.getElementById("btn-cancel-new-sec").addEventListener("click", () => addSecModal.classList.add("hidden"));
  newSecType.addEventListener("change", renderNewSecPageInputs);
  newSecCount.addEventListener("input", renderNewSecPageInputs);

  document.getElementById("btn-save-new-sec").addEventListener("click", () => {
    if (!currentBook) return;
    const title = newSecTitle.value.trim();
    if (!title) {
      alert("من فضلك اكتب اسم القسم أولاً.");
      newSecTitle.focus();
      return;
    }
    const pagesData = [];
    newSecPagesContainer.querySelectorAll(".new-sec-page-card").forEach((card) => {
      pagesData.push({
        ar: card.querySelector(".new-ar")?.value || "",
        mo: card.querySelector(".new-mo")?.value || ""
      });
    });

    const list = loadCustomSections(currentBook.id);
    const secId = "csec_" + Date.now();
    list.push({
      id: secId,
      title: title,
      type: newSecType.value,
      afterTitle: newSecAfter.value,
      pages: pagesData
    });
    saveCustomSections(currentBook.id, list);

    currentBook = buildEffectiveBook(currentBook.id);
    const firstNewIdx = currentBook.pages.findIndex((p) => p.customSecId === secId);
    currentPageIdx = firstNewIdx >= 0 ? firstNewIdx : 0;
    pageSlider.max = currentBook.pages.length;
    lblTotalPages.textContent = currentBook.pages.length;

    addSecModal.classList.add("hidden");
    renderPage("next");
  });
  if (btnClearBg) {
    btnClearBg.addEventListener("click", () => {
      try { localStorage.setItem(CUSTOM_BG_KEY, "none"); } catch (e) {}
      settings.bgImage = false;
      saveSettings();
      applySettings();
    });
  }
  setDarkMode.addEventListener("change", () => {
    settings.darkMode = setDarkMode.checked;
    // Auto-adjust default text color if still at opposite extreme
    if (!settings.darkMode && settings.arColor.toLowerCase() === "#ffffff") {
      settings.arColor = "#1a1410";
      if (settings.moColor.toLowerCase() === "#f5c542") settings.moColor = "#8b0000";
    } else if (settings.darkMode && settings.arColor.toLowerCase() === "#1a1410") {
      settings.arColor = "#ffffff";
      if (settings.moColor.toLowerCase() === "#8b0000") settings.moColor = "#f5c542";
    }
    saveSettings();
    applySettings();
  });
  setFlipDir.addEventListener("change", () => {
    settings.flipDir = setFlipDir.value;
    saveSettings();
  });
  // Backup Export & Import (All ebsalmodia_* keys)
  const btnExportBackup = document.getElementById("btn-export-backup");
  const inpImportBackup = document.getElementById("inp-import-backup");

  if (btnExportBackup) {
    btnExportBackup.addEventListener("click", () => {
      const data = {};
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("ebsalmodia_")) {
            data[k] = localStorage.getItem(k);
          }
        }
      } catch (e) {}
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "ebsalmodia-backup.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  if (inpImportBackup) {
    inpImportBackup.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed || typeof parsed !== "object") throw new Error("Invalid");
          Object.keys(parsed).forEach((k) => {
            if (k.startsWith("ebsalmodia_") && typeof parsed[k] === "string") {
              localStorage.setItem(k, parsed[k]);
            }
          });
          settings = loadSettings();
          applySettings();
          renderLibrary();
          if (currentBook) {
            currentBook = buildEffectiveBook(currentBook.id);
            currentPageIdx = Math.min(currentPageIdx, currentBook.pages.length - 1);
            pageSlider.max = currentBook.pages.length;
            lblTotalPages.textContent = currentBook.pages.length;
            renderPage("none");
          }
          alert("تم استيراد جميع الإعدادات والتعديلات بنجاح ✓");
        } catch (err) {
          alert("الملف غير صالح، تأكد من اختيار ملف ebsalmodia-backup.json");
        }
      };
      reader.readAsText(file, "utf-8");
      inpImportBackup.value = "";
    });
  }

  document.getElementById("btn-reset-settings").addEventListener("click", () => {
    settings = Object.assign({}, DEFAULT_SETTINGS);
    saveSettings();
    applySettings();
  });

  // Support number copy
  document.getElementById("btn-copy-support").addEventListener("click", function () {
    const num = "01212046124";
    if (navigator.clipboard) {
      navigator.clipboard.writeText(num).catch(() => {});
    }
    this.textContent = "تم النسخ ✓";
    setTimeout(() => { this.textContent = "نسخ الرقم"; }, 1800);
  });

  // Navigation buttons & slider
  document.getElementById("btn-next-page").addEventListener("click", goNext);
  document.getElementById("btn-prev-page").addEventListener("click", goPrev);
  pageSlider.addEventListener("input", () => {
    goToPage(parseInt(pageSlider.value, 10));
  });

  // Tap zones (right/center/left)
  document.getElementById("zone-prev").addEventListener("click", () => handleSideTap("right"));
  document.getElementById("zone-next").addEventListener("click", () => handleSideTap("left"));
  document.getElementById("zone-center").addEventListener("click", () => {
    document.body.classList.toggle("controls-visible");
  });

  // Swipe gestures on stage
  let touchStartX = 0;
  let touchStartY = 0;
  const stage = document.getElementById("reader-stage");
  stage.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    const dy = e.changedTouches[0].screenY - touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) handleSideTap("left");
      else handleSideTap("right");
    }
  }, { passive: true });

  // Fullscreen & Keyboard shortcuts (F11, Arrows, Space)
  document.getElementById("btn-lib-fullscreen").addEventListener("click", toggleFullscreen);
  document.getElementById("btn-reader-fullscreen").addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", syncFullscreenState);
  window.addEventListener("resize", syncFullscreenState);

  document.addEventListener("keydown", (e) => {
    if (e.key === "F11") {
      e.preventDefault();
      toggleFullscreen();
      return;
    }
    if (readerView.classList.contains("hidden")) return;
    if (!tocModal.classList.contains("hidden") || !settingsModal.classList.contains("hidden") || !editModal.classList.contains("hidden")) {
      if (e.key === "Escape") {
        tocModal.classList.add("hidden");
        settingsModal.classList.add("hidden");
        editModal.classList.add("hidden");
      }
      return;
    }
    if (e.key === "ArrowLeft") handleSideTap("left");
    else if (e.key === "ArrowRight") handleSideTap("right");
    else if (e.key === " " || e.key === "PageDown") { e.preventDefault(); goNext(); }
    else if (e.key === "PageUp") { e.preventDefault(); goPrev(); }
  });

  // Boot
  applySettings();
  renderLibrary();

  setTimeout(() => {
    splashScreen.classList.add("fade-out");
    libraryView.classList.remove("hidden");
  }, 1350);
  splashScreen.addEventListener("click", () => {
    splashScreen.classList.add("fade-out");
    libraryView.classList.remove("hidden");
  });
})();

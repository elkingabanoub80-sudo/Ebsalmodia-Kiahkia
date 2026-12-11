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
      const lastPage = Math.min(getSavedPage(book.id), book.totalPages);
      const pct = Math.round((lastPage / book.totalPages) * 100);
      const card = document.createElement("div");
      card.className = "book-card";
      card.innerHTML = `
        <div class="book-card-top">
          <span class="book-day-badge">${escapeHtml(book.shortTitle)}</span>
          <span class="book-last-page">صفحة ${lastPage}</span>
        </div>
        <div class="book-title">${escapeHtml(book.title)}</div>
        <div class="book-meta">
          <span>${book.totalPages} صفحة</span>
          <span>${book.tocCount} قسم</span>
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
    const bookData = (window.EBSALMODIA_BOOKS || {})[bookId];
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
          <span class="toc-item-page">ص ${item.page}</span>
        `;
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
  if (setBgFile) {
    setBgFile.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1400;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
          try {
            localStorage.setItem(CUSTOM_BG_KEY, dataUrl);
            settings.bgImage = true;
            saveSettings();
            applySettings();
          } catch (err) {
            alert("حجم الصورة كبير جداً، اختر صورة أصغر.");
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      setBgFile.value = "";
    });
  }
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

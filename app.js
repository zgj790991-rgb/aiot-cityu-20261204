/* AIoT Market Development Focus Group · Bespoke Bilingual Photo Archive */
(function () {
  // Open direct access (no passcode gate)
  const PASSCODE = "";
  const STORAGE_UNLOCK_KEY = "aiot_gallery_unlocked_20261204";
  const STORAGE_SAVED_KEY = "aiot_gallery_saved_20261204";
  const STORAGE_LANG_KEY = "aiot_gallery_lang_20261204";

  const I18N = {
    zh: {
      brandShort: "AIoT 焦點小組",
      navSlideshow: "投屏",
      navShare: "二維碼",
      langToggle: "EN",
      eventTitle: "AIoT 市場發展焦點小組會議",
      eventMeta: "2026年12月4日 · 香港城市大學 劉鳴煒學術樓 7-208 · 印尼及泰國市場專場",
      heroCta: "瀏覽精選照片",
      tabHighlights: "精選",
      tabAll: "全部",
      tabVenue: "全場",
      tabSaved: "已收藏",
      peopleHeading: "按嘉賓篩選",
      officialHeading: "官方合照與領袖留影",
      clearPerson: "顯示全部嘉賓",
      allGuests: "全部",
      emptySavedTitle: "暫未收藏任何照片",
      emptySavedDesc: "點開任意照片後點擊心形按鈕，即可整理專屬精選清單。",
      footerLeft: "香港城市大學 劉鳴煒學術樓 7-208 · 2026年12月4日",
      footerRight: "高清原圖供參會嘉賓留念分享",
      lbPlay: "自動播放",
      lbPause: "暫停播放",
      lbSavePick: "收藏",
      lbSavedPick: "已收藏",
      lbDownload: "儲存高清原圖",
      qrTitle: "分享活動相冊",
      copyLink: "複製連結",
      downloadPoster: "儲存分享海報",
      gateTitle: "活動相冊訪問驗證",
      gateDesc: "請輸入 4 位活動訪問口令以瀏覽及儲存高清照片",
      gateUnlock: "進入相冊",
      gateError: "口令不正確，請重新輸入",
      statusCount: (n) => `共 ${n} 張高清照片`,
      toastCopied: "連結已複製，可直接貼到微信或 WhatsApp",
      toastWeChatSave: "微信內請長按上方大圖，選擇「儲存到手機」即可下載高清原圖",
      toastDownloaded: "已開始下載高清原圖",
      toastPosterSaved: "分享海報已產生並下載",
      qrHint: (code) => (code ? `掃碼打開相冊 · 訪問口令：${code}` : "掃碼打開活動高清相冊"),
      posterSub: "2026年12月4日 · 香港城市大學 劉鳴煒學術樓 7-208",
      posterFoot: (code) => (code ? `長按識別二維碼瀏覽高清相冊 · 口令 ${code}` : "長按識別二維碼瀏覽及儲存高清照片"),
    },
    en: {
      brandShort: "AIoT Focus Group",
      navSlideshow: "Slideshow",
      navShare: "QR Share",
      langToggle: "繁",
      eventTitle: "AIoT Market Development Focus Group",
      eventMeta: "4 Dec 2026 · Room 7-208, Lau Ming Wai Academic Building, CityUHK · Indonesia & Thailand",
      heroCta: "Browse Highlights",
      tabHighlights: "Highlights",
      tabAll: "All",
      tabVenue: "Venue",
      tabSaved: "Saved",
      peopleHeading: "Filter by Guest",
      officialHeading: "Official Group & Leadership",
      clearPerson: "Show all guests",
      allGuests: "All",
      emptySavedTitle: "No saved photos yet",
      emptySavedDesc: "Open any photo and tap Save to build your personal selection.",
      footerLeft: "Room 7-208, Lau Ming Wai Academic Building, CityUHK · 4 Dec 2026",
      footerRight: "High-resolution archive for participating guests",
      lbPlay: "Autoplay",
      lbPause: "Pause",
      lbSavePick: "Save",
      lbSavedPick: "Saved",
      lbDownload: "Download HD",
      qrTitle: "Share Event Gallery",
      copyLink: "Copy Link",
      downloadPoster: "Save Poster",
      gateTitle: "Private Event Gallery",
      gateDesc: "Enter the 4-digit event passcode to view and save high-resolution photos.",
      gateUnlock: "Open Gallery",
      gateError: "Incorrect passcode. Please try again.",
      statusCount: (n) => `${n} high-resolution photos`,
      toastCopied: "Link copied to clipboard",
      toastWeChatSave: "In WeChat, press and hold the photo above to save the HD image.",
      toastDownloaded: "Downloading HD photo",
      toastPosterSaved: "Share poster downloaded",
      qrHint: (code) => (code ? `Scan to open gallery · Passcode: ${code}` : "Scan to open event photo gallery"),
      posterSub: "4 Dec 2026 · CityUHK Lau Ming Wai Academic Building 7-208",
      posterFoot: (code) => (code ? `Scan QR code for HD photos · Passcode ${code}` : "Scan QR code to view and save HD photos"),
    },
  };

  const state = {
    lang: localStorage.getItem(STORAGE_LANG_KEY) || "zh",
    view: "highlights",
    personId: null,
    saved: new Set(JSON.parse(localStorage.getItem(STORAGE_SAVED_KEY) || "[]")),
    data: null,
    filtered: [],
    lightboxIndex: -1,
    autoplayTimer: null,
    colCount: 0,
  };

  const el = {
    gate: document.getElementById("gate"),
    gateForm: document.getElementById("gate-form"),
    gateInput: document.getElementById("gate-input"),
    gateError: document.getElementById("gate-error"),
    topbar: document.getElementById("topbar"),
    btnLang: document.getElementById("btn-lang"),
    btnSlideshow: document.getElementById("btn-slideshow"),
    btnQr: document.getElementById("btn-qr"),
    segBtns: Array.from(document.querySelectorAll(".seg-btn")),
    countHighlights: document.getElementById("count-highlights"),
    countAll: document.getElementById("count-all"),
    countVenue: document.getElementById("count-venue"),
    countSaved: document.getElementById("count-saved"),
    status: document.getElementById("toolbar-status"),
    peopleStrip: document.getElementById("people-strip"),
    btnClearPerson: document.getElementById("btn-clear-person"),
    officialShowcase: document.getElementById("official-showcase"),
    officialPano: document.getElementById("official-pano"),
    officialTriptych: document.getElementById("official-triptych"),
    masonry: document.getElementById("masonry"),
    emptyState: document.getElementById("empty-state"),
    lightbox: document.getElementById("lightbox"),
    lbStage: document.getElementById("lb-stage"),
    lbImg: document.getElementById("lb-img"),
    lbCounter: document.getElementById("lb-counter"),
    lbFilename: document.getElementById("lb-filename"),
    lbTime: document.getElementById("lb-time"),
    lbPrev: document.getElementById("lb-prev"),
    lbNext: document.getElementById("lb-next"),
    lbClose: document.getElementById("lb-close"),
    lbFav: document.getElementById("lb-fav"),
    lbFavLabel: document.getElementById("lb-fav-label"),
    lbDownload: document.getElementById("lb-download"),
    lbAutoplay: document.getElementById("lb-autoplay"),
    qrModal: document.getElementById("qr-modal"),
    qrBackdrop: document.getElementById("qr-backdrop"),
    qrClose: document.getElementById("qr-close"),
    qrSvgWrap: document.getElementById("qr-svg-wrap"),
    qrCaption: document.getElementById("qr-caption"),
    btnCopyLink: document.getElementById("btn-copy-link"),
    btnPoster: document.getElementById("btn-poster"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;
  function showToast(msg, ms = 2600) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, ms);
  }

  function isWeChat() {
    return /MicroMessenger/i.test(navigator.userAgent);
  }

  function t(key) {
    return I18N[state.lang][key];
  }

  function applyLanguage() {
    document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
    document.title = state.lang === "zh"
      ? "AIoT 市場發展焦點小組會議 · 活動影像檔案"
      : "AIoT Market Development Focus Group · Photo Archive";

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      const val = I18N[state.lang][key];
      if (typeof val === "string") node.textContent = val;
    });
    el.btnLang.textContent = t("langToggle");

    if (state.data) {
      renderPeopleStrip();
      updateStatus();
      if (state.lightboxIndex >= 0) updateLightboxMeta();
    }
  }

  /* Access Gate */
  function initGate() {
    if (!PASSCODE) return;
    const urlParams = new URLSearchParams(window.location.search);
    const hashKey = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("k");
    const urlKey = urlParams.get("k") || hashKey;

    if (urlKey === PASSCODE) {
      localStorage.setItem(STORAGE_UNLOCK_KEY, "1");
      if (window.location.search || window.location.hash.includes("k=")) {
        history.replaceState(null, "", window.location.pathname);
      }
      return;
    }

    if (localStorage.getItem(STORAGE_UNLOCK_KEY) === "1") return;

    el.gate.hidden = false;
    document.body.classList.add("no-scroll");
    setTimeout(() => el.gateInput.focus(), 50);

    el.gateForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (el.gateInput.value.trim() === PASSCODE) {
        localStorage.setItem(STORAGE_UNLOCK_KEY, "1");
        el.gate.hidden = true;
        document.body.classList.remove("no-scroll");
      } else {
        el.gateError.hidden = false;
        el.gateInput.value = "";
        el.gateInput.focus();
      }
    });
  }

  /* Filtering */
  function computeFiltered() {
    if (!state.data) return [];
    let list = state.data.photos;
    if (state.personId) {
      list = list.filter((p) => p.groups.includes(state.personId));
    }
    if (state.view === "highlights") {
      // If user clicked a specific guest, show all photos of that guest so highlights don't hide them
      if (!state.personId) list = list.filter((p) => p.highlight);
    } else if (state.view === "venue") {
      list = list.filter((p) => p.venue);
    } else if (state.view === "saved") {
      list = list.filter((p) => state.saved.has(p.id));
    }
    // Official photos first, then core picks first when browsing Highlights without person filter
    if (!state.personId && (state.view === "highlights" || state.view === "all")) {
      list = [...list].sort(
        (a, b) =>
          Number(Boolean(b.official)) - Number(Boolean(a.official)) ||
          (state.view === "highlights" ? Number(b.core) - Number(a.core) : 0) ||
          a.idx - b.idx
      );
    }
    return list;
  }

  function updateCounts() {
    if (!state.data) return;
    el.countHighlights.textContent = state.data.event.highlightsCount;
    el.countAll.textContent = state.data.event.total;
    el.countVenue.textContent = state.data.event.venueCount;
    el.countSaved.textContent = state.saved.size;
  }

  function updateStatus() {
    el.status.textContent = t("statusCount")(state.filtered.length);
  }

  function renderPeopleStrip() {
    if (!state.data) return;
    const frag = document.createDocumentFragment();

    // "All" pill
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "person-btn" + (state.personId === null ? " is-active" : "");
    allBtn.setAttribute("role", "radio");
    allBtn.setAttribute("aria-checked", String(state.personId === null));
    allBtn.innerHTML = `
      <span class="person-avatar-ring">
        <span class="person-all-glyph">${state.data.event.total}</span>
      </span>
      <span class="person-name">${t("allGuests")}</span>
    `;
    allBtn.addEventListener("click", () => {
      state.personId = null;
      refreshGallery();
    });
    frag.appendChild(allBtn);

    state.data.people.forEach((person) => {
      const active = state.personId === person.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "person-btn" + (active ? " is-active" : "");
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(active));
      const label = state.lang === "zh" ? person.zh : person.en;
      btn.innerHTML = `
        <span class="person-avatar-ring">
          <img class="person-avatar" src="${person.avatar}" alt="${label}" loading="lazy" decoding="async">
        </span>
        <span class="person-name">${label}</span>
      `;
      btn.addEventListener("click", () => {
        state.personId = active ? null : person.id;
        if (state.personId && state.view === "venue") {
          setView("all", false);
        }
        refreshGallery();
      });
      frag.appendChild(btn);
    });

    el.peopleStrip.innerHTML = "";
    el.peopleStrip.appendChild(frag);
    el.btnClearPerson.hidden = state.personId === null;
  }

  function getColCount() {
    const w = window.innerWidth;
    if (w < 640) return 2;
    if (w < 1040) return 3;
    return 4;
  }

  function createPhotoTile(photo, filteredIdx, eager = false) {
    const tile = document.createElement("div");
    tile.className = "photo-tile";
    tile.style.aspectRatio = `${photo.w} / ${photo.h}`;
    tile.setAttribute("role", "button");
    tile.setAttribute("tabindex", "0");
    const label = state.lang === "zh" ? (photo.altZh || `活動照片 ${filteredIdx + 1}`) : (photo.altEn || `Event photo ${filteredIdx + 1}`);
    tile.setAttribute("aria-label", label);

    const img = document.createElement("img");
    img.src = photo.thumb;
    img.alt = label;
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    tile.appendChild(img);

    const heart = document.createElement("button");
    heart.type = "button";
    const isSaved = state.saved.has(photo.id);
    heart.className = "tile-heart" + (isSaved ? " is-saved" : "");
    heart.textContent = isSaved ? "♥" : "♡";
    heart.setAttribute("aria-label", isSaved ? "Remove from saved" : "Save photo");
    heart.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSave(photo.id, heart);
    });
    tile.appendChild(heart);

    tile.addEventListener("click", () => openLightbox(filteredIdx));
    tile.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(filteredIdx);
      }
    });
    return tile;
  }

  function renderMasonry() {
    state.filtered = computeFiltered();
    updateStatus();

    const cols = getColCount();
    state.colCount = cols;
    el.masonry.innerHTML = "";
    el.officialPano.innerHTML = "";
    el.officialTriptych.innerHTML = "";

    if (state.filtered.length === 0) {
      el.officialShowcase.hidden = true;
      el.emptyState.hidden = false;
      return;
    }
    el.emptyState.hidden = true;

    // Show dedicated architectural showcase for the 4 official photos on main views
    const showOfficialBanner =
      !state.personId && (state.view === "highlights" || state.view === "all");
    const officialIndices = new Set();

    if (showOfficialBanner) {
      const slots = {};
      state.filtered.forEach((p, i) => {
        if (p.official) {
          slots[p.official] = { photo: p, idx: i };
          officialIndices.add(i);
        }
      });
      if (slots.pano) {
        el.officialPano.appendChild(createPhotoTile(slots.pano.photo, slots.pano.idx, true));
      }
      ["left", "center", "right"].forEach((k) => {
        if (slots[k]) {
          el.officialTriptych.appendChild(createPhotoTile(slots[k].photo, slots[k].idx, true));
        }
      });
      el.officialShowcase.hidden = officialIndices.size === 0;
    } else {
      el.officialShowcase.hidden = true;
    }

    const colEls = [];
    const colHeights = new Array(cols).fill(0);
    for (let i = 0; i < cols; i++) {
      const col = document.createElement("div");
      col.className = "masonry-col";
      colEls.push(col);
      el.masonry.appendChild(col);
    }

    let masonryCount = 0;
    state.filtered.forEach((photo, idx) => {
      if (officialIndices.has(idx)) return;
      let minIdx = 0;
      for (let i = 1; i < cols; i++) {
        if (colHeights[i] < colHeights[minIdx]) minIdx = i;
      }
      colHeights[minIdx] += photo.h / photo.w;
      colEls[minIdx].appendChild(createPhotoTile(photo, idx, masonryCount < 16));
      masonryCount++;
    });
  }

  function refreshGallery() {
    renderPeopleStrip();
    renderMasonry();
  }

  function setView(view, shouldRender = true) {
    state.view = view;
    if (view === "venue") state.personId = null;
    el.segBtns.forEach((b) => {
      const active = b.dataset.view === view;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    if (shouldRender) refreshGallery();
  }

  function toggleSave(photoId, heartEl) {
    if (state.saved.has(photoId)) {
      state.saved.delete(photoId);
    } else {
      state.saved.add(photoId);
    }
    localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(Array.from(state.saved)));
    updateCounts();

    if (heartEl) {
      const saved = state.saved.has(photoId);
      heartEl.classList.toggle("is-saved", saved);
      heartEl.textContent = saved ? "♥" : "♡";
    }
    if (state.lightboxIndex >= 0) updateLightboxFav();
    if (state.view === "saved") renderMasonry();
  }

  /* Lightbox & Slideshow */
  function openLightbox(index, startSlideshow = false) {
    if (!state.filtered.length) return;
    state.lightboxIndex = (index + state.filtered.length) % state.filtered.length;
    el.lightbox.hidden = false;
    document.body.classList.add("no-scroll");
    renderLightboxPhoto();
    if (startSlideshow) startAutoplay();
  }

  function closeLightbox() {
    stopAutoplay();
    state.lightboxIndex = -1;
    el.lightbox.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  function renderLightboxPhoto() {
    const photo = state.filtered[state.lightboxIndex];
    if (!photo) return;
    // Show thumb instantly, upgrade seamlessly to 2400px HD
    el.lbImg.src = photo.thumb;
    const hdLoader = new Image();
    hdLoader.onload = () => {
      if (state.filtered[state.lightboxIndex]?.id === photo.id) {
        el.lbImg.src = photo.hd;
      }
    };
    hdLoader.src = photo.hd;

    // Preload next photo HD for snappy swiping
    const nextPhoto = state.filtered[(state.lightboxIndex + 1) % state.filtered.length];
    if (nextPhoto) {
      const pre = new Image();
      pre.src = nextPhoto.hd;
    }

    updateLightboxMeta();
    updateLightboxFav();
  }

  function updateLightboxMeta() {
    const photo = state.filtered[state.lightboxIndex];
    if (!photo) return;
    el.lbCounter.textContent = `${state.lightboxIndex + 1} / ${state.filtered.length}`;
    el.lbFilename.textContent = `${photo.id}.jpg`;
    const timeMatch = (photo.dt || "").match(/(\d{2}:\d{2})/);
    el.lbTime.textContent = timeMatch ? timeMatch[1] : "";
    el.lbAutoplay.textContent = state.autoplayTimer ? t("lbPause") : t("lbPlay");
    el.lbAutoplay.classList.toggle("is-playing", Boolean(state.autoplayTimer));
  }

  function updateLightboxFav() {
    const photo = state.filtered[state.lightboxIndex];
    if (!photo) return;
    const saved = state.saved.has(photo.id);
    el.lbFav.classList.toggle("is-saved", saved);
    el.lbFav.setAttribute("aria-pressed", String(saved));
    el.lbFav.querySelector(".heart-glyph").textContent = saved ? "♥" : "♡";
    el.lbFavLabel.textContent = saved ? t("lbSavedPick") : t("lbSavePick");
  }

  function stepLightbox(delta) {
    if (state.lightboxIndex < 0) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.filtered.length) % state.filtered.length;
    renderLightboxPhoto();
  }

  function startAutoplay() {
    stopAutoplay();
    state.autoplayTimer = setInterval(() => stepLightbox(1), 4500);
    updateLightboxMeta();
  }

  function stopAutoplay() {
    if (state.autoplayTimer) {
      clearInterval(state.autoplayTimer);
      state.autoplayTimer = null;
    }
    if (state.lightboxIndex >= 0) updateLightboxMeta();
  }

  function downloadCurrentHD() {
    const photo = state.filtered[state.lightboxIndex];
    if (!photo) return;
    if (isWeChat()) {
      showToast(t("toastWeChatSave"), 4200);
      return;
    }
    const a = document.createElement("a");
    a.href = photo.hd;
    a.download = `CityUHK_AIoT_${photo.id}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(t("toastDownloaded"));
  }

  /* QR Share Modal & Canvas Poster */
  function getShareUrl() {
    const u = new URL(window.location.href);
    u.hash = "";
    u.search = "";
    return u.toString();
  }

  function openQrModal() {
    const url = getShareUrl();
    el.qrSvgWrap.innerHTML = window.MiniQR.toSVG(url);
    el.qrCaption.textContent = t("qrHint")(PASSCODE);
    el.qrModal.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeQrModal() {
    el.qrModal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  async function generateSharePoster() {
    const url = getShareUrl();
    const W = 1080;
    const H = 1480;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Crisp gallery white canvas
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Draw hero photography cover at top
    const heroImg = await new Promise((resolve) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = "media/hero.webp";
    });

    if (heroImg) {
      const targetH = 680;
      const scale = Math.max(W / heroImg.width, targetH / heroImg.height);
      const dw = heroImg.width * scale;
      const dh = heroImg.height * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, targetH);
      ctx.clip();
      ctx.drawImage(heroImg, (W - dw) / 2, (targetH - dh) * 0.45, dw, dh);
      const grad = ctx.createLinearGradient(0, targetH - 220, 0, targetH);
      grad.addColorStop(0, "rgba(17,19,24,0)");
      grad.addColorStop(1, "rgba(17,19,24,0.72)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, targetH - 220, W, 220);
      ctx.restore();
    }

    // Event typography
    ctx.fillStyle = "#111318";
    ctx.font = "700 46px Inter, 'Noto Sans TC', sans-serif";
    ctx.fillText(t("eventTitle"), 76, 772);

    ctx.fillStyle = "#525866";
    ctx.font = "400 28px Inter, 'Noto Sans TC', sans-serif";
    ctx.fillText(t("posterSub"), 76, 826);

    // Thin divider
    ctx.fillStyle = "rgba(17,19,24,0.1)";
    ctx.fillRect(76, 874, W - 152, 2);

    // Draw crisp QR code directly onto canvas
    const matrix = window.MiniQR.makeMatrix(url);
    const qrSize = 330;
    const qrX = (W - qrSize) / 2;
    const qrY = 936;
    const cell = qrSize / matrix.length;
    ctx.fillStyle = "#111318";
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c]) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    // Footer instruction
    ctx.fillStyle = "#0a7e80";
    ctx.font = "600 28px Inter, 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t("posterFoot")(PASSCODE), W / 2, 1344);

    ctx.fillStyle = "#525866";
    ctx.font = "400 22px Inter, 'Noto Sans TC', sans-serif";
    ctx.fillText(url, W / 2, 1396);

    const dataUrl = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "CityUHK_AIoT_Gallery_Poster.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(t("toastPosterSaved"));
  }

  /* Bind Events */
  function bindEvents() {
    window.addEventListener("scroll", () => {
      el.topbar.classList.toggle("is-scrolled", window.scrollY > 120);
    }, { passive: true });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (getColCount() !== state.colCount) renderMasonry();
      }, 150);
    });

    el.btnLang.addEventListener("click", () => {
      state.lang = state.lang === "zh" ? "en" : "zh";
      localStorage.setItem(STORAGE_LANG_KEY, state.lang);
      applyLanguage();
    });

    el.btnSlideshow.addEventListener("click", () => {
      if (!state.filtered.length) setView("highlights");
      openLightbox(0, true);
    });

    el.btnQr.addEventListener("click", openQrModal);
    el.qrBackdrop.addEventListener("click", closeQrModal);
    el.qrClose.addEventListener("click", closeQrModal);

    el.btnCopyLink.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(getShareUrl());
        showToast(t("toastCopied"));
      } catch {
        showToast(getShareUrl());
      }
    });

    el.btnPoster.addEventListener("click", generateSharePoster);

    el.segBtns.forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.view));
    });

    el.btnClearPerson.addEventListener("click", () => {
      state.personId = null;
      refreshGallery();
    });

    el.lbPrev.addEventListener("click", () => { stopAutoplay(); stepLightbox(-1); });
    el.lbNext.addEventListener("click", () => { stopAutoplay(); stepLightbox(1); });
    el.lbClose.addEventListener("click", closeLightbox);
    el.lbFav.addEventListener("click", () => {
      const photo = state.filtered[state.lightboxIndex];
      if (!photo) return;
      toggleSave(photo.id, null);
      renderMasonry();
    });
    el.lbDownload.addEventListener("click", downloadCurrentHD);
    el.lbAutoplay.addEventListener("click", () => {
      if (state.autoplayTimer) stopAutoplay();
      else startAutoplay();
    });

    // Touch swipe inside Lightbox
    let touchStartX = 0;
    let touchStartY = 0;
    el.lbStage.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    el.lbStage.addEventListener("touchend", (e) => {
      if (e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stopAutoplay();
        stepLightbox(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (!el.qrModal.hidden && e.key === "Escape") {
        closeQrModal();
        return;
      }
      if (state.lightboxIndex < 0) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") { stopAutoplay(); stepLightbox(-1); }
      else if (e.key === "ArrowRight") { stopAutoplay(); stepLightbox(1); }
      else if (e.key === " ") {
        e.preventDefault();
        if (state.autoplayTimer) stopAutoplay();
        else startAutoplay();
      }
    });
  }

  /* Bootstrap */
  async function init() {
    initGate();
    bindEvents();
    applyLanguage();
    try {
      const res = await fetch("data/gallery.json?v=4");
      state.data = await res.json();
      updateCounts();
      refreshGallery();
    } catch (err) {
      el.status.textContent = "Failed to load gallery data.";
      console.error(err);
    }
  }

  init();
})();

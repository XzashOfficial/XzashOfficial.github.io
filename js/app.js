let currentUser = null;
let currentUserProfile = null;
let viewedProfile = null;
let isOwner = false;

let catalog = createEmptyCatalog();
let notes = [];
let failedPosters = loadFailedPosters();
let currentTheme = loadSavedTheme();

let activeTab = "movies";
let activeStatusFilter = "all";
let statsViewMode = "current";
let authMode = "login";
let activeViewItem = null;
let activeViewNote = null;
const inFlightPosterIds = new Set();

// Live lookup & details state
let lookupDebounceTimer = null;
let lookupRequestSeq = 0;
let detailsRequestSeq = 0;
let lastLookupResults = [];
let modalExtMeta = { extRating: "", extVotes: 0, extSource: "" };

// Top bar, theme, and color controls
const themeToggleBtn = document.getElementById("themeToggleBtn");
const colorPickerWrap = document.getElementById("colorPickerWrap");
const openColorBtn = document.getElementById("openColorBtn");
const colorPopover = document.getElementById("colorPopover");
const colorSaveStatus = document.getElementById("colorSaveStatus");
const colorSwatches = document.getElementById("colorSwatches");
const customColorInput = document.getElementById("customColorInput");
const customColorHex = document.getElementById("customColorHex");
const resetColorBtn = document.getElementById("resetColorBtn");
const neonToggleCheckbox = document.getElementById("neonToggleCheckbox");

const myProfileBtn = document.getElementById("myProfileBtn");
const shareProfileBtn = document.getElementById("shareProfileBtn");
const openStatsBtn = document.getElementById("openStatsBtn");
const openAuthBtn = document.getElementById("openAuthBtn");
const logoutBtn = document.getElementById("logoutBtn");

const statusView = document.getElementById("statusView");
const statusViewIcon = document.getElementById("statusViewIcon");
const statusViewTitle = document.getElementById("statusViewTitle");
const statusViewText = document.getElementById("statusViewText");
const statusViewActions = document.getElementById("statusViewActions");
const profileApp = document.getElementById("profileApp");

// Local data migration banner
const migrationBanner = document.getElementById("migrationBanner");
const migrationSubtext = document.getElementById("migrationSubtext");
const migrateLocalBtn = document.getElementById("migrateLocalBtn");
const dismissMigrationBtn = document.getElementById("dismissMigrationBtn");

// Profile & quick stats elements
const avatarBtn = document.getElementById("avatarBtn");
const profileName = document.getElementById("profileName");
const profileHandle = document.getElementById("profileHandle");
const profileBio = document.getElementById("profileBio");
const quickCount = document.getElementById("quickCount");
const quickCountLabel = document.getElementById("quickCountLabel");
const quickAvg = document.getElementById("quickAvg");
const quickAvgLabel = document.getElementById("quickAvgLabel");
const quickDone = document.getElementById("quickDone");
const quickDoneLabel = document.getElementById("quickDoneLabel");

// Sections
const catalogSection = document.getElementById("catalogSection");
const notesSection = document.getElementById("notesSection");

// Catalog elements
const itemsGrid = document.getElementById("itemsGrid");
const emptyFilterState = document.getElementById("emptyFilterState");
const emptyFilterTitle = document.getElementById("emptyFilterTitle");
const emptyFilterText = document.getElementById("emptyFilterText");
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");
const addItemBtn = document.getElementById("addItemBtn");
const statusFilterBar = document.getElementById("statusFilterBar");

// Notes elements
const notesSearchInput = document.getElementById("notesSearchInput");
const addNoteBtn = document.getElementById("addNoteBtn");
const notesGrid = document.getElementById("notesGrid");
const emptyNotesState = document.getElementById("emptyNotesState");

// Auth modal
const authModal = document.getElementById("authModal");
const authModalTitle = document.getElementById("authModalTitle");
const authTabs = document.getElementById("authTabs");
const authForm = document.getElementById("authForm");
const authUsernameInput = document.getElementById("authUsername");
const authDisplayNameField = document.getElementById("authDisplayNameField");
const authDisplayNameInput = document.getElementById("authDisplayName");
const authPasswordInput = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmitBtn = document.getElementById("authSubmitBtn");

// Item view modal
const itemViewModal = document.getElementById("itemViewModal");
const viewItemCategory = document.getElementById("viewItemCategory");
const viewItemPoster = document.getElementById("viewItemPoster");
const viewItemTitle = document.getElementById("viewItemTitle");
const viewItemMeta = document.getElementById("viewItemMeta");
const viewItemRating = document.getElementById("viewItemRating");
const viewItemExtRating = document.getElementById("viewItemExtRating");
const viewItemStatus = document.getElementById("viewItemStatus");
const viewItemDescWrap = document.getElementById("viewItemDescWrap");
const viewItemDescription = document.getElementById("viewItemDescription");
const viewItemReviewWrap = document.getElementById("viewItemReviewWrap");
const viewItemReview = document.getElementById("viewItemReview");
const viewItemEditBtn = document.getElementById("viewItemEditBtn");

// Note view modal
const noteViewModal = document.getElementById("noteViewModal");
const viewNoteTitle = document.getElementById("viewNoteTitle");
const viewNoteTag = document.getElementById("viewNoteTag");
const viewNoteDate = document.getElementById("viewNoteDate");
const viewNoteContent = document.getElementById("viewNoteContent");
const viewNoteEditBtn = document.getElementById("viewNoteEditBtn");

// Item edit modal & live lookup
const itemModal = document.getElementById("itemModal");
const itemForm = document.getElementById("itemForm");
const itemModalTitle = document.getElementById("itemModalTitle");
const itemIdInput = document.getElementById("itemId");
const itemPosterInput = document.getElementById("itemPoster");

const mediaLookupWrap = document.getElementById("mediaLookupWrap");
const mediaLookupInput = document.getElementById("mediaLookupInput");
const mediaLookupSpinner = document.getElementById("mediaLookupSpinner");
const mediaLookupResults = document.getElementById("mediaLookupResults");

const posterSlotImg = document.getElementById("posterSlotImg");
const posterSlotFallback = document.getElementById("posterSlotFallback");
const modalExtRatingPill = document.getElementById("modalExtRatingPill");

const itemTitleInput = document.getElementById("itemTitle");
const itemYearInput = document.getElementById("itemYear");
const itemGenreLabel = document.getElementById("itemGenreLabel");
const itemGenreInput = document.getElementById("itemGenre");
const itemDescriptionInput = document.getElementById("itemDescription");
const itemStatusBtn = document.getElementById("itemStatusBtn");
const itemStatusText = document.getElementById("itemStatusText");
const itemRatingInput = document.getElementById("itemRating");
const ratingValueLabel = document.getElementById("ratingValueLabel");
const itemReviewInput = document.getElementById("itemReview");
const deleteItemBtn = document.getElementById("deleteItemBtn");
const saveItemBtn = document.getElementById("saveItemBtn");

let modalCurrentStatus = "none";

// Note edit modal
const noteModal = document.getElementById("noteModal");
const noteForm = document.getElementById("noteForm");
const noteModalTitle = document.getElementById("noteModalTitle");
const noteIdInput = document.getElementById("noteId");
const noteTitleInput = document.getElementById("noteTitle");
const noteTagInput = document.getElementById("noteTag");
const noteContentInput = document.getElementById("noteContent");
const deleteNoteBtn = document.getElementById("deleteNoteBtn");
const saveNoteBtn = document.getElementById("saveNoteBtn");

// Profile edit modal
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const inputAvatar = document.getElementById("inputAvatar");
const inputName = document.getElementById("inputName");
const inputBio = document.getElementById("inputBio");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const exportDataBtn = document.getElementById("exportDataBtn");
const importDataBtn = document.getElementById("importDataBtn");
const importFileInput = document.getElementById("importFileInput");

// Stats modal
const statsModal = document.getElementById("statsModal");
const statsModalTitle = document.getElementById("statsModalTitle");
const statsTabs = document.getElementById("statsTabs");
const statsCurrentTabBtn = document.getElementById("statsCurrentTabBtn");
const statsBody = document.getElementById("statsBody");

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isSafeUrl(url) {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim());
}

function isValidHex(hex) {
  return typeof hex === "string" && /^#[0-9a-f]{6}$/i.test(hex.trim());
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function shiftBrightness(hex, amount) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r + amount)}${toHex(g + amount)}${toHex(b + amount)}`;
}

function getContrastTextColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.66 ? "#0c0e14" : "#ffffff";
}

function formatVotes(votes) {
  const n = Number(votes) || 0;
  if (!n) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return String(n);
}

function formatExtRatingLine(extRating, extVotes, extSource) {
  if (!extRating) return "";
  const votesLabel = extVotes ? ` · ${formatVotes(extVotes)} votes` : "";
  const sourceLabel = extSource ? `${extSource} ` : "";
  return `★ ${sourceLabel}${extRating}${votesLabel}`;
}

function splitGenres(genreStr) {
  return String(genreStr || "")
    .split(",")
    .map((g) => g.trim())
    .filter(Boolean);
}

function applyTheme(theme) {
  currentTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = currentTheme;
  themeToggleBtn.textContent = currentTheme === "light" ? "🌙" : "☀️";
  themeToggleBtn.title =
    currentTheme === "light" ? "Switch to dark theme" : "Switch to light theme";

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", currentTheme === "light" ? "#f3f5fb" : "#0c0e14");
  }
  saveTheme(currentTheme);
}

function applyProfileAppearance(accentColor = DEFAULT_ACCENT_COLOR, neonEnabled = true) {
  const safeHex = isValidHex(accentColor) ? accentColor.toLowerCase() : DEFAULT_ACCENT_COLOR;
  const { r, g, b } = hexToRgb(safeHex);
  const hoverHex = shiftBrightness(safeHex, currentTheme === "light" ? -18 : 22);
  const textHex = getContrastTextColor(safeHex);

  const root = document.documentElement;
  root.style.setProperty("--accent", safeHex);
  root.style.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
  root.style.setProperty("--accent-hover", hoverHex);
  root.style.setProperty("--accent-text", textHex);
  root.dataset.neon = neonEnabled ? "on" : "off";

  customColorInput.value = safeHex;
  customColorHex.textContent = safeHex.toUpperCase();
  neonToggleCheckbox.checked = Boolean(neonEnabled);

  colorSwatches.querySelectorAll(".color-swatch-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.hex === safeHex);
  });
}

function renderColorSwatches() {
  colorSwatches.innerHTML = NEON_PRESETS.map(
    (preset) => `
      <button
        type="button"
        class="color-swatch-btn"
        data-hex="${preset.hex}"
        title="${escapeHtml(preset.name)}"
        style="background: ${preset.hex}; color: ${preset.hex};"
      ></button>
    `
  ).join("");
}

let appearanceStatusTimer = null;
async function persistAppearance(accentColor, neonEnabled) {
  if (!isOwner || !currentUser || !viewedProfile) return;

  const safeHex = isValidHex(accentColor) ? accentColor.toLowerCase() : DEFAULT_ACCENT_COLOR;
  viewedProfile.accentColor = safeHex;
  viewedProfile.neonEnabled = Boolean(neonEnabled);
  if (currentUserProfile) {
    currentUserProfile.accentColor = safeHex;
    currentUserProfile.neonEnabled = Boolean(neonEnabled);
  }

  colorSaveStatus.textContent = "Saving...";
  colorSaveStatus.classList.remove("saved");

  try {
    const updated = await dbUpdateProfileAppearance(currentUser.id, safeHex, neonEnabled);
    viewedProfile = updated;
    currentUserProfile = updated;
    colorSaveStatus.textContent = "✓ Saved";
    colorSaveStatus.classList.add("saved");
    clearTimeout(appearanceStatusTimer);
    appearanceStatusTimer = setTimeout(() => {
      colorSaveStatus.textContent = "Visible to guests";
      colorSaveStatus.classList.remove("saved");
    }, 1800);
  } catch {
    colorSaveStatus.textContent = "Save failed";
    colorSaveStatus.classList.remove("saved");
  }
}

function normalizeTitleKey(title) {
  return String(title || "").trim().toLowerCase();
}

function hasPosterAttemptFailed(item) {
  return failedPosters[item.id] === normalizeTitleKey(item.title);
}

function markPosterFailed(id, title) {
  failedPosters[id] = normalizeTitleKey(title);
  saveFailedPosters(failedPosters);
}

function clearPosterFailed(id) {
  if (id in failedPosters) {
    delete failedPosters[id];
    saveFailedPosters(failedPosters);
  }
}

function getRequestedUsernameFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return normalizeUsername(params.get("u") || "");
}

function setUrlUsername(username, replace = false) {
  const url = new URL(window.location.href);
  if (username) {
    url.searchParams.set("u", username);
  } else {
    url.searchParams.delete("u");
  }
  if (replace) {
    history.replaceState({}, "", url);
  } else {
    history.pushState({}, "", url);
  }
}

function getNextStatus(current) {
  const idx = STATUS_ORDER.indexOf(current);
  return STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
}

function getStatusLabel(category, status) {
  const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.movies;
  return cfg.statuses[status] || cfg.statuses.none;
}

function getRatingClass(rating) {
  if (!rating || Number(rating) === 0) return "rating-none";
  if (rating >= 8) return "rating-high";
  if (rating >= 6) return "rating-mid";
  return "rating-low";
}

function formatRating(rating) {
  return !rating || Number(rating) === 0 ? "—" : rating;
}

function formatItemMeta(item) {
  return [item.year || "", item.genre || ""].filter(Boolean).join(" · ");
}

function openModal(modalEl) {
  modalEl.classList.remove("hidden");
}

function closeModal(modalEl) {
  modalEl.classList.add("hidden");
}

function showStatusScreen(icon, title, text, buttonsHtml = "") {
  profileApp.classList.add("hidden");
  statusView.classList.remove("hidden");
  statusViewIcon.textContent = icon;
  statusViewTitle.textContent = title;
  statusViewText.textContent = text;
  statusViewActions.innerHTML = buttonsHtml;
}

function showProfileScreen() {
  statusView.classList.add("hidden");
  profileApp.classList.remove("hidden");
}

function updateTopBar() {
  const hasViewed = Boolean(viewedProfile);
  shareProfileBtn.classList.toggle("hidden", !hasViewed);
  openStatsBtn.classList.toggle("hidden", !hasViewed);
  colorPickerWrap.classList.toggle("hidden", !isOwner);
  if (!isOwner) {
    colorPopover.classList.add("hidden");
  }

  if (currentUser && currentUserProfile) {
    openAuthBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    logoutBtn.textContent = `Sign Out (@${currentUserProfile.username})`;
    myProfileBtn.classList.toggle("hidden", isOwner);
  } else {
    openAuthBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
    myProfileBtn.classList.add("hidden");
  }
}

function updateMigrationBanner() {
  if (!isOwner) {
    migrationBanner.classList.add("hidden");
    return;
  }

  const dismissed = localStorage.getItem(STORAGE_KEYS.migrationDismissed) === "1";
  const localData = readLocalBrowserData();
  const cloudTotal = getAllMediaItems().length + notes.length;

  if (!dismissed && localData && cloudTotal === 0) {
    migrationSubtext.textContent = `Found ${localData.totalItems} local entries. Move them to your cloud profile in one click.`;
    migrationBanner.classList.remove("hidden");
  } else {
    migrationBanner.classList.add("hidden");
  }
}

function updateModalStatusUI(status) {
  modalCurrentStatus = STATUS_ORDER.includes(status) ? status : "none";
  itemStatusBtn.className = `status-cycle-btn status-${modalCurrentStatus} modal-status-btn`;
  itemStatusText.textContent = getStatusLabel(activeTab, modalCurrentStatus);
}

function updateModalExtMeta(extRating = "", extVotes = 0, extSource = "", loadingText = "") {
  modalExtMeta = {
    extRating: extRating || "",
    extVotes: Number(extVotes) || 0,
    extSource: extSource || "",
  };

  if (loadingText) {
    modalExtRatingPill.textContent = loadingText;
    modalExtRatingPill.classList.remove("hidden");
    return;
  }

  const line = formatExtRatingLine(modalExtMeta.extRating, modalExtMeta.extVotes, modalExtMeta.extSource);
  if (line) {
    modalExtRatingPill.textContent = line;
    modalExtRatingPill.classList.remove("hidden");
  } else {
    modalExtRatingPill.classList.add("hidden");
  }
}

function updatePosterPreview(url) {
  if (isSafeUrl(url)) {
    posterSlotImg.src = url.trim();
    posterSlotImg.classList.remove("hidden");
    posterSlotFallback.classList.add("hidden");
  } else {
    posterSlotImg.removeAttribute("src");
    posterSlotImg.classList.add("hidden");
    posterSlotFallback.classList.remove("hidden");
  }
}

posterSlotImg.addEventListener("error", () => {
  posterSlotImg.classList.add("hidden");
  posterSlotFallback.classList.remove("hidden");
});

function hideLookupDropdown() {
  mediaLookupResults.classList.add("hidden");
}

function renderLookupResults(results) {
  const cfg = CATEGORY_CONFIG[activeTab];
  lastLookupResults = results;

  if (!results.length) {
    mediaLookupResults.innerHTML = `<div class="lookup-empty">No matches found — you can fill the fields manually below.</div>`;
    mediaLookupResults.classList.remove("hidden");
    return;
  }

  mediaLookupResults.innerHTML = results
    .map((item, idx) => {
      const thumbSrc = isSafeUrl(item.thumb) ? item.thumb : isSafeUrl(item.poster) ? item.poster : "";
      return `
        <button type="button" class="lookup-item" data-lookup-index="${idx}">
          <div class="lookup-thumb">
            ${
              thumbSrc
                ? `<img src="${escapeHtml(thumbSrc)}" alt="" loading="lazy" />`
                : `<span>${cfg.icon}</span>`
            }
          </div>
          <div class="lookup-meta">
            <div class="lookup-title">${escapeHtml(item.title)}</div>
            <div class="lookup-sub">${escapeHtml(item.subtitle || cfg.name)}</div>
          </div>
        </button>
      `;
    })
    .join("");

  mediaLookupResults.querySelectorAll(".lookup-thumb img").forEach((img) => {
    img.addEventListener("error", () => {
      if (img.parentElement) img.parentElement.innerHTML = `<span>${cfg.icon}</span>`;
    });
  });

  mediaLookupResults.classList.remove("hidden");
}

async function runLiveMediaSearch(query) {
  const clean = query.trim();
  const reqId = ++lookupRequestSeq;

  if (clean.length < 2) {
    mediaLookupSpinner.classList.add("hidden");
    hideLookupDropdown();
    return;
  }

  mediaLookupSpinner.classList.remove("hidden");
  const results = await searchMediaOnline(activeTab, clean);

  if (reqId !== lookupRequestSeq) return;
  mediaLookupSpinner.classList.add("hidden");
  renderLookupResults(results);
}

function renderProfile() {
  if (!viewedProfile) return;

  applyProfileAppearance(viewedProfile.accentColor, viewedProfile.neonEnabled);

  document.title = `${viewedProfile.name} (@${viewedProfile.username}) — Profile`;
  avatarBtn.textContent = viewedProfile.avatar || "🎬";
  profileName.textContent = viewedProfile.name || viewedProfile.username;
  profileHandle.textContent = `@${viewedProfile.username}`;
  profileBio.textContent =
    viewedProfile.bio || (isOwner ? "Click to add a bio" : "");

  [avatarBtn, profileName, profileBio].forEach((el) => {
    el.classList.toggle("readonly", !isOwner);
    el.title = isOwner ? "Click to edit profile" : "";
  });

  addItemBtn.classList.toggle("hidden", !isOwner);
  addNoteBtn.classList.toggle("hidden", !isOwner);

  updateTopBar();
  updateMigrationBanner();
}

function getAllMediaItems() {
  return [
    ...catalog.movies,
    ...catalog.series,
    ...catalog.games,
    ...catalog.books,
  ];
}

function renderQuickStats() {
  if (activeTab === "notes") {
    const allMedia = getAllMediaItems();
    const doneTotal = allMedia.filter((item) => item.status === "done").length;

    quickCount.textContent = notes.length;
    quickCountLabel.textContent = "notes";
    quickAvg.textContent = allMedia.length;
    quickAvgLabel.textContent = "in catalog";
    quickDone.textContent = doneTotal;
    quickDoneLabel.textContent = "completed";
    return;
  }

  const cfg = CATEGORY_CONFIG[activeTab];
  const list = catalog[activeTab] || [];
  const rated = list.filter((item) => Number(item.rating) > 0);
  const avg = rated.length
    ? (rated.reduce((sum, item) => sum + Number(item.rating), 0) / rated.length).toFixed(1)
    : "—";
  const doneCount = list.filter((item) => item.status === "done").length;

  quickCount.textContent = list.length;
  quickCountLabel.textContent = cfg.countLabel;
  quickAvg.textContent = avg;
  quickAvgLabel.textContent = "average";
  quickDone.textContent = doneCount;
  quickDoneLabel.textContent = cfg.doneLabel;
}

function renderStatusFilters() {
  const cfg = CATEGORY_CONFIG[activeTab];
  const pills = [
    { key: "all", label: "All", dotClass: "" },
    ...STATUS_ORDER.map((statusKey) => ({
      key: statusKey,
      label: cfg.statuses[statusKey],
      dotClass: `dot-${statusKey}`,
    })),
  ];

  statusFilterBar.innerHTML = pills
    .map(
      (p) => `
      <button
        type="button"
        class="status-filter-pill ${activeStatusFilter === p.key ? "active" : ""}"
        data-status-filter="${p.key}"
      >
        ${p.dotClass ? `<span class="status-dot ${p.dotClass}"></span>` : ""}
        ${escapeHtml(p.label)}
      </button>
    `
    )
    .join("");
}

function renderGenreFilter() {
  const list = catalog[activeTab] || [];
  const current = genreFilter.value;
  const genres = [...new Set(list.flatMap((m) => splitGenres(m.genre)))].sort();
  genreFilter.innerHTML =
    '<option value="all">All genres</option>' +
    genres.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");

  genreFilter.value = genres.includes(current) ? current : "all";
}

function renderCatalog() {
  const cfg = CATEGORY_CONFIG[activeTab];
  const list = catalog[activeTab] || [];
  addItemBtn.textContent = cfg.addBtn;

  const query = searchInput.value.trim().toLowerCase();
  const selectedGenre = genreFilter.value;
  const sortMode = sortSelect.value;

  const filtered = list.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query) ||
      (item.review || "").toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      (item.genre || "").toLowerCase().includes(query);
    const matchesGenre =
      selectedGenre === "all" || splitGenres(item.genre).includes(selectedGenre);
    const itemStatus = STATUS_ORDER.includes(item.status) ? item.status : "none";
    const matchesStatus = activeStatusFilter === "all" || itemStatus === activeStatusFilter;
    return matchesQuery && matchesGenre && matchesStatus;
  });

  filtered.sort((a, b) => {
    if (sortMode === "rating-desc" || sortMode === "rating-asc") {
      const ra = Number(a.rating) || 0;
      const rb = Number(b.rating) || 0;
      if (ra === 0 && rb === 0) return a.title.localeCompare(b.title, "en");
      if (ra === 0) return 1;
      if (rb === 0) return -1;
      return sortMode === "rating-desc" ? rb - ra : ra - rb;
    }
    if (sortMode === "year-desc") return (b.year || 0) - (a.year || 0);
    return a.title.localeCompare(b.title, "en");
  });

  if (!filtered.length) {
    itemsGrid.innerHTML = "";
    if (!list.length) {
      emptyFilterTitle.textContent = `No entries in ${cfg.name} yet`;
      emptyFilterText.textContent = isOwner
        ? `Click "${cfg.addBtn}" to create your first entry.`
        : "This user hasn't added anything here yet.";
    } else {
      emptyFilterTitle.textContent = "Nothing found";
      emptyFilterText.textContent = "Try changing your search or resetting filters.";
    }
    emptyFilterState.classList.remove("hidden");
    return;
  }

  emptyFilterState.classList.add("hidden");
  itemsGrid.innerHTML = filtered
    .map((item) => {
      const status = STATUS_ORDER.includes(item.status) ? item.status : "none";
      const hasPoster = isSafeUrl(item.poster);
      const isLoadingPoster = !hasPoster && !hasPosterAttemptFailed(item);
      const metaText = formatItemMeta(item);
      const extHtml = item.extRating
        ? `<div class="card-ext-meta">
            <span>★ ${escapeHtml(item.extRating)}</span>
            ${item.extVotes ? `<span class="ext-votes">(${formatVotes(item.extVotes)})</span>` : ""}
            ${item.extSource ? `<span class="ext-source">· ${escapeHtml(item.extSource)}</span>` : ""}
          </div>`
        : "";
      const cardText = item.review || item.description || "";
      const isOverviewOnly = !item.review && Boolean(item.description);

      const statusHtml = isOwner
        ? `<button
            type="button"
            class="status-cycle-btn status-${status}"
            data-status-toggle="${escapeHtml(item.id)}"
            title="Click to cycle status"
          >
            <span class="status-dot"></span>
            <span>${escapeHtml(getStatusLabel(activeTab, status))}</span>
          </button>`
        : `<span class="status-badge status-${status}">
            <span class="status-dot"></span>
            <span>${escapeHtml(getStatusLabel(activeTab, status))}</span>
          </span>`;

      return `
      <article class="media-card" data-id="${escapeHtml(item.id)}">
        <div class="poster-wrap ${isLoadingPoster ? "loading" : ""}">
          ${
            hasPoster
              ? `<img class="poster-img" src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
              : `<span class="poster-fallback">${cfg.icon}</span>`
          }
        </div>
        <div class="card-body">
          <div class="card-top">
            <div>
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              ${metaText ? `<div class="card-meta">${escapeHtml(metaText)}</div>` : ""}
              ${extHtml}
            </div>
            <span class="rating-badge ${getRatingClass(item.rating)}">${formatRating(item.rating)}</span>
          </div>
          ${cardText ? `<p class="card-review ${isOverviewOnly ? "is-overview" : ""}">${escapeHtml(cardText)}</p>` : ""}
          <div class="card-footer">${statusHtml}</div>
        </div>
      </article>
      `;
    })
    .join("");

  itemsGrid.querySelectorAll(".poster-img").forEach((img) => {
    img.addEventListener("error", () => {
      const wrap = img.parentElement;
      if (wrap) {
        wrap.classList.remove("loading");
        wrap.innerHTML = `<span class="poster-fallback">${cfg.icon}</span>`;
      }
    });
  });

  hydrateMissingPosters(activeTab, filtered);
}

async function hydrateMissingPosters(category, items) {
  const missing = items.filter(
    (item) =>
      !isSafeUrl(item.poster) &&
      !hasPosterAttemptFailed(item) &&
      !inFlightPosterIds.has(item.id)
  );
  if (!missing.length) return;

  for (const item of missing) {
    inFlightPosterIds.add(item.id);
    const posterUrl = await findPosterOnline(category, item.title);
    inFlightPosterIds.delete(item.id);

    if (posterUrl) {
      item.poster = posterUrl;
      clearPosterFailed(item.id);
      if (isOwner) {
        dbUpdateMediaItem(item.id, { poster: posterUrl }).catch(() => {});
      }
    } else {
      markPosterFailed(item.id, item.title);
    }

    if (activeTab === category) {
      const card = itemsGrid.querySelector(`.media-card[data-id="${CSS.escape(item.id)}"]`);
      const wrap = card?.querySelector(".poster-wrap");
      if (wrap) {
        wrap.classList.remove("loading");
        if (posterUrl) {
          const img = document.createElement("img");
          img.className = "poster-img";
          img.src = posterUrl;
          img.alt = item.title;
          img.loading = "lazy";
          img.addEventListener("error", () => {
            wrap.innerHTML = `<span class="poster-fallback">${CATEGORY_CONFIG[category].icon}</span>`;
          });
          wrap.innerHTML = "";
          wrap.appendChild(img);
        }
      }
    }
  }
}

function renderNotes() {
  const query = notesSearchInput.value.trim().toLowerCase();
  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(query) ||
      (n.tag || "").toLowerCase().includes(query) ||
      (n.content || "").toLowerCase().includes(query)
  );

  if (!filtered.length) {
    notesGrid.innerHTML = "";
    emptyNotesState.classList.remove("hidden");
    return;
  }

  emptyNotesState.classList.add("hidden");
  notesGrid.innerHTML = filtered
    .map(
      (note) => `
      <article class="note-card" data-note-id="${escapeHtml(note.id)}">
        <div class="note-top">
          <h3 class="note-title">${escapeHtml(note.title)}</h3>
          ${note.tag ? `<span class="note-tag">${escapeHtml(note.tag)}</span>` : ""}
        </div>
        <p class="note-text">${escapeHtml(note.content)}</p>
        <div class="note-date">${escapeHtml(note.date || "")}</div>
      </article>
    `
    )
    .join("");
}

function renderActiveView() {
  renderQuickStats();
  if (activeTab === "notes") {
    catalogSection.classList.add("hidden");
    notesSection.classList.remove("hidden");
    renderNotes();
  } else {
    notesSection.classList.add("hidden");
    catalogSection.classList.remove("hidden");
    renderStatusFilters();
    renderGenreFilter();
    renderCatalog();
  }
}

function renderCategoryStats(categoryKey) {
  const cfg = CATEGORY_CONFIG[categoryKey];
  const list = catalog[categoryKey] || [];
  statsModalTitle.textContent = `Stats: ${cfg.icon} ${cfg.name}`;

  if (!list.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">No entries in ${escapeHtml(cfg.name)} yet.</p>`;
    return;
  }

  const count = list.length;
  const rated = list.filter((item) => Number(item.rating) > 0);
  const avg = rated.length
    ? (rated.reduce((s, m) => s + Number(m.rating), 0) / rated.length).toFixed(2)
    : "—";

  const statusCounts = STATUS_ORDER.map((key) => ({
    key,
    label: cfg.statuses[key],
    count: list.filter((i) => (STATUS_ORDER.includes(i.status) ? i.status : "none") === key).length,
  }));

  const sortedByRating = [...rated].sort((a, b) => b.rating - a.rating);
  const best = sortedByRating[0];
  const worst = sortedByRating.length > 1 ? sortedByRating[sortedByRating.length - 1] : null;

  const genreCounts = {};
  list.forEach((m) => {
    splitGenres(m.genre).forEach((g) => {
      genreCounts[g] = (genreCounts[g] || 0) + 1;
    });
  });
  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${count}</strong><span>Total in tab</span></div>
      <div class="stats-box"><strong>${avg}</strong><span>Average rating</span></div>
      <div class="stats-box"><strong>${statusCounts.find((s) => s.key === "done").count}</strong><span>${escapeHtml(cfg.doneLabel)}</span></div>
    </div>

    <div class="stats-section-title">By status</div>
    ${statusCounts
      .map((s) => {
        const pct = Math.round((s.count / count) * 100);
        return `
          <div class="bar-row">
            <span>${escapeHtml(s.label)}</span>
            <div class="bar-track"><div class="bar-fill status-bar-${s.key}" style="width: ${pct}%"></div></div>
            <span>${s.count}</span>
          </div>
        `;
      })
      .join("")}

    ${
      topGenres.length
        ? `
      <div class="stats-section-title">Top genres</div>
      ${topGenres
        .map(([genre, num]) => {
          const pct = Math.min(100, Math.round((num / count) * 100));
          return `
            <div class="bar-row">
              <span>${escapeHtml(genre)}</span>
              <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
              <span>${num}</span>
            </div>
          `;
        })
        .join("")}
    `
        : ""
    }

    ${
      best
        ? `
      <div class="stats-section-title">Highlights</div>
      <div class="extremes-grid">
        <div class="extreme-card">
          <small>🏆 Highest rated</small>
          <strong>${escapeHtml(best.title)} (${best.rating}/10)</strong>
        </div>
        ${
          worst
            ? `
          <div class="extreme-card">
            <small>📉 Lowest rated</small>
            <strong>${escapeHtml(worst.title)} (${worst.rating}/10)</strong>
          </div>
        `
            : ""
        }
      </div>
    `
        : ""
    }
  `;
}

function renderNotesStats() {
  statsModalTitle.textContent = "Stats: 📝 Notes";

  if (!notes.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">No notes yet.</p>`;
    return;
  }

  const tagCounts = {};
  notes.forEach((n) => {
    const tag = (n.tag || "").trim() || "Untagged";
    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
  });
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const uniqueTags = Object.keys(tagCounts).filter((t) => t !== "Untagged").length;
  const totalWords = notes.reduce(
    (sum, n) => sum + ((n.content || "").trim().split(/\s+/).filter(Boolean).length),
    0
  );

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${notes.length}</strong><span>Total notes</span></div>
      <div class="stats-box"><strong>${uniqueTags}</strong><span>Unique tags</span></div>
      <div class="stats-box"><strong>${totalWords}</strong><span>Words written</span></div>
    </div>

    <div class="stats-section-title">By tags</div>
    ${topTags
      .map(([tag, num]) => {
        const pct = Math.round((num / notes.length) * 100);
        return `
          <div class="bar-row">
            <span>${escapeHtml(tag)}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
            <span>${num}</span>
          </div>
        `;
      })
      .join("")}
  `;
}

function renderGlobalStats() {
  statsModalTitle.textContent = "Overall Profile Stats";
  const allMedia = getAllMediaItems();
  const totalMedia = allMedia.length;

  if (!totalMedia && !notes.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">This profile is empty.</p>`;
    return;
  }

  const rated = allMedia.filter((item) => Number(item.rating) > 0);
  const avg = rated.length
    ? (rated.reduce((s, m) => s + Number(m.rating), 0) / rated.length).toFixed(2)
    : "—";
  const doneTotal = allMedia.filter((i) => i.status === "done").length;

  const categoryRows = Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => ({
    label: `${cfg.icon} ${cfg.name}`,
    count: (catalog[key] || []).length,
  }));

  const statusCounts = STATUS_ORDER.map((key) => ({
    key,
    label: GLOBAL_STATUS_LABELS[key],
    count: allMedia.filter((i) => (STATUS_ORDER.includes(i.status) ? i.status : "none") === key).length,
  }));

  const sortedByRating = [...rated].sort((a, b) => b.rating - a.rating);
  const best = sortedByRating[0];
  const worst = sortedByRating.length > 1 ? sortedByRating[sortedByRating.length - 1] : null;

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${totalMedia}</strong><span>Total in catalog</span></div>
      <div class="stats-box"><strong>${avg}</strong><span>Overall average</span></div>
      <div class="stats-box"><strong>${doneTotal}</strong><span>Completed</span></div>
    </div>

    <div class="stats-section-title">By section (plus ${notes.length} notes)</div>
    ${categoryRows
      .map((row) => {
        const pct = totalMedia ? Math.round((row.count / totalMedia) * 100) : 0;
        return `
          <div class="bar-row">
            <span>${escapeHtml(row.label)}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
            <span>${row.count}</span>
          </div>
        `;
      })
      .join("")}

    <div class="stats-section-title">By status across catalog</div>
    ${statusCounts
      .map((s) => {
        const pct = totalMedia ? Math.round((s.count / totalMedia) * 100) : 0;
        return `
          <div class="bar-row">
            <span>${escapeHtml(s.label)}</span>
            <div class="bar-track"><div class="bar-fill status-bar-${s.key}" style="width: ${pct}%"></div></div>
            <span>${s.count}</span>
          </div>
        `;
      })
      .join("")}

    ${
      best
        ? `
      <div class="stats-section-title">Profile highlights</div>
      <div class="extremes-grid">
        <div class="extreme-card">
          <small>🏆 Top rated</small>
          <strong>${escapeHtml(best.title)} (${best.rating}/10)</strong>
        </div>
        ${
          worst
            ? `
          <div class="extreme-card">
            <small>📉 Lowest rated</small>
            <strong>${escapeHtml(worst.title)} (${worst.rating}/10)</strong>
          </div>
        `
            : ""
        }
      </div>
    `
        : ""
    }
  `;
}

function renderDetailedStats() {
  statsCurrentTabBtn.textContent =
    activeTab === "notes"
      ? "📝 Notes"
      : `${CATEGORY_CONFIG[activeTab].icon} ${CATEGORY_CONFIG[activeTab].name}`;

  statsTabs.querySelectorAll(".stats-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.statsMode === statsViewMode);
  });

  if (statsViewMode === "all") {
    renderGlobalStats();
  } else if (activeTab === "notes") {
    renderNotesStats();
  } else {
    renderCategoryStats(activeTab);
  }
}

// --- Detail view modals ---
function openItemViewModal(item) {
  activeViewItem = item;
  const cfg = CATEGORY_CONFIG[activeTab];
  const status = STATUS_ORDER.includes(item.status) ? item.status : "none";

  viewItemCategory.textContent = `${cfg.icon} ${cfg.name}`;
  viewItemTitle.textContent = item.title;
  viewItemMeta.textContent = formatItemMeta(item);

  viewItemRating.className = `rating-badge ${getRatingClass(item.rating)}`;
  viewItemRating.textContent = Number(item.rating) > 0 ? `Your rating: ${item.rating}/10` : "Unrated";

  const extLine = formatExtRatingLine(item.extRating, item.extVotes, item.extSource);
  if (extLine) {
    viewItemExtRating.textContent = extLine;
    viewItemExtRating.classList.remove("hidden");
  } else {
    viewItemExtRating.classList.add("hidden");
  }

  viewItemStatus.className = `status-badge status-${status}`;
  viewItemStatus.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(getStatusLabel(activeTab, status))}</span>`;

  if (item.description) {
    viewItemDescription.textContent = item.description;
    viewItemDescWrap.classList.remove("hidden");
  } else {
    viewItemDescWrap.classList.add("hidden");
  }

  if (item.review) {
    viewItemReview.textContent = item.review;
    viewItemReviewWrap.classList.remove("hidden");
  } else if (!item.description) {
    viewItemReview.textContent = "No review added yet.";
    viewItemReviewWrap.classList.remove("hidden");
  } else {
    viewItemReviewWrap.classList.add("hidden");
  }

  viewItemEditBtn.classList.toggle("hidden", !isOwner);

  if (isSafeUrl(item.poster)) {
    viewItemPoster.innerHTML = `<img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" />`;
  } else {
    viewItemPoster.innerHTML = `<span class="poster-fallback">${cfg.icon}</span>`;
  }

  openModal(itemViewModal);
}

function openNoteViewModal(note) {
  activeViewNote = note;
  viewNoteTitle.textContent = note.title;
  viewNoteDate.textContent = note.date || "";
  viewNoteContent.textContent = note.content || "";

  if (note.tag) {
    viewNoteTag.textContent = note.tag;
    viewNoteTag.classList.remove("hidden");
  } else {
    viewNoteTag.classList.add("hidden");
  }

  viewNoteEditBtn.classList.toggle("hidden", !isOwner);
  openModal(noteViewModal);
}

// --- Edit modals ---
function openItemModal(item = null) {
  if (!isOwner) return;
  detailsRequestSeq++;
  const cfg = CATEGORY_CONFIG[activeTab];
  itemTitleInput.placeholder = cfg.titlePlaceholder;
  itemGenreLabel.textContent = cfg.genreLabel;
  itemGenreInput.placeholder = cfg.genrePlaceholder;
  posterSlotFallback.textContent = cfg.icon;
  mediaLookupInput.placeholder = `Search ${cfg.name.toLowerCase()} (${cfg.titlePlaceholder})...`;
  mediaLookupInput.value = "";
  mediaLookupSpinner.classList.add("hidden");
  hideLookupDropdown();

  if (item) {
    itemModalTitle.textContent = cfg.modalEdit;
    itemIdInput.value = item.id;
    itemTitleInput.value = item.title;
    itemYearInput.value = item.year || "";
    itemGenreInput.value = item.genre || "";
    itemPosterInput.value = item.poster || "";
    itemDescriptionInput.value = item.description || "";
    updatePosterPreview(item.poster || "");
    updateModalExtMeta(item.extRating, item.extVotes, item.extSource);
    updateModalStatusUI(item.status || "none");
    itemRatingInput.value = item.rating ?? 0;
    ratingValueLabel.textContent = Number(item.rating) > 0 ? `${item.rating} / 10` : "Unrated";
    itemReviewInput.value = item.review || "";
    deleteItemBtn.classList.remove("hidden");
  } else {
    itemModalTitle.textContent = cfg.modalAdd;
    itemForm.reset();
    itemIdInput.value = "";
    itemYearInput.value = "";
    itemPosterInput.value = "";
    itemDescriptionInput.value = "";
    updatePosterPreview("");
    updateModalExtMeta("", 0, "");
    updateModalStatusUI("plan");
    itemRatingInput.value = 0;
    ratingValueLabel.textContent = "Unrated";
    deleteItemBtn.classList.add("hidden");
  }

  openModal(itemModal);
  if (!item) {
    setTimeout(() => mediaLookupInput.focus(), 50);
  }
}

function openNoteModal(note = null) {
  if (!isOwner) return;
  if (note) {
    noteModalTitle.textContent = "Edit Note";
    noteIdInput.value = note.id;
    noteTitleInput.value = note.title;
    noteTagInput.value = note.tag || "";
    noteContentInput.value = note.content || "";
    deleteNoteBtn.classList.remove("hidden");
  } else {
    noteModalTitle.textContent = "New Note";
    noteForm.reset();
    noteIdInput.value = "";
    deleteNoteBtn.classList.add("hidden");
  }
  openModal(noteModal);
}

function openProfileModal() {
  if (!isOwner || !viewedProfile) return;
  inputAvatar.value = viewedProfile.avatar;
  inputName.value = viewedProfile.name;
  inputBio.value = viewedProfile.bio;
  openModal(profileModal);
}

// --- Auth ---
function setAuthMode(mode) {
  authMode = mode;
  authError.classList.add("hidden");
  authTabs.querySelectorAll(".stats-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.authMode === mode);
  });

  if (mode === "register") {
    authModalTitle.textContent = "Create Profile";
    authDisplayNameField.classList.remove("hidden");
    authPasswordInput.autocomplete = "new-password";
    authSubmitBtn.textContent = "Sign Up";
  } else {
    authModalTitle.textContent = "Sign In";
    authDisplayNameField.classList.add("hidden");
    authPasswordInput.autocomplete = "current-password";
    authSubmitBtn.textContent = "Sign In";
  }
}

function openAuthModal(mode = "login") {
  authForm.reset();
  setAuthMode(mode);
  openModal(authModal);
  setTimeout(() => authUsernameInput.focus(), 50);
}

// --- Load profile from Supabase ---
async function loadProfileView(targetUsername = "") {
  showStatusScreen("⏳", "Loading profile...", "Connecting to cloud database.");

  try {
    let loadedProfile = null;
    const requested = normalizeUsername(targetUsername);

    if (requested) {
      loadedProfile = await dbGetProfileByUsername(requested);
      if (!loadedProfile) {
        viewedProfile = null;
        isOwner = false;
        applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);
        updateTopBar();
        showStatusScreen(
          "🔎",
          `Profile @${requested} not found`,
          "Check the link or create your own media profile.",
          `
            <button type="button" class="btn-primary" id="statusRegisterBtn">Create Account</button>
            <button type="button" class="btn-secondary" id="statusHomeBtn">Go Home</button>
          `
        );
        return;
      }
    } else if (currentUserProfile) {
      loadedProfile = currentUserProfile;
    } else {
      loadedProfile = await dbGetProfileByUsername(DEFAULT_FEATURED_USERNAME);
      if (!loadedProfile) {
        viewedProfile = null;
        isOwner = false;
        applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);
        updateTopBar();
        showStatusScreen(
          "🎬",
          "Welcome!",
          `Register the first profile (e.g. @${DEFAULT_FEATURED_USERNAME}) to launch your cloud media diary.`,
          `
            <button type="button" class="btn-primary" id="statusRegisterBtn">Create Profile</button>
            <button type="button" class="btn-secondary" id="statusLoginBtn">Sign In</button>
          `
        );
        return;
      }
    }

    const userData = await dbLoadUserData(loadedProfile.id);
    viewedProfile = loadedProfile;
    isOwner = Boolean(currentUser && currentUser.id === loadedProfile.id);
    catalog = userData.catalog;
    notes = userData.notes;

    showProfileScreen();
    renderProfile();
    renderActiveView();
  } catch (err) {
    console.error(err);
    viewedProfile = null;
    isOwner = false;
    applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);
    updateTopBar();
    showStatusScreen(
      "⚠️",
      "Database connection error",
      err?.message || "Failed to load data from Supabase. Please refresh the page.",
      `<button type="button" class="btn-primary" id="statusRetryBtn">Retry</button>`
    );
  }
}

async function initApp() {
  renderColorSwatches();
  applyTheme(currentTheme);
  applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);

  try {
    currentUser = await authGetCurrentUser();
    if (currentUser) {
      currentUserProfile = await dbGetProfileById(currentUser.id);
    }
  } catch {
    currentUser = null;
    currentUserProfile = null;
  }

  updateTopBar();
  const urlUser = getRequestedUsernameFromUrl();
  await loadProfileView(urlUser);
}

// --- JSON Export / Import ---
function exportBackup() {
  if (!viewedProfile) return;
  const payload = {
    version: 4,
    exportedAt: new Date().toISOString(),
    profile: viewedProfile,
    catalog,
    notes,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${viewedProfile.username}-backup-${dateStamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function importBackupFile(file) {
  if (!isOwner || !currentUser) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    if (!parsed || typeof parsed !== "object" || (!parsed.catalog && !parsed.notes && !parsed.profile)) {
      alert("This file does not look like a valid backup for this site.");
      return;
    }

    if (!confirm("Importing will replace all current entries in your cloud profile. Continue?")) {
      return;
    }

    importDataBtn.disabled = true;
    importDataBtn.textContent = "Importing...";
    await dbReplaceAllUserData(currentUser.id, parsed);
    currentUserProfile = await dbGetProfileById(currentUser.id);
    await loadProfileView(currentUserProfile.username);

    closeModal(profileModal);
    alert("Data successfully imported to the cloud!");
  } catch (err) {
    alert(err?.message || "Failed to import file.");
  } finally {
    importDataBtn.disabled = false;
    importDataBtn.textContent = "⬆️ Import JSON";
  }
}

// --- Live search events ---
mediaLookupInput.addEventListener("input", () => {
  clearTimeout(lookupDebounceTimer);
  const query = mediaLookupInput.value;
  if (query.trim().length < 2) {
    mediaLookupSpinner.classList.add("hidden");
    hideLookupDropdown();
    return;
  }
  lookupDebounceTimer = setTimeout(() => runLiveMediaSearch(query), 350);
});

mediaLookupInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    clearTimeout(lookupDebounceTimer);
    runLiveMediaSearch(mediaLookupInput.value);
  }
});

mediaLookupResults.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-lookup-index]");
  if (!btn) return;
  const picked = lastLookupResults[Number(btn.dataset.lookupIndex)];
  if (!picked) return;

  // 1. Immediately populate known fields from the search hit
  itemTitleInput.value = picked.title || "";
  itemYearInput.value = picked.year || "";
  itemGenreInput.value = picked.genre || "";
  itemPosterInput.value = picked.poster || "";
  itemDescriptionInput.value = picked.description || "";
  updatePosterPreview(picked.poster || "");

  mediaLookupInput.value = "";
  hideLookupDropdown();

  // 2. Fetch full metadata (IMDb rating/votes/plot, Wikipedia summary, Open Library synopsis)
  const reqId = ++detailsRequestSeq;
  updateModalExtMeta(picked.extRating, picked.extVotes, picked.extSource, "⏳ Loading rating & overview...");

  const details = await fetchMediaDetails(activeTab, picked);
  if (reqId !== detailsRequestSeq) return;

  if (details.title) itemTitleInput.value = details.title;
  if (details.year) itemYearInput.value = details.year;
  if (details.genre) itemGenreInput.value = details.genre;
  if (details.poster) {
    itemPosterInput.value = details.poster;
    updatePosterPreview(details.poster);
  }
  if (details.description) {
    itemDescriptionInput.value = details.description;
  }

  updateModalExtMeta(
    details.extRating || picked.extRating || "",
    details.extVotes ?? picked.extVotes ?? 0,
    details.extSource || picked.extSource || ""
  );
});

// --- Theme & color events ---
themeToggleBtn.addEventListener("click", () => {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
  if (viewedProfile) {
    applyProfileAppearance(viewedProfile.accentColor, viewedProfile.neonEnabled);
  }
});

openColorBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  colorPopover.classList.toggle("hidden");
});

document.addEventListener("click", (e) => {
  if (!colorPopover.classList.contains("hidden") && !colorPickerWrap.contains(e.target)) {
    colorPopover.classList.add("hidden");
  }
  if (!mediaLookupResults.classList.contains("hidden") && !mediaLookupWrap.contains(e.target)) {
    hideLookupDropdown();
  }
});

colorSwatches.addEventListener("click", (e) => {
  const btn = e.target.closest(".color-swatch-btn");
  if (!btn || !isOwner) return;
  const hex = btn.dataset.hex;
  applyProfileAppearance(hex, neonToggleCheckbox.checked);
  persistAppearance(hex, neonToggleCheckbox.checked);
});

customColorInput.addEventListener("input", () => {
  if (!isOwner) return;
  applyProfileAppearance(customColorInput.value, neonToggleCheckbox.checked);
});

customColorInput.addEventListener("change", () => {
  if (!isOwner) return;
  persistAppearance(customColorInput.value, neonToggleCheckbox.checked);
});

resetColorBtn.addEventListener("click", () => {
  if (!isOwner) return;
  applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);
  persistAppearance(DEFAULT_ACCENT_COLOR, true);
});

neonToggleCheckbox.addEventListener("change", () => {
  if (!isOwner) return;
  const hex = customColorInput.value;
  const enabled = neonToggleCheckbox.checked;
  applyProfileAppearance(hex, enabled);
  persistAppearance(hex, enabled);
});

// --- General event handlers ---
statusViewActions.addEventListener("click", (e) => {
  if (e.target.id === "statusRegisterBtn") openAuthModal("register");
  if (e.target.id === "statusLoginBtn") openAuthModal("login");
  if (e.target.id === "statusRetryBtn") loadProfileView(getRequestedUsernameFromUrl());
  if (e.target.id === "statusHomeBtn") {
    setUrlUsername("");
    loadProfileView("");
  }
});

openAuthBtn.addEventListener("click", () => openAuthModal("login"));

myProfileBtn.addEventListener("click", () => {
  if (!currentUserProfile) return;
  setUrlUsername(currentUserProfile.username);
  loadProfileView(currentUserProfile.username);
});

shareProfileBtn.addEventListener("click", async () => {
  if (!viewedProfile) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(viewedProfile.username)}`;
  try {
    await navigator.clipboard.writeText(shareUrl);
    const oldText = shareProfileBtn.textContent;
    shareProfileBtn.textContent = "✓ Link copied";
    setTimeout(() => {
      shareProfileBtn.textContent = oldText;
    }, 1800);
  } catch {
    prompt("Copy profile link:", shareUrl);
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await authSignOut();
    currentUser = null;
    currentUserProfile = null;
    isOwner = false;
    if (viewedProfile) {
      renderProfile();
      renderActiveView();
    } else {
      await loadProfileView("");
    }
  } catch (err) {
    alert(err.message);
  }
});

authTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-auth-mode]");
  if (!btn) return;
  setAuthMode(btn.dataset.authMode);
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.classList.add("hidden");
  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = authMode === "register" ? "Creating profile..." : "Signing in...";

  try {
    const username = authUsernameInput.value;
    const password = authPasswordInput.value;

    const result =
      authMode === "register"
        ? await authSignUp(username, password, authDisplayNameInput.value)
        : await authSignIn(username, password);

    currentUser = result.user;
    currentUserProfile = await dbGetProfileById(currentUser.id);
    closeModal(authModal);

    setUrlUsername(currentUserProfile.username);
    await loadProfileView(currentUserProfile.username);
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove("hidden");
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = authMode === "register" ? "Sign Up" : "Sign In";
  }
});

migrateLocalBtn.addEventListener("click", async () => {
  const localData = readLocalBrowserData();
  if (!localData || !isOwner || !currentUser) return;

  migrateLocalBtn.disabled = true;
  migrateLocalBtn.textContent = "Migrating...";
  try {
    await dbReplaceAllUserData(currentUser.id, localData);
    localStorage.setItem(STORAGE_KEYS.migrationDismissed, "1");
    currentUserProfile = await dbGetProfileById(currentUser.id);
    await loadProfileView(currentUserProfile.username);
  } catch (err) {
    alert(err?.message || "Failed to migrate data.");
  } finally {
    migrateLocalBtn.disabled = false;
    migrateLocalBtn.textContent = "☁️ Migrate";
  }
});

dismissMigrationBtn.addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEYS.migrationDismissed, "1");
  migrationBanner.classList.add("hidden");
});

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeTab = btn.dataset.tab;
    activeStatusFilter = "all";
    searchInput.value = "";
    genreFilter.value = "all";
    renderActiveView();
  });
});

statusFilterBar.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-status-filter]");
  if (!pill) return;
  activeStatusFilter = pill.dataset.statusFilter;
  renderStatusFilters();
  renderCatalog();
});

searchInput.addEventListener("input", renderCatalog);
genreFilter.addEventListener("change", renderCatalog);
sortSelect.addEventListener("change", renderCatalog);
addItemBtn.addEventListener("click", () => openItemModal());

itemsGrid.addEventListener("click", async (e) => {
  const statusBtn = e.target.closest("[data-status-toggle]");
  if (statusBtn && isOwner) {
    e.stopPropagation();
    const id = statusBtn.dataset.statusToggle;
    const list = catalog[activeTab];
    const item = list.find((entry) => entry.id === id);
    if (!item) return;

    const prevStatus = item.status || "none";
    const nextStatus = getNextStatus(prevStatus);
    item.status = nextStatus;
    renderQuickStats();

    if (activeStatusFilter !== "all") {
      renderCatalog();
    } else {
      statusBtn.className = `status-cycle-btn status-${nextStatus} pop`;
      statusBtn.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(getStatusLabel(activeTab, nextStatus))}</span>`;
      setTimeout(() => statusBtn.classList.remove("pop"), 220);
    }

    try {
      await dbUpdateMediaItem(item.id, { status: nextStatus });
    } catch {
      item.status = prevStatus;
      renderQuickStats();
      renderCatalog();
      alert("Failed to save status to the cloud.");
    }
    return;
  }

  const card = e.target.closest(".media-card");
  if (!card) return;
  const found = (catalog[activeTab] || []).find((m) => m.id === card.dataset.id);
  if (found) openItemViewModal(found);
});

viewItemEditBtn.addEventListener("click", () => {
  if (!isOwner || !activeViewItem) return;
  const item = activeViewItem;
  closeModal(itemViewModal);
  openItemModal(item);
});

itemStatusBtn.addEventListener("click", () => {
  updateModalStatusUI(getNextStatus(modalCurrentStatus));
  itemStatusBtn.classList.add("pop");
  setTimeout(() => itemStatusBtn.classList.remove("pop"), 220);
});

itemRatingInput.addEventListener("input", () => {
  const val = Number(itemRatingInput.value);
  ratingValueLabel.textContent = val > 0 ? `${val} / 10` : "Unrated";
});

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isOwner || !currentUser) return;

  const id = itemIdInput.value;
  const title = itemTitleInput.value.trim();
  let poster = itemPosterInput.value.trim();

  saveItemBtn.disabled = true;
  saveItemBtn.textContent = "Saving...";

  try {
    if (!poster && title) {
      poster = await findPosterOnline(activeTab, title);
    }

    const parsedYear = Number(itemYearInput.value);
    const payload = {
      title,
      year: parsedYear > 1880 ? parsedYear : null,
      genre: itemGenreInput.value.trim(),
      rating: Number(itemRatingInput.value),
      status: modalCurrentStatus,
      poster,
      review: itemReviewInput.value.trim(),
      description: itemDescriptionInput.value.trim(),
      extRating: modalExtMeta.extRating,
      extVotes: modalExtMeta.extVotes,
      extSource: modalExtMeta.extSource,
    };

    if (id) {
      const updated = await dbUpdateMediaItem(id, payload);
      catalog[activeTab] = catalog[activeTab].map((m) => (m.id === id ? updated : m));
      if (poster) clearPosterFailed(id);
      else markPosterFailed(id, title);
    } else {
      const created = await dbCreateMediaItem(currentUser.id, activeTab, payload);
      catalog[activeTab].unshift(created);
      if (!poster) markPosterFailed(created.id, title);
    }

    updateMigrationBanner();
    renderActiveView();
    closeModal(itemModal);
  } catch (err) {
    alert(err?.message || "Failed to save entry.");
  } finally {
    saveItemBtn.disabled = false;
    saveItemBtn.textContent = "Save";
  }
});

deleteItemBtn.addEventListener("click", async () => {
  const id = itemIdInput.value;
  if (!id || !isOwner) return;
  const target = (catalog[activeTab] || []).find((m) => m.id === id);
  const label = target ? `"${target.title}"` : "this entry";
  if (!confirm(`Delete ${label}? This action cannot be undone.`)) return;

  try {
    await dbDeleteMediaItem(id);
    catalog[activeTab] = catalog[activeTab].filter((m) => m.id !== id);
    clearPosterFailed(id);
    renderActiveView();
    closeModal(itemModal);
  } catch (err) {
    alert(err?.message || "Failed to delete entry.");
  }
});

notesSearchInput.addEventListener("input", renderNotes);
addNoteBtn.addEventListener("click", () => openNoteModal());

notesGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".note-card");
  if (!card) return;
  const found = notes.find((n) => n.id === card.dataset.noteId);
  if (found) openNoteViewModal(found);
});

viewNoteEditBtn.addEventListener("click", () => {
  if (!isOwner || !activeViewNote) return;
  const note = activeViewNote;
  closeModal(noteViewModal);
  openNoteModal(note);
});

noteForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isOwner || !currentUser) return;

  const id = noteIdInput.value;
  const notePayload = {
    title: noteTitleInput.value.trim(),
    tag: noteTagInput.value.trim(),
    content: noteContentInput.value.trim(),
    date: new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };

  saveNoteBtn.disabled = true;
  saveNoteBtn.textContent = "Saving...";

  try {
    if (id) {
      const updated = await dbUpdateNote(id, notePayload);
      notes = notes.map((n) => (n.id === id ? updated : n));
    } else {
      const created = await dbCreateNote(currentUser.id, notePayload);
      notes.unshift(created);
    }

    updateMigrationBanner();
    renderActiveView();
    closeModal(noteModal);
  } catch (err) {
    alert(err?.message || "Failed to save note.");
  } finally {
    saveNoteBtn.disabled = false;
    saveNoteBtn.textContent = "Save";
  }
});

deleteNoteBtn.addEventListener("click", async () => {
  const id = noteIdInput.value;
  if (!id || !isOwner) return;
  const target = notes.find((n) => n.id === id);
  const label = target ? `"${target.title}"` : "this note";
  if (!confirm(`Delete note ${label}? This action cannot be undone.`)) return;

  try {
    await dbDeleteNote(id);
    notes = notes.filter((n) => n.id !== id);
    renderActiveView();
    closeModal(noteModal);
  } catch (err) {
    alert(err?.message || "Failed to delete note.");
  }
});

[avatarBtn, profileName, profileBio].forEach((el) =>
  el.addEventListener("click", openProfileModal)
);

document.getElementById("emojiPresets").addEventListener("click", (e) => {
  if (e.target.classList.contains("emoji-chip")) {
    inputAvatar.value = e.target.textContent;
  }
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isOwner || !currentUser) return;

  saveProfileBtn.disabled = true;
  saveProfileBtn.textContent = "Saving...";

  try {
    const updated = await dbUpdateProfile(currentUser.id, {
      avatar: inputAvatar.value.trim() || "🎬",
      name: inputName.value.trim() || viewedProfile.username,
      bio: inputBio.value.trim(),
    });
    viewedProfile = updated;
    currentUserProfile = updated;
    renderProfile();
    closeModal(profileModal);
  } catch (err) {
    alert(err?.message || "Failed to update profile.");
  } finally {
    saveProfileBtn.disabled = false;
    saveProfileBtn.textContent = "Save";
  }
});

exportDataBtn.addEventListener("click", exportBackup);
importDataBtn.addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", async () => {
  const file = importFileInput.files?.[0];
  if (file) {
    await importBackupFile(file);
  }
  importFileInput.value = "";
});

[openStatsBtn, document.getElementById("quickStatsMore")].forEach((btn) =>
  btn.addEventListener("click", () => {
    statsViewMode = "current";
    renderDetailedStats();
    openModal(statsModal);
  })
);

statsTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-stats-mode]");
  if (!btn) return;
  statsViewMode = btn.dataset.statsMode;
  renderDetailedStats();
});

document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(document.getElementById(btn.dataset.close)));
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!mediaLookupResults.classList.contains("hidden")) {
      hideLookupDropdown();
      return;
    }
    colorPopover.classList.add("hidden");
    [authModal, itemViewModal, noteViewModal, itemModal, noteModal, profileModal, statsModal].forEach(
      closeModal
    );
  }
});

window.addEventListener("popstate", () => {
  loadProfileView(getRequestedUsernameFromUrl());
});

// Start app
initApp();
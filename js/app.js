let currentUser = null;
let currentUserProfile = null;
let viewedProfile = null;
let isOwner = false;

let catalog = createEmptyCatalog();
let notes = [];
let failedPosters = loadFailedPosters();

let activeTab = "movies";
let activeStatusFilter = "all";
let statsViewMode = "current";
let authMode = "login";
let activeViewItem = null;
let activeViewNote = null;
const inFlightPosterIds = new Set();

// Верхняя панель и экраны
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

// Миграция локальных данных
const migrationBanner = document.getElementById("migrationBanner");
const migrationSubtext = document.getElementById("migrationSubtext");
const migrateLocalBtn = document.getElementById("migrateLocalBtn");
const dismissMigrationBtn = document.getElementById("dismissMigrationBtn");

// Элементы профиля и статистики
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

// Разделы
const catalogSection = document.getElementById("catalogSection");
const notesSection = document.getElementById("notesSection");

// Элементы каталога
const itemsGrid = document.getElementById("itemsGrid");
const emptyFilterState = document.getElementById("emptyFilterState");
const emptyFilterTitle = document.getElementById("emptyFilterTitle");
const emptyFilterText = document.getElementById("emptyFilterText");
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");
const addItemBtn = document.getElementById("addItemBtn");
const statusFilterBar = document.getElementById("statusFilterBar");

// Элементы заметок
const notesSearchInput = document.getElementById("notesSearchInput");
const addNoteBtn = document.getElementById("addNoteBtn");
const notesGrid = document.getElementById("notesGrid");
const emptyNotesState = document.getElementById("emptyNotesState");

// Модалка авторизации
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

// Модалка просмотра карточки
const itemViewModal = document.getElementById("itemViewModal");
const viewItemCategory = document.getElementById("viewItemCategory");
const viewItemPoster = document.getElementById("viewItemPoster");
const viewItemTitle = document.getElementById("viewItemTitle");
const viewItemMeta = document.getElementById("viewItemMeta");
const viewItemRating = document.getElementById("viewItemRating");
const viewItemStatus = document.getElementById("viewItemStatus");
const viewItemReview = document.getElementById("viewItemReview");
const viewItemEditBtn = document.getElementById("viewItemEditBtn");

// Модалка просмотра заметки
const noteViewModal = document.getElementById("noteViewModal");
const viewNoteTitle = document.getElementById("viewNoteTitle");
const viewNoteTag = document.getElementById("viewNoteTag");
const viewNoteDate = document.getElementById("viewNoteDate");
const viewNoteContent = document.getElementById("viewNoteContent");
const viewNoteEditBtn = document.getElementById("viewNoteEditBtn");

// Модалка редактирования карточки каталога
const itemModal = document.getElementById("itemModal");
const itemForm = document.getElementById("itemForm");
const itemModalTitle = document.getElementById("itemModalTitle");
const itemIdInput = document.getElementById("itemId");
const itemTitleInput = document.getElementById("itemTitle");
const itemYearInput = document.getElementById("itemYear");
const itemGenreLabel = document.getElementById("itemGenreLabel");
const itemGenreInput = document.getElementById("itemGenre");
const itemStatusBtn = document.getElementById("itemStatusBtn");
const itemStatusText = document.getElementById("itemStatusText");
const itemPosterInput = document.getElementById("itemPoster");
const findPosterBtn = document.getElementById("findPosterBtn");
const posterPreviewWrap = document.getElementById("posterPreviewWrap");
const posterPreviewImg = document.getElementById("posterPreviewImg");
const clearPosterBtn = document.getElementById("clearPosterBtn");
const itemRatingInput = document.getElementById("itemRating");
const ratingValueLabel = document.getElementById("ratingValueLabel");
const itemReviewInput = document.getElementById("itemReview");
const deleteItemBtn = document.getElementById("deleteItemBtn");
const saveItemBtn = document.getElementById("saveItemBtn");

let modalCurrentStatus = "none";

// Модалка заметки
const noteModal = document.getElementById("noteModal");
const noteForm = document.getElementById("noteForm");
const noteModalTitle = document.getElementById("noteModalTitle");
const noteIdInput = document.getElementById("noteId");
const noteTitleInput = document.getElementById("noteTitle");
const noteTagInput = document.getElementById("noteTag");
const noteContentInput = document.getElementById("noteContent");
const deleteNoteBtn = document.getElementById("deleteNoteBtn");
const saveNoteBtn = document.getElementById("saveNoteBtn");

// Модалка профиля
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const inputAvatar = document.getElementById("inputAvatar");
const inputName = document.getElementById("inputName");
const inputBio = document.getElementById("inputBio");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const exportDataBtn = document.getElementById("exportDataBtn");
const importDataBtn = document.getElementById("importDataBtn");
const importFileInput = document.getElementById("importFileInput");

// Модалка статистики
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

  if (currentUser && currentUserProfile) {
    openAuthBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    logoutBtn.textContent = `Выйти (@${currentUserProfile.username})`;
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
    migrationSubtext.textContent = `Найдено записей: ${localData.totalItems}. Можно загрузить их в твой облачный профиль в один клик.`;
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

function updatePosterPreview(url) {
  if (isSafeUrl(url)) {
    posterPreviewImg.src = url.trim();
    posterPreviewWrap.classList.remove("hidden");
  } else {
    posterPreviewImg.removeAttribute("src");
    posterPreviewWrap.classList.add("hidden");
  }
}

function renderProfile() {
  if (!viewedProfile) return;

  document.title = `${viewedProfile.name} (@${viewedProfile.username}) — Профиль`;
  avatarBtn.textContent = viewedProfile.avatar || "🎬";
  profileName.textContent = viewedProfile.name || viewedProfile.username;
  profileHandle.textContent = `@${viewedProfile.username}`;
  profileBio.textContent =
    viewedProfile.bio || (isOwner ? "Нажми, чтобы добавить описание" : "");

  [avatarBtn, profileName, profileBio].forEach((el) => {
    el.classList.toggle("readonly", !isOwner);
    el.title = isOwner ? "Нажми, чтобы настроить профиль" : "";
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
    quickCountLabel.textContent = "заметок";
    quickAvg.textContent = allMedia.length;
    quickAvgLabel.textContent = "в каталоге";
    quickDone.textContent = doneTotal;
    quickDoneLabel.textContent = "завершено";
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
  quickAvgLabel.textContent = "средняя";
  quickDone.textContent = doneCount;
  quickDoneLabel.textContent = cfg.doneLabel;
}

function renderStatusFilters() {
  const cfg = CATEGORY_CONFIG[activeTab];
  const pills = [
    { key: "all", label: "Все", dotClass: "" },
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
  const genres = [...new Set(list.map((m) => (m.genre || "").trim()).filter(Boolean))].sort();
  genreFilter.innerHTML =
    '<option value="all">Все жанры</option>' +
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
      (item.genre || "").toLowerCase().includes(query);
    const matchesGenre = selectedGenre === "all" || item.genre === selectedGenre;
    const itemStatus = STATUS_ORDER.includes(item.status) ? item.status : "none";
    const matchesStatus = activeStatusFilter === "all" || itemStatus === activeStatusFilter;
    return matchesQuery && matchesGenre && matchesStatus;
  });

  filtered.sort((a, b) => {
    if (sortMode === "rating-desc" || sortMode === "rating-asc") {
      const ra = Number(a.rating) || 0;
      const rb = Number(b.rating) || 0;
      if (ra === 0 && rb === 0) return a.title.localeCompare(b.title, "ru");
      if (ra === 0) return 1;
      if (rb === 0) return -1;
      return sortMode === "rating-desc" ? rb - ra : ra - rb;
    }
    if (sortMode === "year-desc") return (b.year || 0) - (a.year || 0);
    return a.title.localeCompare(b.title, "ru");
  });

  if (!filtered.length) {
    itemsGrid.innerHTML = "";
    if (!list.length) {
      emptyFilterTitle.textContent = `В разделе «${cfg.name}» пока пусто`;
      emptyFilterText.textContent = isOwner
        ? "Нажми кнопку «+ Добавить», чтобы создать первую запись."
        : "Пользователь ещё не добавил записи в этот раздел.";
    } else {
      emptyFilterTitle.textContent = "Ничего не найдено";
      emptyFilterText.textContent = "Попробуй изменить запрос или сбросить фильтры.";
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
      const statusHtml = isOwner
        ? `<button
            type="button"
            class="status-cycle-btn status-${status}"
            data-status-toggle="${escapeHtml(item.id)}"
            title="Нажми, чтобы сменить статус"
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
              <div class="card-meta">${escapeHtml(item.year)} · ${escapeHtml(item.genre)}</div>
            </div>
            <span class="rating-badge ${getRatingClass(item.rating)}">${formatRating(item.rating)}</span>
          </div>
          ${item.review ? `<p class="card-review">${escapeHtml(item.review)}</p>` : ""}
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
      // Сохраняем найденный постер в Supabase только если это наш профиль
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
  statsModalTitle.textContent = `Статистика: ${cfg.icon} ${cfg.name}`;

  if (!list.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">В разделе «${cfg.name}» пока пусто.</p>`;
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
    if (m.genre) genreCounts[m.genre] = (genreCounts[m.genre] || 0) + 1;
  });
  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${count}</strong><span>Всего в разделе</span></div>
      <div class="stats-box"><strong>${avg}</strong><span>Средняя оценка</span></div>
      <div class="stats-box"><strong>${statusCounts.find((s) => s.key === "done").count}</strong><span>${cfg.doneLabel}</span></div>
    </div>

    <div class="stats-section-title">По статусам</div>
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

    <div class="stats-section-title">Популярные жанры</div>
    ${topGenres
      .map(([genre, num]) => {
        const pct = Math.round((num / count) * 100);
        return `
          <div class="bar-row">
            <span>${escapeHtml(genre)}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
            <span>${num}</span>
          </div>
        `;
      })
      .join("")}

    ${
      best
        ? `
      <div class="stats-section-title">Крайности</div>
      <div class="extremes-grid">
        <div class="extreme-card">
          <small>🏆 Лучшее</small>
          <strong>${escapeHtml(best.title)} (${best.rating}/10)</strong>
        </div>
        ${
          worst
            ? `
          <div class="extreme-card">
            <small>📉 Ниже всего</small>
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
  statsModalTitle.textContent = "Статистика: 📝 Заметки";

  if (!notes.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">Заметок пока нет.</p>`;
    return;
  }

  const tagCounts = {};
  notes.forEach((n) => {
    const tag = (n.tag || "").trim() || "Без тега";
    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
  });
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const uniqueTags = Object.keys(tagCounts).filter((t) => t !== "Без тега").length;
  const totalWords = notes.reduce(
    (sum, n) => sum + ((n.content || "").trim().split(/\s+/).filter(Boolean).length),
    0
  );

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${notes.length}</strong><span>Всего заметок</span></div>
      <div class="stats-box"><strong>${uniqueTags}</strong><span>Уникальных тегов</span></div>
      <div class="stats-box"><strong>${totalWords}</strong><span>Слов написано</span></div>
    </div>

    <div class="stats-section-title">По тегам</div>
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
  statsModalTitle.textContent = "Общая статистика профиля";
  const allMedia = getAllMediaItems();
  const totalMedia = allMedia.length;

  if (!totalMedia && !notes.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">Профиль пока пуст.</p>`;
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
      <div class="stats-box"><strong>${totalMedia}</strong><span>Всего в каталоге</span></div>
      <div class="stats-box"><strong>${avg}</strong><span>Общая средняя</span></div>
      <div class="stats-box"><strong>${doneTotal}</strong><span>Завершено</span></div>
    </div>

    <div class="stats-section-title">По разделам (и заметок: ${notes.length})</div>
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

    <div class="stats-section-title">По статусам во всём каталоге</div>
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
      <div class="stats-section-title">Крайности всего профиля</div>
      <div class="extremes-grid">
        <div class="extreme-card">
          <small>🏆 Высшая оценка</small>
          <strong>${escapeHtml(best.title)} (${best.rating}/10)</strong>
        </div>
        ${
          worst
            ? `
          <div class="extreme-card">
            <small>📉 Ниже всего</small>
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
      ? "📝 Заметки"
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

// --- Окна просмотра карточек и заметок ---
function openItemViewModal(item) {
  activeViewItem = item;
  const cfg = CATEGORY_CONFIG[activeTab];
  const status = STATUS_ORDER.includes(item.status) ? item.status : "none";

  viewItemCategory.textContent = `${cfg.icon} ${cfg.name}`;
  viewItemTitle.textContent = item.title;
  viewItemMeta.textContent = `${item.year} · ${item.genre}`;
  viewItemRating.className = `rating-badge ${getRatingClass(item.rating)}`;
  viewItemRating.textContent = Number(item.rating) > 0 ? `${item.rating} / 10` : "Без оценки";

  viewItemStatus.className = `status-badge status-${status}`;
  viewItemStatus.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(getStatusLabel(activeTab, status))}</span>`;

  viewItemReview.textContent = item.review || "Отзыв пока не добавлен.";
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

// --- Модалки редактирования (только для владельца) ---
function openItemModal(item = null) {
  if (!isOwner) return;
  const cfg = CATEGORY_CONFIG[activeTab];
  itemTitleInput.placeholder = cfg.titlePlaceholder;
  itemGenreLabel.textContent = cfg.genreLabel;
  itemGenreInput.placeholder = cfg.genrePlaceholder;

  if (item) {
    itemModalTitle.textContent = cfg.modalEdit;
    itemIdInput.value = item.id;
    itemTitleInput.value = item.title;
    itemYearInput.value = item.year;
    itemGenreInput.value = item.genre;
    itemPosterInput.value = item.poster || "";
    updatePosterPreview(item.poster || "");
    updateModalStatusUI(item.status || "none");
    itemRatingInput.value = item.rating ?? 0;
    ratingValueLabel.textContent = Number(item.rating) > 0 ? `${item.rating} / 10` : "Без оценки";
    itemReviewInput.value = item.review || "";
    deleteItemBtn.classList.remove("hidden");
  } else {
    itemModalTitle.textContent = cfg.modalAdd;
    itemForm.reset();
    itemIdInput.value = "";
    itemYearInput.value = new Date().getFullYear();
    itemPosterInput.value = "";
    updatePosterPreview("");
    updateModalStatusUI("plan");
    itemRatingInput.value = 0;
    ratingValueLabel.textContent = "Без оценки";
    deleteItemBtn.classList.add("hidden");
  }
  openModal(itemModal);
}

function openNoteModal(note = null) {
  if (!isOwner) return;
  if (note) {
    noteModalTitle.textContent = "Редактировать заметку";
    noteIdInput.value = note.id;
    noteTitleInput.value = note.title;
    noteTagInput.value = note.tag || "";
    noteContentInput.value = note.content || "";
    deleteNoteBtn.classList.remove("hidden");
  } else {
    noteModalTitle.textContent = "Новая заметка";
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

// --- Авторизация ---
function setAuthMode(mode) {
  authMode = mode;
  authError.classList.add("hidden");
  authTabs.querySelectorAll(".stats-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.authMode === mode);
  });

  if (mode === "register") {
    authModalTitle.textContent = "Создать профиль";
    authDisplayNameField.classList.remove("hidden");
    authPasswordInput.autocomplete = "new-password";
    authSubmitBtn.textContent = "Зарегистрироваться";
  } else {
    authModalTitle.textContent = "Вход в профиль";
    authDisplayNameField.classList.add("hidden");
    authPasswordInput.autocomplete = "current-password";
    authSubmitBtn.textContent = "Войти";
  }
}

function openAuthModal(mode = "login") {
  authForm.reset();
  setAuthMode(mode);
  openModal(authModal);
  setTimeout(() => authUsernameInput.focus(), 50);
}

// --- Загрузка профиля из Supabase ---
async function loadProfileView(targetUsername = "") {
  showStatusScreen("⏳", "Загрузка профиля...", "Подключаемся к облачной базе.");

  try {
    let loadedProfile = null;
    const requested = normalizeUsername(targetUsername);

    if (requested) {
      loadedProfile = await dbGetProfileByUsername(requested);
      if (!loadedProfile) {
        viewedProfile = null;
        isOwner = false;
        updateTopBar();
        showStatusScreen(
          "🔎",
          `Профиль @${requested} не найден`,
          "Проверь ссылку или создай свой собственный медиа-профиль.",
          `
            <button type="button" class="btn-primary" id="statusRegisterBtn">Создать аккаунт</button>
            <button type="button" class="btn-secondary" id="statusHomeBtn">На главную</button>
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
        updateTopBar();
        showStatusScreen(
          "🎬",
          "Добро пожаловать!",
          `Зарегистрируй первый профиль (например, @${DEFAULT_FEATURED_USERNAME}), чтобы запустить свой облачный медиа-дневник.`,
          `
            <button type="button" class="btn-primary" id="statusRegisterBtn">Создать профиль</button>
            <button type="button" class="btn-secondary" id="statusLoginBtn">Войти</button>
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
    updateTopBar();
    showStatusScreen(
      "⚠️",
      "Ошибка подключения к базе",
      err?.message || "Не удалось загрузить данные из Supabase. Попробуй обновить страницу.",
      `<button type="button" class="btn-primary" id="statusRetryBtn">Повторить</button>`
    );
  }
}

async function initApp() {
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

// --- Экспорт и импорт JSON ---
function exportBackup() {
  if (!viewedProfile) return;
  const payload = {
    version: 2,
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
      alert("Файл не похож на резервную копию этого сайта.");
      return;
    }

    if (!confirm("Импорт заменит все текущие записи в твоём облачном профиле. Продолжить?")) {
      return;
    }

    importDataBtn.disabled = true;
    importDataBtn.textContent = "Загружаю...";
    await dbReplaceAllUserData(currentUser.id, parsed);
    currentUserProfile = await dbGetProfileById(currentUser.id);
    await loadProfileView(currentUserProfile.username);

    closeModal(profileModal);
    alert("Данные успешно загружены в облако!");
  } catch (err) {
    alert(err?.message || "Не удалось импортировать файл.");
  } finally {
    importDataBtn.disabled = false;
    importDataBtn.textContent = "⬆️ Импорт JSON";
  }
}

// --- Обработчики событий ---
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
    shareProfileBtn.textContent = "✓ Ссылка скопирована";
    setTimeout(() => {
      shareProfileBtn.textContent = oldText;
    }, 1800);
  } catch {
    prompt("Скопируй ссылку на профиль:", shareUrl);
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
  authSubmitBtn.textContent = authMode === "register" ? "Создаю профиль..." : "Вхожу...";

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
    authSubmitBtn.textContent = authMode === "register" ? "Зарегистрироваться" : "Войти";
  }
});

// Перенос локальных записей из браузера в облако
migrateLocalBtn.addEventListener("click", async () => {
  const localData = readLocalBrowserData();
  if (!localData || !isOwner || !currentUser) return;

  migrateLocalBtn.disabled = true;
  migrateLocalBtn.textContent = "Переношу...";
  try {
    await dbReplaceAllUserData(currentUser.id, localData);
    localStorage.setItem(STORAGE_KEYS.migrationDismissed, "1");
    currentUserProfile = await dbGetProfileById(currentUser.id);
    await loadProfileView(currentUserProfile.username);
  } catch (err) {
    alert(err?.message || "Не удалось перенести данные.");
  } finally {
    migrateLocalBtn.disabled = false;
    migrateLocalBtn.textContent = "☁️ Перенести";
  }
});

dismissMigrationBtn.addEventListener("click", () => {
  localStorage.setItem(STORAGE_KEYS.migrationDismissed, "1");
  migrationBanner.classList.add("hidden");
});

// Переключение вкладок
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

// Клик по карточке (просмотр) или смена статуса в 1 клик (только владелец)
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
      alert("Не удалось сохранить статус в облаке.");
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

findPosterBtn.addEventListener("click", async () => {
  const title = itemTitleInput.value.trim();
  if (!title) {
    itemTitleInput.focus();
    return;
  }
  const currentId = itemIdInput.value;
  if (currentId) clearPosterFailed(currentId);

  findPosterBtn.disabled = true;
  findPosterBtn.textContent = "Ищу...";
  const foundUrl = await findPosterOnline(activeTab, title);
  findPosterBtn.disabled = false;
  findPosterBtn.textContent = "🔍 Найти";

  if (foundUrl) {
    itemPosterInput.value = foundUrl;
    updatePosterPreview(foundUrl);
  } else {
    alert("Постер не нашёлся автоматически — попробуй английское название или вставь ссылку вручную.");
  }
});

itemPosterInput.addEventListener("input", () => updatePosterPreview(itemPosterInput.value));
clearPosterBtn.addEventListener("click", () => {
  itemPosterInput.value = "";
  updatePosterPreview("");
});

itemRatingInput.addEventListener("input", () => {
  const val = Number(itemRatingInput.value);
  ratingValueLabel.textContent = val > 0 ? `${val} / 10` : "Без оценки";
});

itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!isOwner || !currentUser) return;

  const id = itemIdInput.value;
  const title = itemTitleInput.value.trim();
  let poster = itemPosterInput.value.trim();

  saveItemBtn.disabled = true;
  saveItemBtn.textContent = "Сохраняю...";

  try {
    if (!poster && title) {
      poster = await findPosterOnline(activeTab, title);
    }

    const payload = {
      title,
      year: Number(itemYearInput.value),
      genre: itemGenreInput.value.trim(),
      rating: Number(itemRatingInput.value),
      status: modalCurrentStatus,
      poster,
      review: itemReviewInput.value.trim(),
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
    alert(err?.message || "Не удалось сохранить запись.");
  } finally {
    saveItemBtn.disabled = false;
    saveItemBtn.textContent = "Сохранить";
  }
});

deleteItemBtn.addEventListener("click", async () => {
  const id = itemIdInput.value;
  if (!id || !isOwner) return;
  const target = (catalog[activeTab] || []).find((m) => m.id === id);
  const label = target ? `«${target.title}»` : "эту карточку";
  if (!confirm(`Удалить ${label}? Это действие нельзя отменить.`)) return;

  try {
    await dbDeleteMediaItem(id);
    catalog[activeTab] = catalog[activeTab].filter((m) => m.id !== id);
    clearPosterFailed(id);
    renderActiveView();
    closeModal(itemModal);
  } catch (err) {
    alert(err?.message || "Не удалось удалить запись.");
  }
});

// События заметок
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
    date: new Date().toLocaleDateString("ru-RU"),
  };

  saveNoteBtn.disabled = true;
  saveNoteBtn.textContent = "Сохраняю...";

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
    alert(err?.message || "Не удалось сохранить заметку.");
  } finally {
    saveNoteBtn.disabled = false;
    saveNoteBtn.textContent = "Сохранить";
  }
});

deleteNoteBtn.addEventListener("click", async () => {
  const id = noteIdInput.value;
  if (!id || !isOwner) return;
  const target = notes.find((n) => n.id === id);
  const label = target ? `«${target.title}»` : "эту заметку";
  if (!confirm(`Удалить заметку ${label}? Это действие нельзя отменить.`)) return;

  try {
    await dbDeleteNote(id);
    notes = notes.filter((n) => n.id !== id);
    renderActiveView();
    closeModal(noteModal);
  } catch (err) {
    alert(err?.message || "Не удалось удалить заметку.");
  }
});

// События профиля и резервной копии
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
  saveProfileBtn.textContent = "Сохраняю...";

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
    alert(err?.message || "Не удалось обновить профиль.");
  } finally {
    saveProfileBtn.disabled = false;
    saveProfileBtn.textContent = "Сохранить";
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

// Статистика и закрытие модалок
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
    [authModal, itemViewModal, noteViewModal, itemModal, noteModal, profileModal, statsModal].forEach(
      closeModal
    );
  }
});

window.addEventListener("popstate", () => {
  loadProfileView(getRequestedUsernameFromUrl());
});

// Запуск приложения
initApp();
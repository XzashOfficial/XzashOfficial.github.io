let catalog = loadCatalog();
let notes = loadNotes();
let profile = loadProfile();

let activeTab = "movies";
let activeStatusFilter = "all";
const attemptedPosterIds = new Set();

// Элементы профиля и статистики
const avatarBtn = document.getElementById("avatarBtn");
const profileName = document.getElementById("profileName");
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
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");
const addItemBtn = document.getElementById("addItemBtn");
const statusFilterBar = document.getElementById("statusFilterBar");

// Элементы заметок
const notesSearchInput = document.getElementById("notesSearchInput");
const notesGrid = document.getElementById("notesGrid");
const emptyNotesState = document.getElementById("emptyNotesState");

// Модалка карточки каталога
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

// Модалка профиля
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const inputAvatar = document.getElementById("inputAvatar");
const inputName = document.getElementById("inputName");
const inputBio = document.getElementById("inputBio");

// Модалка статистики
const statsModal = document.getElementById("statsModal");
const statsModalTitle = document.getElementById("statsModalTitle");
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
  avatarBtn.textContent = profile.avatar || "🎬";
  profileName.textContent = profile.name || "XzashOfficial";
  profileBio.textContent = profile.bio || "Нажми, чтобы добавить описание";
}

function renderQuickStats() {
  if (activeTab === "notes") {
    const allMedia = [
      ...catalog.movies,
      ...catalog.series,
      ...catalog.games,
      ...catalog.books,
    ];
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
      dotClass: `status-${statusKey}`,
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
        ${p.dotClass ? `<span class="status-dot ${p.dotClass}" style="background: currentColor"></span>` : ""}
        ${escapeHtml(p.label)}
      </button>
    `
    )
    .join("");

  // Подкрасим точки в фильтре соответствующими цветами
  statusFilterBar.querySelectorAll(".status-dot").forEach((dot) => {
    if (dot.classList.contains("status-none")) dot.style.color = "#94a3b8";
    if (dot.classList.contains("status-plan")) dot.style.color = "#facc15";
    if (dot.classList.contains("status-done")) dot.style.color = "#4ade80";
    if (dot.classList.contains("status-dropped")) dot.style.color = "#f87171";
  });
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

  let filtered = list.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query) ||
      (item.review || "").toLowerCase().includes(query) ||
      (item.genre || "").toLowerCase().includes(query);
    const matchesGenre = selectedGenre === "all" || item.genre === selectedGenre;
    const itemStatus = item.status || "none";
    const matchesStatus = activeStatusFilter === "all" || itemStatus === activeStatusFilter;
    return matchesQuery && matchesGenre && matchesStatus;
  });

  filtered.sort((a, b) => {
    if (sortMode === "rating-desc") return (b.rating || 0) - (a.rating || 0);
    if (sortMode === "rating-asc") return (a.rating || 0) - (b.rating || 0);
    if (sortMode === "year-desc") return (b.year || 0) - (a.year || 0);
    return a.title.localeCompare(b.title, "ru");
  });

  if (!filtered.length) {
    itemsGrid.innerHTML = "";
    emptyFilterState.classList.remove("hidden");
    return;
  }

  emptyFilterState.classList.add("hidden");
  itemsGrid.innerHTML = filtered
    .map((item) => {
      const status = STATUS_ORDER.includes(item.status) ? item.status : "none";
      const hasPoster = isSafeUrl(item.poster);
      const isLoadingPoster = !hasPoster && !attemptedPosterIds.has(item.id);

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
          <div class="card-footer">
            <button
              type="button"
              class="status-cycle-btn status-${status}"
              data-status-toggle="${escapeHtml(item.id)}"
              title="Нажми, чтобы сменить статус"
            >
              <span class="status-dot"></span>
              <span>${escapeHtml(getStatusLabel(activeTab, status))}</span>
            </button>
          </div>
        </div>
      </article>
      `;
    })
    .join("");

  // Защита от битых картинок: если внешняя ссылка не загрузилась, ставим иконку раздела
  itemsGrid.querySelectorAll(".poster-img").forEach((img) => {
    img.addEventListener("error", () => {
      const wrap = img.parentElement;
      if (wrap) {
        wrap.classList.remove("loading");
        wrap.innerHTML = `<span class="poster-fallback">${cfg.icon}</span>`;
      }
    });
  });

  // Автоматически подтягиваем постеры из сети для карточек, у которых их ещё нет
  hydrateMissingPosters(activeTab, filtered);
}

async function hydrateMissingPosters(category, items) {
  const missing = items.filter((item) => !isSafeUrl(item.poster) && !attemptedPosterIds.has(item.id));
  if (!missing.length) return;

  for (const item of missing) {
    attemptedPosterIds.add(item.id);
    const posterUrl = await findPosterOnline(category, item.title);

    if (posterUrl) {
      item.poster = posterUrl;
      saveCatalog(catalog);
    }

    // Аккуратно обновляем постер прямо в нужной карточке без перерисовки всей сетки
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

function renderDetailedStats() {
  const categoryKey = activeTab === "notes" ? "movies" : activeTab;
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
    count: list.filter((i) => (i.status || "none") === key).length,
  }));

  const sortedByRating = [...rated].sort((a, b) => b.rating - a.rating);
  const best = sortedByRating[0];
  const worst = sortedByRating[sortedByRating.length - 1];

  const genreCounts = {};
  list.forEach((m) => {
    if (m.genre) genreCounts[m.genre] = (genreCounts[m.genre] || 0) + 1;
  });
  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const statusColors = {
    none: "#94a3b8",
    plan: "#eab308",
    done: "#22c55e",
    dropped: "#ef4444",
  };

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
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%; background: ${statusColors[s.key]}"></div></div>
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
        <div class="extreme-card">
          <small>📉 Ниже всего</small>
          <strong>${escapeHtml(worst.title)} (${worst.rating}/10)</strong>
        </div>
      </div>
    `
        : ""
    }
  `;
}

function openModal(modalEl) {
  modalEl.classList.remove("hidden");
}

function closeModal(modalEl) {
  modalEl.classList.add("hidden");
}

function openItemModal(item = null) {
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
  inputAvatar.value = profile.avatar;
  inputName.value = profile.name;
  inputBio.value = profile.bio;
  openModal(profileModal);
}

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

// Фильтр по статусу
statusFilterBar.addEventListener("click", (e) => {
  const pill = e.target.closest("[data-status-filter]");
  if (!pill) return;
  activeStatusFilter = pill.dataset.statusFilter;
  renderStatusFilters();
  renderCatalog();
});

// События каталога
searchInput.addEventListener("input", renderCatalog);
genreFilter.addEventListener("change", renderCatalog);
sortSelect.addEventListener("change", renderCatalog);
addItemBtn.addEventListener("click", () => openItemModal());

// Клик по карточке ИЛИ по кнопке смены статуса в 1 клик
itemsGrid.addEventListener("click", (e) => {
  const statusBtn = e.target.closest("[data-status-toggle]");
  if (statusBtn) {
    e.stopPropagation();
    const id = statusBtn.dataset.statusToggle;
    const list = catalog[activeTab];
    const item = list.find((entry) => entry.id === id);
    if (!item) return;

    const next = getNextStatus(item.status || "none");
    item.status = next;
    saveCatalog(catalog);
    renderQuickStats();

    if (activeStatusFilter !== "all") {
      renderCatalog();
      return;
    }

    // Мгновенно меняем цвет, текст и даём лёгкий отклик без перерисовки постера
    statusBtn.className = `status-cycle-btn status-${next} pop`;
    statusBtn.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(getStatusLabel(activeTab, next))}</span>`;
    setTimeout(() => statusBtn.classList.remove("pop"), 220);
    return;
  }

  const card = e.target.closest(".media-card");
  if (!card) return;
  const found = (catalog[activeTab] || []).find((m) => m.id === card.dataset.id);
  if (found) openItemModal(found);
});

// Циклическая кнопка статуса внутри модалки
itemStatusBtn.addEventListener("click", () => {
  updateModalStatusUI(getNextStatus(modalCurrentStatus));
  itemStatusBtn.classList.add("pop");
  setTimeout(() => itemStatusBtn.classList.remove("pop"), 220);
});

// Ручной запуск поиска постера в модалке
findPosterBtn.addEventListener("click", async () => {
  const title = itemTitleInput.value.trim();
  if (!title) {
    itemTitleInput.focus();
    return;
  }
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
  const id = itemIdInput.value;
  const title = itemTitleInput.value.trim();
  let poster = itemPosterInput.value.trim();

  // Если ссылку не вставляли вручную, пробуем найти постер перед сохранением
  if (!poster && title) {
    poster = await findPosterOnline(activeTab, title);
  }

  const itemData = {
    id: id || `${activeTab[0]}_${Date.now()}`,
    title,
    year: Number(itemYearInput.value),
    genre: itemGenreInput.value.trim(),
    rating: Number(itemRatingInput.value),
    status: modalCurrentStatus,
    poster,
    review: itemReviewInput.value.trim(),
  };

  if (id) {
    catalog[activeTab] = catalog[activeTab].map((m) => (m.id === id ? itemData : m));
  } else {
    catalog[activeTab].unshift(itemData);
  }

  saveCatalog(catalog);
  renderActiveView();
  closeModal(itemModal);
});

deleteItemBtn.addEventListener("click", () => {
  const id = itemIdInput.value;
  if (!id) return;
  catalog[activeTab] = catalog[activeTab].filter((m) => m.id !== id);
  saveCatalog(catalog);
  renderActiveView();
  closeModal(itemModal);
});

// События заметок
notesSearchInput.addEventListener("input", renderNotes);
document.getElementById("addNoteBtn").addEventListener("click", () => openNoteModal());

notesGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".note-card");
  if (!card) return;
  const found = notes.find((n) => n.id === card.dataset.noteId);
  if (found) openNoteModal(found);
});

noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = noteIdInput.value;
  const nowStr = new Date().toLocaleDateString("ru-RU");
  const noteData = {
    id: id || `n_${Date.now()}`,
    title: noteTitleInput.value.trim(),
    tag: noteTagInput.value.trim(),
    content: noteContentInput.value.trim(),
    date: nowStr,
  };

  if (id) {
    notes = notes.map((n) => (n.id === id ? noteData : n));
  } else {
    notes.unshift(noteData);
  }

  saveNotes(notes);
  renderActiveView();
  closeModal(noteModal);
});

deleteNoteBtn.addEventListener("click", () => {
  const id = noteIdInput.value;
  if (!id) return;
  notes = notes.filter((n) => n.id !== id);
  saveNotes(notes);
  renderActiveView();
  closeModal(noteModal);
});

// События профиля
[avatarBtn, profileName, profileBio].forEach((el) =>
  el.addEventListener("click", openProfileModal)
);

document.getElementById("emojiPresets").addEventListener("click", (e) => {
  if (e.target.classList.contains("emoji-chip")) {
    inputAvatar.value = e.target.textContent;
  }
});

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  profile = {
    avatar: inputAvatar.value.trim() || "🎬",
    name: inputName.value.trim() || "XzashOfficial",
    bio: inputBio.value.trim(),
  };
  saveProfile(profile);
  renderProfile();
  closeModal(profileModal);
});

// Статистика и закрытие модалок
[document.getElementById("openStatsBtn"), document.getElementById("quickStatsMore")].forEach(
  (btn) =>
    btn.addEventListener("click", () => {
      renderDetailedStats();
      openModal(statsModal);
    })
);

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
    [itemModal, noteModal, profileModal, statsModal].forEach(closeModal);
  }
});

// Первый запуск
renderProfile();
renderActiveView();
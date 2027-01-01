// Life V2: Profile Top-4 Favorites Showcase

const MAX_SHOWCASE_FAVORITES = 4;

let viewedFavorites = [];
let showcaseLoadedForUserId = null;
let lastShowcaseSignature = "";

function isFavoriteInViewed(itemId) {
  return Boolean(itemId && viewedFavorites.some((f) => f.id === itemId));
}

// --- Dynamic UI Injection ---
function ensureShowcaseDOM() {
  const quickStats = document.getElementById("quickStatsBtn");
  if (quickStats && !document.getElementById("profileShowcase")) {
    const section = document.createElement("section");
    section.id = "profileShowcase";
    section.className = "profile-showcase hidden";
    section.setAttribute("aria-label", "Top 4 Favorites");
    quickStats.parentNode.insertBefore(section, quickStats);
  }

  // Pin toggle button inside Item View Modal
  const actionsLeft = document.querySelector("#itemViewModal .modal-actions-left");
  if (actionsLeft && !document.getElementById("viewItemPinBtn")) {
    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.id = "viewItemPinBtn";
    pinBtn.className = "btn-secondary hidden";
    pinBtn.textContent = "☆ Pin to Top 4";
    actionsLeft.prepend(pinBtn);
  }

  // Manage Top 4 picker modal
  if (!document.getElementById("showcasePickerModal")) {
    const modal = document.createElement("div");
    modal.id = "showcasePickerModal";
    modal.className = "modal-backdrop hidden";
    modal.innerHTML = `
      <div class="modal modal-wide">
        <div class="modal-header">
          <h2>⭐ Top 4 Favorites (<span id="showcasePickerCount">0</span>/4)</h2>
          <button type="button" class="modal-close" id="closeShowcasePickerBtn">✕</button>
        </div>
        <div class="modal-form">
          <input
            type="text"
            id="showcasePickerSearch"
            class="input full-width"
            placeholder="Search your movies, TV shows, games, books, or music..."
            autocomplete="off"
          />
          <div class="chat-attach-list showcase-picker-list" id="showcasePickerList"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
}

// --- Render Showcase Grid on Profile ---
function renderProfileShowcase() {
  const container = document.getElementById("profileShowcase");
  if (!container) return;

  if (!viewedProfile || activeView !== "profile") {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }

  const totalCatalogItems = getAllMediaItems(catalog).length;

  // Hide completely for guests if user has no pinned favorites
  if (!viewedFavorites.length && !isOwner) {
    container.classList.add("hidden");
    container.innerHTML = "";
    return;
  }

  // Compact prompt for owner when no favorites are pinned yet
  if (!viewedFavorites.length && isOwner) {
    if (!totalCatalogItems) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }
    container.classList.remove("hidden");
    container.innerHTML = `
      <div class="showcase-empty-bar">
        <div class="showcase-empty-text">
          <strong>⭐ Top 4 Favorites</strong>
          <span>Pin up to 4 all-time favorite titles to showcase your taste on your profile.</span>
        </div>
        <button type="button" class="btn-secondary btn-sm" id="openShowcasePickerBtn">+ Pick Top 4</button>
      </div>
    `;
    return;
  }

  const cardsHtml = viewedFavorites
    .map((item) => {
      const cfg = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.movies;
      const isMusic = item.category === "music";
      const hasPoster = isSafeUrl(item.poster);
      const hasPreview = isMusic && isSafeUrl(item.previewUrl);
      const isPlaying = hasPreview && isTrackCurrentlyPlaying(item.previewUrl);

      return `
        <article class="showcase-card" data-showcase-id="${escapeHtml(item.id)}" data-showcase-cat="${escapeHtml(item.category)}">
          <div class="showcase-poster">
            ${
              hasPoster
                ? `<img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
                : `<span class="poster-fallback">${cfg.icon}</span>`
            }
            <span class="showcase-cat-pill" title="${escapeHtml(cfg.name)}">${cfg.icon}</span>
            ${
              Number(item.rating) > 0
                ? `<span class="showcase-rating-pill ${getRatingClass(item.rating)}">${formatRating(item.rating)}</span>`
                : ""
            }
            ${
              hasPreview
                ? `<button
                    type="button"
                    class="cover-play-btn showcase-play-btn ${isPlaying ? "is-playing" : ""}"
                    data-showcase-preview="${escapeHtml(item.id)}"
                    data-preview-key="${escapeHtml(item.previewUrl)}"
                    aria-label="Play 30s preview"
                  >${isPlaying ? "⏸" : "▶"}</button>`
                : ""
            }
            ${
              isOwner
                ? `<button
                    type="button"
                    class="showcase-unpin-btn"
                    data-showcase-unpin="${escapeHtml(item.id)}"
                    title="Remove from Top 4"
                    aria-label="Remove from Top 4"
                  >✕</button>`
                : ""
            }
          </div>
          <div class="showcase-meta">
            <div class="showcase-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
            <div class="showcase-sub">${escapeHtml(item.artist || item.year || cfg.name)}</div>
          </div>
        </article>
      `;
    })
    .join("");

  const emptySlotsCount = isOwner
    ? Math.max(0, MAX_SHOWCASE_FAVORITES - viewedFavorites.length)
    : 0;

  const addSlotsHtml =
    emptySlotsCount > 0 && totalCatalogItems > viewedFavorites.length
      ? `<button type="button" class="showcase-add-slot" id="showcaseAddSlotBtn" title="Pin another favorite">
          <span class="showcase-add-plus">+</span>
          <span>Pin favorite</span>
        </button>`
      : "";

  container.classList.remove("hidden");
  container.innerHTML = `
    <div class="showcase-head">
      <span class="showcase-heading">⭐ Top 4 Favorites</span>
      ${
        isOwner
          ? `<button type="button" class="btn-link showcase-edit-link" id="openShowcasePickerBtn">Edit Top 4</button>`
          : ""
      }
    </div>
    <div class="showcase-grid">
      ${cardsHtml}
      ${addSlotsHtml}
    </div>
  `;

  container.querySelectorAll(".showcase-poster img").forEach((img) => {
    img.addEventListener("error", () => {
      const box = img.parentElement;
      if (box) {
        img.remove();
        const fallback = document.createElement("span");
        fallback.className = "poster-fallback";
        fallback.textContent = "⭐";
        box.prepend(fallback);
      }
    });
  });

  syncAudioButtonsUI();
}

async function loadViewedFavorites(force = false) {
  if (!viewedProfile?.id || activeView !== "profile") {
    viewedFavorites = [];
    showcaseLoadedForUserId = null;
    renderProfileShowcase();
    return;
  }

  const targetUserId = viewedProfile.id;
  if (!force && showcaseLoadedForUserId === targetUserId) {
    renderProfileShowcase();
    return;
  }

  try {
    const items = await dbGetUserFavorites(targetUserId);
    if (viewedProfile?.id !== targetUserId) return;
    viewedFavorites = items;
    showcaseLoadedForUserId = targetUserId;
    renderProfileShowcase();
    syncItemViewPinButton(activeViewItem);
  } catch (err) {
    console.error("Failed to load showcase favorites:", err);
  }
}

// --- Pin / Unpin Helper ---
async function toggleFavoriteItem(item, nextState) {
  if (!isOwner || !currentUser || !item?.id) return false;

  if (nextState && viewedFavorites.length >= MAX_SHOWCASE_FAVORITES) {
    showToast("Top 4 is full! Unpin one favorite first.", "info");
    return false;
  }

  try {
    const updated = await dbSetMediaFavorite(item.id, nextState);
    if (updated.isFavorite) {
      if (!viewedFavorites.some((f) => f.id === updated.id)) {
        viewedFavorites.push(updated);
      }
      showToast(`⭐ Pinned "${updated.title}" to Top 4`, "success");
    } else {
      viewedFavorites = viewedFavorites.filter((f) => f.id !== updated.id);
      showToast(`Removed "${updated.title}" from Top 4`, "info");
    }

    renderProfileShowcase();
    syncItemViewPinButton(activeViewItem);
    renderShowcasePickerList();
    return true;
  } catch (err) {
    const msg = String(err?.message || "");
    if (msg.toLowerCase().includes("up to 4")) {
      showToast("You can pin up to 4 favorites.", "info");
    } else {
      showToast(msg || "Could not update favorite.", "error");
    }
    return false;
  }
}

// --- Item View Modal Pin Button ---
function syncItemViewPinButton(item) {
  const btn = document.getElementById("viewItemPinBtn");
  if (!btn) return;

  if (!isOwner || !currentUser || !item?.id) {
    btn.classList.add("hidden");
    return;
  }

  const pinned = isFavoriteInViewed(item.id);
  btn.classList.remove("hidden");
  btn.className = pinned ? "btn-secondary is-pinned-btn" : "btn-secondary";
  btn.textContent = pinned ? "★ Pinned in Top 4" : "☆ Pin to Top 4";
  btn.disabled = false;
}

// --- Manage Top 4 Picker Modal ---
function renderShowcasePickerList() {
  const modal = document.getElementById("showcasePickerModal");
  const listEl = document.getElementById("showcasePickerList");
  const searchEl = document.getElementById("showcasePickerSearch");
  const countEl = document.getElementById("showcasePickerCount");
  if (!modal || modal.classList.contains("hidden") || !listEl || !searchEl) return;

  if (countEl) countEl.textContent = String(viewedFavorites.length);

  const query = searchEl.value.trim().toLowerCase();
  const all = [];
  Object.keys(CATEGORY_CONFIG).forEach((cat) => {
    (catalog?.[cat] || []).forEach((item) => {
      all.push({ category: cat, item });
    });
  });

  // Sort pinned first, then highest rated, then title
  all.sort((a, b) => {
    const pinA = isFavoriteInViewed(a.item.id) ? 1 : 0;
    const pinB = isFavoriteInViewed(b.item.id) ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;
    const rDiff = (Number(b.item.rating) || 0) - (Number(a.item.rating) || 0);
    if (rDiff !== 0) return rDiff;
    return a.item.title.localeCompare(b.item.title, "en");
  });

  const filtered = all.filter(({ item }) => {
    if (!query) return true;
    return (
      item.title.toLowerCase().includes(query) ||
      (item.artist || "").toLowerCase().includes(query) ||
      (item.genre || "").toLowerCase().includes(query)
    );
  });

  if (!filtered.length) {
    listEl.innerHTML = `<div class="list-empty-msg">No matching titles in your catalog.</div>`;
    return;
  }

  const isFull = viewedFavorites.length >= MAX_SHOWCASE_FAVORITES;

  listEl.innerHTML = filtered
    .slice(0, 60)
    .map(({ category, item }) => {
      const cfg = CATEGORY_CONFIG[category];
      const hasPoster = isSafeUrl(item.poster);
      const pinned = isFavoriteInViewed(item.id);
      return `
        <div class="showcase-picker-row ${pinned ? "is-pinned" : ""}">
          <div class="lookup-thumb ${category === "music" ? "is-square" : ""}">
            ${hasPoster ? `<img src="${escapeHtml(item.poster)}" alt="" loading="lazy" />` : `<span>${cfg.icon}</span>`}
          </div>
          <div class="lookup-meta">
            <div class="lookup-title">${escapeHtml(item.title)}</div>
            <div class="lookup-sub">${cfg.icon} ${escapeHtml([item.artist, item.year, item.rating > 0 ? `★ ${item.rating}/10` : ""].filter(Boolean).join(" · ") || cfg.name)}</div>
          </div>
          <button
            type="button"
            class="${pinned ? "btn-primary" : "btn-secondary"} btn-sm"
            data-picker-toggle-cat="${category}"
            data-picker-toggle-id="${escapeHtml(item.id)}"
            ${!pinned && isFull ? "disabled" : ""}
          >${pinned ? "★ Pinned" : "☆ Pin"}</button>
        </div>
      `;
    })
    .join("");
}

function openShowcasePickerModal() {
  if (!isOwner) return;
  const modal = document.getElementById("showcasePickerModal");
  const searchEl = document.getElementById("showcasePickerSearch");
  if (!modal || !searchEl) return;

  searchEl.value = "";
  openModal(modal);
  renderShowcasePickerList();
  setTimeout(() => searchEl.focus(), 50);
}

// --- Event Wiring & Lifecycle Hooks ---
(function initShowcaseModule() {
  ensureShowcaseDOM();

  const showcaseEl = document.getElementById("profileShowcase");
  const pinBtn = document.getElementById("viewItemPinBtn");
  const pickerModal = document.getElementById("showcasePickerModal");
  const closePickerBtn = document.getElementById("closeShowcasePickerBtn");
  const pickerSearch = document.getElementById("showcasePickerSearch");
  const pickerList = document.getElementById("showcasePickerList");

  showcaseEl?.addEventListener("click", async (e) => {
    if (e.target.id === "openShowcasePickerBtn" || e.target.closest("#showcaseAddSlotBtn")) {
      openShowcasePickerModal();
      return;
    }

    const playBtn = e.target.closest("[data-showcase-preview]");
    if (playBtn) {
      e.stopPropagation();
      const item = viewedFavorites.find((f) => f.id === playBtn.dataset.showcasePreview);
      if (item && isSafeUrl(item.previewUrl)) {
        togglePreviewAudio(item);
      }
      return;
    }

    const unpinBtn = e.target.closest("[data-showcase-unpin]");
    if (unpinBtn && isOwner) {
      e.stopPropagation();
      const item = viewedFavorites.find((f) => f.id === unpinBtn.dataset.showcaseUnpin);
      if (item) {
        unpinBtn.disabled = true;
        await toggleFavoriteItem(item, false);
      }
      return;
    }

    const card = e.target.closest(".showcase-card");
    if (!card) return;
    const cat = card.dataset.showcaseCat;
    const id = card.dataset.showcaseId;

    // Switch to the item's category tab so Edit / Save / Details stay 100% consistent
    if (cat && cat !== activeTab) {
      const tabBtn = document.querySelector(`.tab-btn[data-tab="${CSS.escape(cat)}"]`);
      tabBtn?.click();
    }
    const found =
      (catalog?.[cat] || []).find((m) => m.id === id) ||
      viewedFavorites.find((f) => f.id === id);
    if (found) openItemViewModal(found);
  });

  pinBtn?.addEventListener("click", async () => {
    if (!activeViewItem || !isOwner) return;
    const nextState = !isFavoriteInViewed(activeViewItem.id);
    pinBtn.disabled = true;
    await toggleFavoriteItem(activeViewItem, nextState);
    pinBtn.disabled = false;
  });

  closePickerBtn?.addEventListener("click", () => closeModal(pickerModal));
  pickerModal?.addEventListener("click", (e) => {
    if (e.target === pickerModal) closeModal(pickerModal);
  });
  pickerSearch?.addEventListener("input", renderShowcasePickerList);

  pickerList?.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-picker-toggle-id]");
    if (!btn) return;
    const cat = btn.dataset.pickerToggleCat;
    const id = btn.dataset.pickerToggleId;
    const item = (catalog?.[cat] || []).find((m) => m.id === id);
    if (!item) return;

    const nextState = !isFavoriteInViewed(id);
    btn.disabled = true;
    await toggleFavoriteItem(item, nextState);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pickerModal) {
      closeModal(pickerModal);
    }
  });

  // Hook into profile & catalog lifecycle without modifying app.js
  if (typeof renderProfile === "function") {
    const _origRenderProfile = renderProfile;
    renderProfile = function () {
      _origRenderProfile();
      loadViewedFavorites(true);
    };
  }

  if (typeof renderQuickStats === "function") {
    const _origRenderQuickStats = renderQuickStats;
    renderQuickStats = function () {
      _origRenderQuickStats();
      if (activeView !== "profile" || !viewedProfile?.id) return;
      const all = getAllMediaItems(catalog);
      const sig = `${viewedProfile.id}:${all.length}:${all.reduce((s, i) => s + (Number(i.rating) || 0), 0)}`;
      if (sig !== lastShowcaseSignature) {
        lastShowcaseSignature = sig;
        if (showcaseLoadedForUserId === viewedProfile.id) {
          // Keep pinned cards synced after edits or deletions
          loadViewedFavorites(true);
        }
      }
    };
  }

  if (typeof openItemViewModal === "function") {
    const _origOpenItemViewModal = openItemViewModal;
    openItemViewModal = function (item) {
      _origOpenItemViewModal(item);
      syncItemViewPinButton(item);
    };
  }

  if (activeView === "profile" && viewedProfile?.id) {
    loadViewedFavorites(true);
  }
})();
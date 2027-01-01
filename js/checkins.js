// Life V2: Daily Check-ins ("Vibe of the Day") & Server-Enforced Personal Streaks

const CHECKIN_MOODS = [
  "😌 Chill",
  "🎮 Gaming",
  "🍿 Watching",
  "🎧 Vibing",
  "📚 Reading",
  "🔥 Hyped",
  "☕ Cozy",
  "😴 Tired",
];

let selectedCheckinMood = "";
let pendingCheckinMedia = null;
let myPersonalStreak = null;
const userStreaksCache = new Map(); // userId -> { currentStreak, bestStreak, lastActiveDate }

// --- UTC Streak Calculation Helper ---
function computeEffectivePersonalStreak(info) {
  if (!info || !info.currentStreak || !info.lastActiveDate) {
    return { count: 0, best: info?.bestStreak || 0, state: "none" };
  }
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (info.lastActiveDate === today) {
    return { count: info.currentStreak, best: info.bestStreak || info.currentStreak, state: "done" };
  }
  if (info.lastActiveDate === yesterday) {
    return { count: info.currentStreak, best: info.bestStreak || info.currentStreak, state: "pending" };
  }
  return { count: 0, best: info.bestStreak || 0, state: "none" };
}

// --- Dynamic UI Injection (keeps index.html clean) ---
function ensureCheckinDOM() {
  if (document.getElementById("checkinCard")) return;

  const feedToolbar = document.querySelector("#feedView .feed-toolbar");
  if (feedToolbar) {
    const card = document.createElement("div");
    card.id = "checkinCard";
    card.className = "checkin-card hidden";
    card.innerHTML = `
      <div class="checkin-head">
        <div class="checkin-title-row">
          <span class="checkin-heading">✨ Daily Check-in</span>
          <span class="personal-streak-pill" id="myStreakBadge">🔥 Start streak</span>
        </div>
        <span class="checkin-counter" id="checkinCharCount">0 / 280</span>
      </div>

      <div class="checkin-moods" id="checkinMoods">
        ${CHECKIN_MOODS.map(
          (m) => `<button type="button" class="mood-chip" data-mood="${escapeHtml(m)}">${escapeHtml(m)}</button>`
        ).join("")}
      </div>

      <form class="checkin-form" id="checkinForm">
        <textarea
          id="checkinInput"
          class="input textarea checkin-textarea"
          rows="2"
          maxlength="280"
          placeholder="What's your vibe today? Finishing a show, grinding a game, or hooked on a track..."
        ></textarea>

        <div class="checkin-attached hidden" id="checkinAttachedPreview"></div>

        <div class="checkin-footer">
          <button type="button" class="btn-secondary btn-sm" id="checkinAttachBtn">
            📎 Attach title
          </button>
          <button type="submit" class="btn-primary btn-sm" id="checkinSubmitBtn">
            Post Check-in
          </button>
        </div>
      </form>
    `;
    feedToolbar.parentNode.insertBefore(card, feedToolbar);
  }

  // Dedicated catalog picker modal for Check-ins (independent from Chat)
  if (!document.getElementById("checkinAttachModal")) {
    const modal = document.createElement("div");
    modal.id = "checkinAttachModal";
    modal.className = "modal-backdrop hidden";
    modal.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>📎 Attach to Check-in</h2>
          <button type="button" class="modal-close" id="closeCheckinAttachBtn">✕</button>
        </div>
        <div class="modal-form">
          <input
            type="text"
            id="checkinAttachSearch"
            class="input full-width"
            placeholder="Search your movies, shows, games, books, or music..."
            autocomplete="off"
          />
          <div class="chat-attach-list" id="checkinAttachList"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  // Personal streak badge slot inside Profile handle row
  const handleRow = document.querySelector(".profile-handle-row");
  if (handleRow && !document.getElementById("profileStreakBadge")) {
    const pill = document.createElement("span");
    pill.id = "profileStreakBadge";
    pill.className = "personal-streak-pill hidden";
    handleRow.appendChild(pill);
  }
}

// --- Render My Check-in Card & Streak Status ---
function renderMyCheckinStreakBadge() {
  const badge = document.getElementById("myStreakBadge");
  if (!badge) return;

  const eff = computeEffectivePersonalStreak(myPersonalStreak);
  if (eff.state === "done") {
    badge.className = "personal-streak-pill is-done";
    badge.textContent = `🔥 ${eff.count}d streak · Active today`;
    badge.title = `Best streak: ${eff.best} day${eff.best === 1 ? "" : "s"}`;
  } else if (eff.state === "pending") {
    badge.className = "personal-streak-pill is-pending";
    badge.textContent = `🔥 ${eff.count}d streak · Post today!`;
    badge.title = `Make a check-in or log media today to extend your streak (Best: ${eff.best}d)`;
  } else {
    badge.className = "personal-streak-pill is-idle";
    badge.textContent = eff.best > 0 ? `🔥 Start streak (Best: ${eff.best}d)` : "🔥 Start your streak";
    badge.title = "Check in or log any media to start a daily streak";
  }
}

function renderCheckinAttachment() {
  const wrap = document.getElementById("checkinAttachedPreview");
  if (!wrap) return;

  if (!pendingCheckinMedia) {
    wrap.classList.add("hidden");
    wrap.innerHTML = "";
    return;
  }

  const cfg = CATEGORY_CONFIG[pendingCheckinMedia.category] || CATEGORY_CONFIG.movies;
  wrap.innerHTML = `
    <div class="chat-pending-chip">
      <span class="chat-pending-icon">${cfg.icon}</span>
      <div class="chat-pending-meta">
        <strong>${escapeHtml(pendingCheckinMedia.title)}</strong>
        <span>${escapeHtml([pendingCheckinMedia.artist, pendingCheckinMedia.subtitle].filter(Boolean).join(" · ") || cfg.name)}</span>
      </div>
      <button type="button" class="modal-close" id="clearCheckinAttachBtn" title="Remove attachment">✕</button>
    </div>
  `;
  wrap.classList.remove("hidden");
}

function syncCheckinComposerVisibility() {
  const card = document.getElementById("checkinCard");
  if (!card) return;
  const isSignedIn = Boolean(currentUser && currentUserProfile);
  card.classList.toggle("hidden", !isSignedIn);
  if (isSignedIn) {
    renderMyCheckinStreakBadge();
  }
}

async function refreshMyPersonalStreak() {
  if (!currentUser) {
    myPersonalStreak = null;
    syncCheckinComposerVisibility();
    return;
  }
  try {
    myPersonalStreak = await dbGetUserStreak(currentUser.id);
    if (myPersonalStreak) {
      userStreaksCache.set(currentUser.id, myPersonalStreak);
    }
  } catch {
    myPersonalStreak = null;
  }
  syncCheckinComposerVisibility();
}

// --- Enhance Feed Cards (Mood Pills, Check-in Styling, Delete Button & Author Streaks) ---
async function enhanceFeedWithCheckinsAndStreaks() {
  if (!feedList || typeof feedPosts === "undefined" || !feedPosts.length) return;

  // 1. Style check-in cards cleanly
  feedPosts.forEach((post) => {
    const card = feedList.querySelector(`.feed-card[data-post-id="${CSS.escape(post.id)}"]`);
    if (!card) return;

    if (post.kind === "checkin") {
      card.classList.add("is-checkin-card");

      // Show mood pill + delete button for own check-in
      if (!card.querySelector(".checkin-post-meta")) {
        const metaBar = document.createElement("div");
        metaBar.className = "checkin-post-meta";

        if (post.mood) {
          const moodPill = document.createElement("span");
          moodPill.className = "checkin-mood-pill";
          moodPill.textContent = post.mood;
          metaBar.appendChild(moodPill);
        }

        if (currentUser && currentUser.id === post.userId) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "checkin-del-btn";
          delBtn.dataset.deleteCheckin = post.id;
          delBtn.title = "Delete check-in";
          delBtn.textContent = "Delete";
          metaBar.appendChild(delBtn);
        }

        if (metaBar.childElementCount > 0) {
          const head = card.querySelector(".feed-card-head");
          head?.insertAdjacentElement("afterend", metaBar);
        }
      }

      // If check-in has BOTH note text and an attached media card, lift the note above the media card
      const mediaBox = card.querySelector(".feed-media-box");
      const innerBody = mediaBox?.querySelector(".feed-body-text");
      if (mediaBox && innerBody) {
        innerBody.classList.add("checkin-lifted-body");
        mediaBox.parentNode.insertBefore(innerBody, mediaBox);
      }
    }
  });

  // 2. Fetch and inject personal streak badges next to post authors
  const authorIds = [...new Set(feedPosts.map((p) => p.userId).filter(Boolean))];
  if (!authorIds.length) return;

  try {
    const streaksMap = await dbGetUserStreaksByIds(authorIds);
    streaksMap.forEach((val, key) => userStreaksCache.set(key, val));

    feedPosts.forEach((post) => {
      const eff = computeEffectivePersonalStreak(userStreaksCache.get(post.userId));
      if (eff.count <= 0) return;

      const card = feedList.querySelector(`.feed-card[data-post-id="${CSS.escape(post.id)}"]`);
      const authorLine = card?.querySelector(".feed-author-line");
      if (!authorLine || authorLine.querySelector(".author-streak-mini")) return;

      const badge = document.createElement("span");
      badge.className = `author-streak-mini ${eff.state === "pending" ? "is-pending" : ""}`;
      badge.textContent = `🔥 ${eff.count}`;
      badge.title = `${eff.count}-day streak (Best: ${eff.best}d)`;

      const nameEl = authorLine.querySelector(".feed-author-name");
      if (nameEl) nameEl.insertAdjacentElement("afterend", badge);
    });
  } catch {
    // Non-critical visual enhancement
  }
}

// --- Profile Header Personal Streak Badge ---
async function syncProfileStreakBadge() {
  const pill = document.getElementById("profileStreakBadge");
  if (!pill) return;

  if (!viewedProfile?.id) {
    pill.className = "personal-streak-pill hidden";
    return;
  }

  const targetId = viewedProfile.id;
  try {
    const info = await dbGetUserStreak(targetId);
    if (viewedProfile?.id !== targetId) return;
    if (info) userStreaksCache.set(targetId, info);

    const eff = computeEffectivePersonalStreak(info);
    if (eff.count > 0) {
      pill.className = `personal-streak-pill ${eff.state === "pending" ? "is-pending" : "is-done"}`;
      pill.textContent = `🔥 ${eff.count}d streak`;
      pill.title =
        eff.state === "done"
          ? `${eff.count}-day streak active today (Best: ${eff.best}d)`
          : `${eff.count}-day streak · Best: ${eff.best}d`;
    } else if (eff.best > 0) {
      pill.className = "personal-streak-pill is-idle";
      pill.textContent = `🔥 Best ${eff.best}d`;
      pill.title = `Best daily streak: ${eff.best} days`;
    } else {
      pill.className = "personal-streak-pill hidden";
    }
  } catch {
    pill.className = "personal-streak-pill hidden";
  }
}

// --- Check-in Attach Catalog Picker ---
function renderCheckinAttachList() {
  const listEl = document.getElementById("checkinAttachList");
  const searchEl = document.getElementById("checkinAttachSearch");
  if (!listEl || !searchEl) return;

  const query = searchEl.value.trim().toLowerCase();
  const all = [];
  Object.keys(CATEGORY_CONFIG).forEach((cat) => {
    (myCatalog?.[cat] || []).forEach((item) => {
      all.push({ category: cat, item });
    });
  });

  const filtered = all
    .filter(({ item }) => {
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        (item.artist || "").toLowerCase().includes(query) ||
        (item.genre || "").toLowerCase().includes(query)
      );
    })
    .slice(0, 40);

  if (!filtered.length) {
    listEl.innerHTML = `<div class="list-empty-msg">No titles found in your catalog yet.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map(({ category, item }) => {
      const cfg = CATEGORY_CONFIG[category];
      const hasPoster = isSafeUrl(item.poster);
      return `
        <button type="button" class="lookup-item" data-checkin-pick-cat="${category}" data-checkin-pick-id="${escapeHtml(item.id)}">
          <div class="lookup-thumb ${category === "music" ? "is-square" : ""}">
            ${hasPoster ? `<img src="${escapeHtml(item.poster)}" alt="" loading="lazy" />` : `<span>${cfg.icon}</span>`}
          </div>
          <div class="lookup-meta">
            <div class="lookup-title">${escapeHtml(item.title)}</div>
            <div class="lookup-sub">${cfg.icon} ${escapeHtml([item.artist, item.year, item.rating > 0 ? `★ ${item.rating}/10` : ""].filter(Boolean).join(" · ") || cfg.name)}</div>
          </div>
        </button>
      `;
    })
    .join("");
}

async function openCheckinAttachModal() {
  if (!currentUser) return;
  const modal = document.getElementById("checkinAttachModal");
  const searchEl = document.getElementById("checkinAttachSearch");
  const listEl = document.getElementById("checkinAttachList");
  if (!modal || !searchEl || !listEl) return;

  searchEl.value = "";
  listEl.innerHTML = `<div class="list-empty-msg">Loading your catalog...</div>`;
  openModal(modal);
  await ensureMyCatalogLoaded();
  renderCheckinAttachList();
  setTimeout(() => searchEl.focus(), 50);
}

// --- Event Wiring & Non-Invasive Hooks ---
(function initCheckinsModule() {
  ensureCheckinDOM();

  const moodsEl = document.getElementById("checkinMoods");
  const formEl = document.getElementById("checkinForm");
  const inputEl = document.getElementById("checkinInput");
  const charCountEl = document.getElementById("checkinCharCount");
  const attachBtn = document.getElementById("checkinAttachBtn");
  const attachedPreview = document.getElementById("checkinAttachedPreview");
  const submitBtn = document.getElementById("checkinSubmitBtn");

  const attachModal = document.getElementById("checkinAttachModal");
  const closeAttachBtn = document.getElementById("closeCheckinAttachBtn");
  const attachSearch = document.getElementById("checkinAttachSearch");
  const attachList = document.getElementById("checkinAttachList");

  moodsEl?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mood]");
    if (!btn) return;
    const picked = btn.dataset.mood;
    selectedCheckinMood = selectedCheckinMood === picked ? "" : picked;
    moodsEl.querySelectorAll("[data-mood]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.mood === selectedCheckinMood);
    });
  });

  inputEl?.addEventListener("input", () => {
    if (charCountEl) charCountEl.textContent = `${inputEl.value.length} / 280`;
  });

  attachBtn?.addEventListener("click", openCheckinAttachModal);

  attachedPreview?.addEventListener("click", (e) => {
    if (e.target.id === "clearCheckinAttachBtn") {
      pendingCheckinMedia = null;
      renderCheckinAttachment();
    }
  });

  closeAttachBtn?.addEventListener("click", () => closeModal(attachModal));
  attachModal?.addEventListener("click", (e) => {
    if (e.target === attachModal) closeModal(attachModal);
  });
  attachSearch?.addEventListener("input", renderCheckinAttachList);

  attachList?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-checkin-pick-id]");
    if (!btn) return;
    const cat = btn.dataset.checkinPickCat;
    const id = btn.dataset.checkinPickId;
    const item = (myCatalog?.[cat] || []).find((x) => x.id === id);
    if (!item) return;

    pendingCheckinMedia = buildMediaSnapshot(cat, item);
    renderCheckinAttachment();
    closeModal(attachModal);
    inputEl?.focus();
  });

  formEl?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentUser || !currentUserProfile) {
      openAuthModal("login");
      return;
    }

    const body = inputEl.value.trim();
    if (!body && !selectedCheckinMood && !pendingCheckinMedia) {
      showToast("Pick a mood, write a note, or attach a title.", "info");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Posting...";

    const prevEff = computeEffectivePersonalStreak(myPersonalStreak);

    try {
      await dbCreateCheckin(currentUser.id, {
        mood: selectedCheckinMood,
        body,
        media: pendingCheckinMedia,
      });

      inputEl.value = "";
      if (charCountEl) charCountEl.textContent = "0 / 280";
      selectedCheckinMood = "";
      pendingCheckinMedia = null;
      moodsEl?.querySelectorAll("[data-mood]").forEach((b) => b.classList.remove("is-active"));
      renderCheckinAttachment();

      await refreshMyPersonalStreak();
      const nextEff = computeEffectivePersonalStreak(myPersonalStreak);

      if (prevEff.state !== "done" && nextEff.count > 0) {
        showToast(`🔥 Streak active: ${nextEff.count} day${nextEff.count === 1 ? "" : "s"}!`, "success");
      } else {
        showToast("Check-in posted!", "success");
      }

      if (typeof loadFeedView === "function") {
        await loadFeedView(false);
      }
    } catch (err) {
      showToast(err?.message || "Failed to post check-in.", "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Post Check-in";
    }
  });

  // Delete own check-in from Feed
  feedList?.addEventListener("click", async (e) => {
    const delBtn = e.target.closest("[data-delete-checkin]");
    if (!delBtn) return;
    const postId = delBtn.dataset.deleteCheckin;
    if (!confirm("Delete this check-in?")) return;

    delBtn.disabled = true;
    try {
      await dbDeleteFeedPost(postId);
      if (typeof feedPosts !== "undefined") {
        feedPosts = feedPosts.filter((p) => p.id !== postId);
        renderFeedList();
      }
      showToast("Check-in deleted.", "info");
    } catch {
      delBtn.disabled = false;
      showToast("Could not delete check-in.", "error");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && attachModal) {
      closeModal(attachModal);
    }
  });

  // Hook into existing lifecycle functions cleanly
  if (typeof renderFeedList === "function") {
    const _origRenderFeedList = renderFeedList;
    renderFeedList = function () {
      _origRenderFeedList();
      enhanceFeedWithCheckinsAndStreaks();
    };
  }

  if (typeof syncFeedAuthUI === "function") {
    const _origSyncFeedAuthUI = syncFeedAuthUI;
    syncFeedAuthUI = function () {
      _origSyncFeedAuthUI();
      syncCheckinComposerVisibility();
    };
  }

  if (typeof renderProfile === "function") {
    const _origRenderProfile = renderProfile;
    renderProfile = function () {
      _origRenderProfile();
      syncProfileStreakBadge();
    };
  }

  if (typeof navigateTo === "function") {
    const _origNavigateTo = navigateTo;
    navigateTo = async function (view, opts) {
      const res = await _origNavigateTo(view, opts);
      if (view === "feed" && currentUser) {
        refreshMyPersonalStreak();
      }
      return res;
    };
  }

  sb.auth.onAuthStateChange((_event, session) => {
    if (session?.user?.id) {
      setTimeout(refreshMyPersonalStreak, 150);
    } else {
      myPersonalStreak = null;
      syncCheckinComposerVisibility();
    }
  });

  if (currentUser?.id) {
    refreshMyPersonalStreak();
  } else {
    syncCheckinComposerVisibility();
  }
  if (viewedProfile?.id) {
    syncProfileStreakBadge();
  }
  enhanceFeedWithCheckinsAndStreaks();
})();
// Life V2: Feed screen, Live Friends strip, Reactions, Comments, and Explore screen

const FEED_PAGE_SIZE = 15;
const FEED_REACTION_EMOJIS = ["❤️", "🔥", "💀"];

let feedMode = "all"; // "all" | "following"
let feedPosts = [];
let feedCursor = null;
let feedHasMore = false;
let feedLoading = false;
let liveEntries = [];
let activeLiveUserId = null;

let exploreTab = "all"; // "all" | "friends" | "following"
let exploreSearchTimer = null;

// Feed DOM
const liveFriendsStrip = document.getElementById("liveFriendsStrip");
const liveFriendDetail = document.getElementById("liveFriendDetail");
const feedTabs = document.getElementById("feedTabs");
const feedFollowingTab = document.getElementById("feedFollowingTab");
const feedQuickAddBtn = document.getElementById("feedQuickAddBtn");
const feedGuestBanner = document.getElementById("feedGuestBanner");
const feedList = document.getElementById("feedList");
const feedEmptyState = document.getElementById("feedEmptyState");
const feedEmptyTitle = document.getElementById("feedEmptyTitle");
const feedEmptyText = document.getElementById("feedEmptyText");
const feedLoadMoreWrap = document.getElementById("feedLoadMoreWrap");
const feedLoadMoreBtn = document.getElementById("feedLoadMoreBtn");

// Explore DOM
const exploreTabs = document.getElementById("exploreTabs");
const exploreFriendsTab = document.getElementById("exploreFriendsTab");
const exploreFollowingTab = document.getElementById("exploreFollowingTab");
const exploreSearchInput = document.getElementById("exploreSearchInput");
const exploreList = document.getElementById("exploreList");

function syncFeedAuthUI() {
  const isSignedIn = Boolean(currentUser && currentUserProfile);
  feedFollowingTab.classList.toggle("hidden", !isSignedIn);
  feedQuickAddBtn.classList.toggle("hidden", !isSignedIn);
  feedGuestBanner.classList.toggle("hidden", isSignedIn);

  exploreFriendsTab.classList.toggle("hidden", !isSignedIn);
  exploreFollowingTab.classList.toggle("hidden", !isSignedIn);

  if (!isSignedIn && feedMode === "following") {
    feedMode = "all";
  }
  if (!isSignedIn && exploreTab !== "all") {
    exploreTab = "all";
  }

  feedTabs.querySelectorAll("[data-feed-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.feedMode === feedMode);
  });
  exploreTabs.querySelectorAll("[data-explore-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.exploreTab === exploreTab);
  });
}

// --- Live Now Strip (Discord / Lanyard) ---
async function loadLiveFriendsStrip() {
  try {
    let candidateProfiles = [];
    if (currentUser && myFollowingSet.size > 0) {
      const ids = [...myFollowingSet, currentUser.id];
      candidateProfiles = await dbGetProfilesByIds(ids);
    } else {
      candidateProfiles = await dbSearchProfiles("", 30);
    }

    const withDiscord = candidateProfiles.filter((p) => p.discordId);
    if (!withDiscord.length) {
      liveEntries = [];
      renderLiveFriendsStrip();
      return;
    }

    const resolved = await Promise.all(
      withDiscord.map(async (profile) => {
        const presence = await fetchLanyardPresenceCached(profile.discordId);
        if (!presence || !presence.discord_status || presence.discord_status === "offline") {
          return null;
        }
        const spotify = presence.listening_to_spotify ? presence.spotify : null;
        const activity = getRelevantDiscordActivities(presence)[0] || null;
        const priority = spotify || activity ? 2 : 1;
        return { profile, presence, spotify, activity, priority };
      })
    );

    liveEntries = resolved
      .filter(Boolean)
      .sort((a, b) => b.priority - a.priority);

    if (activeLiveUserId && !liveEntries.some((e) => e.profile.id === activeLiveUserId)) {
      activeLiveUserId = null;
    }

    renderLiveFriendsStrip();
  } catch {
    liveEntries = [];
    renderLiveFriendsStrip();
  }
}

function renderLiveFriendsStrip() {
  if (!liveEntries.length) {
    liveFriendsStrip.classList.add("hidden");
    liveFriendDetail.classList.add("hidden");
    liveFriendDetail.innerHTML = "";
    return;
  }

  liveFriendsStrip.classList.remove("hidden");
  liveFriendsStrip.innerHTML = `
    <div class="live-strip-header">
      <span class="live-strip-title"><span class="live-pulse-dot"></span> Live Now</span>
      <span class="live-strip-count">${liveEntries.length} online</span>
    </div>
    <div class="live-strip-scroll">
      ${liveEntries
        .map((entry) => {
          const { profile, presence, spotify, activity } = entry;
          const status = presence.discord_status || "online";
          const isSelected = activeLiveUserId === profile.id;
          let badgeIcon = "";
          let subText = DISCORD_STATUS_LABELS[status] || "Online";

          if (activity) {
            const kind = getActivityKindMeta(activity);
            badgeIcon = kind.icon;
            subText = activity.name;
          } else if (spotify?.song) {
            badgeIcon = "🎵";
            subText = spotify.song;
          }

          return `
            <button
              type="button"
              class="live-bubble ${isSelected ? "is-selected" : ""}"
              data-live-user="${escapeHtml(profile.id)}"
              title="${escapeHtml(`${profile.name}: ${subText}`)}"
            >
              <div class="live-bubble-ring" style="--user-accent: ${escapeHtml(profile.accentColor || DEFAULT_ACCENT_COLOR)}">
                <div class="live-bubble-avatar">${renderAvatarHtml(profile)}</div>
                <span class="presence-dot presence-${status}"></span>
                ${badgeIcon ? `<span class="live-bubble-kind">${badgeIcon}</span>` : ""}
              </div>
              <span class="live-bubble-name">${escapeHtml(profile.name)}</span>
              <span class="live-bubble-sub">${escapeHtml(subText)}</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;

  renderSelectedLiveDetail();
}

function renderSelectedLiveDetail() {
  const entry = liveEntries.find((e) => e.profile.id === activeLiveUserId);
  if (!entry) {
    liveFriendDetail.classList.add("hidden");
    liveFriendDetail.innerHTML = "";
    return;
  }

  const { profile, presence, spotify, activity } = entry;
  const status = presence.discord_status || "online";
  const parts = [];

  if (spotify?.song) {
    const artistLabel = formatSpotifyArtist(spotify.artist);
    parts.push(`
      <div class="live-detail-item is-spotify">
        <div class="activity-art">
          ${isSafeUrl(spotify.album_art_url) ? `<img src="${escapeHtml(spotify.album_art_url)}" alt="" />` : "<span>🎵</span>"}
        </div>
        <div class="activity-info">
          <div class="activity-kind"><span class="live-pulse-dot"></span> Listening to Spotify</div>
          <div class="activity-title">${escapeHtml(spotify.song)}</div>
          <div class="activity-sub">${escapeHtml(artistLabel)}</div>
        </div>
        <button type="button" class="activity-btn" data-live-preview="${escapeHtml(profile.id)}">▶ Preview</button>
      </div>
    `);
  }

  if (activity) {
    const kind = getActivityKindMeta(activity);
    const imgUrl = resolveDiscordActivityImage(activity);
    parts.push(`
      <div class="live-detail-item">
        <div class="activity-art">
          ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="" />` : `<span>${kind.icon}</span>`}
        </div>
        <div class="activity-info">
          <div class="activity-kind"><span class="live-pulse-dot"></span> ${kind.icon} ${escapeHtml(kind.verb)}</div>
          <div class="activity-title">${escapeHtml(activity.name)}</div>
          ${activity.details ? `<div class="activity-sub">${escapeHtml(activity.details)}</div>` : ""}
        </div>
      </div>
    `);
  }

  if (!parts.length) {
    parts.push(`<div class="live-detail-empty">Currently ${escapeHtml(DISCORD_STATUS_LABELS[status] || "Online")} on Discord</div>`);
  }

  liveFriendDetail.innerHTML = `
    <div class="live-detail-card">
      <div class="live-detail-head">
        <button type="button" class="feed-author-link" data-visit-username="${escapeHtml(profile.username)}">
          <strong>${escapeHtml(profile.name)}</strong>
          <span>@${escapeHtml(profile.username)}</span>
        </button>
        <div class="live-detail-head-actions">
          <button type="button" class="btn-secondary btn-sm" data-visit-username="${escapeHtml(profile.username)}">View Profile →</button>
          <button type="button" class="modal-close" id="closeLiveDetailBtn" aria-label="Close">✕</button>
        </div>
      </div>
      <div class="live-detail-items">${parts.join("")}</div>
    </div>
  `;
  liveFriendDetail.classList.remove("hidden");
}

// --- Feed Rendering ---
function getFeedActionLabel(post) {
  const cfg = CATEGORY_CONFIG[post.category];
  if (post.kind === "checkin") return "checked in";
  if (post.kind === "media_rated" && post.rating > 0) {
    return `rated a ${cfg ? cfg.name.toLowerCase().replace(/s$/, "") : "title"}`;
  }
  if (post.kind === "media_status" && cfg) {
    return `marked as ${getStatusLabel(post.category, post.status)}`;
  }
  return cfg ? `added to ${cfg.name}` : "shared an update";
}

function renderPostReactionsHtml(post) {
  return FEED_REACTION_EMOJIS.map((emoji) => {
    const matching = (post.reactions || []).filter((r) => r.emoji === emoji);
    const mine = Boolean(currentUser && matching.some((r) => r.userId === currentUser.id));
    return `
      <button
        type="button"
        class="reaction-btn ${mine ? "is-active" : ""}"
        data-react-post="${escapeHtml(post.id)}"
        data-react-emoji="${emoji}"
      >
        <span>${emoji}</span>
        ${matching.length ? `<span class="reaction-count">${matching.length}</span>` : ""}
      </button>
    `;
  }).join("");
}

function renderPostCommentsHtml(post) {
  const comments = post.comments || [];
  const itemsHtml = comments
    .map((c) => {
      const authorName = c.author?.name || "User";
      const authorHandle = c.author?.username || "";
      const canDelete = Boolean(
        currentUser && (currentUser.id === c.userId || currentUser.id === post.userId)
      );
      return `
        <div class="comment-row" data-comment-id="${escapeHtml(c.id)}">
          <button
            type="button"
            class="comment-avatar"
            data-visit-username="${escapeHtml(authorHandle)}"
            style="--user-accent: ${escapeHtml(c.author?.accentColor || DEFAULT_ACCENT_COLOR)}"
          >${renderAvatarHtml(c.author)}</button>
          <div class="comment-bubble">
            <div class="comment-meta">
              <button type="button" class="comment-author" data-visit-username="${escapeHtml(authorHandle)}">
                ${escapeHtml(authorName)}
              </button>
              <span class="comment-time">${escapeHtml(formatRelativeTime(c.createdAt))}</span>
              ${
                canDelete
                  ? `<button type="button" class="comment-del-btn" data-delete-comment="${escapeHtml(c.id)}" data-post-id="${escapeHtml(post.id)}" title="Delete comment">✕</button>`
                  : ""
              }
            </div>
            <div class="comment-body">${escapeHtml(c.body)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  const composerHtml = currentUser
    ? `
      <form class="comment-form" data-comment-form="${escapeHtml(post.id)}">
        <input
          type="text"
          class="input comment-input"
          maxlength="400"
          placeholder="Write a comment..."
          required
        />
        <button type="submit" class="btn-primary btn-sm">Send</button>
      </form>
    `
    : `<div class="comment-signin-hint">Sign in to join the conversation.</div>`;

  return `
    <div class="feed-comments-list">${itemsHtml || `<div class="comment-empty">No comments yet.</div>`}</div>
    ${composerHtml}
  `;
}

function renderFeedPostCard(post) {
  const author = post.author || { username: "user", name: "User", avatar: "🎬", accentColor: DEFAULT_ACCENT_COLOR };
  const cfg = CATEGORY_CONFIG[post.category] || null;
  const isMusic = post.category === "music";
  const hasPoster = isSafeUrl(post.poster);
  const hasPreview = isMusic && isSafeUrl(post.previewUrl);
  const isPlaying = hasPreview && isTrackCurrentlyPlaying(post.previewUrl);
  const isOwnPost = Boolean(currentUser && currentUser.id === post.userId);
  const alreadySaved =
    Boolean(currentUser && !isOwnPost && cfg) &&
    hasItemInMyCatalog(post.category, { title: post.title, artist: post.artist });

  const commentCount = (post.comments || []).length;
  const saveLabel = cfg ? `+ ${cfg.statuses.plan}` : "+ Save";

  return `
    <article class="feed-card" data-post-id="${escapeHtml(post.id)}" style="--post-accent: ${escapeHtml(author.accentColor || DEFAULT_ACCENT_COLOR)}">
      <div class="feed-card-head">
        <button type="button" class="feed-author" data-visit-username="${escapeHtml(author.username)}">
          <div class="feed-author-avatar">${renderAvatarHtml(author)}</div>
          <div class="feed-author-meta">
            <div class="feed-author-line">
              <strong class="feed-author-name">${escapeHtml(author.name)}</strong>
              <span class="feed-author-handle">@${escapeHtml(author.username)}</span>
              <span class="feed-action-verb">${escapeHtml(getFeedActionLabel(post))}</span>
            </div>
            <div class="feed-time">${escapeHtml(formatRelativeTime(post.createdAt))}</div>
          </div>
        </button>
        ${cfg ? `<span class="feed-cat-chip">${cfg.icon} ${escapeHtml(cfg.name)}</span>` : ""}
      </div>

      ${
        post.title
          ? `
        <div class="feed-media-box">
          <div class="feed-poster ${isMusic ? "is-square" : ""}">
            ${
              hasPoster
                ? `<img src="${escapeHtml(post.poster)}" alt="${escapeHtml(post.title)}" loading="lazy" />`
                : `<span class="poster-fallback">${cfg ? cfg.icon : "✨"}</span>`
            }
            ${
              hasPreview
                ? `<button
                    type="button"
                    class="cover-play-btn ${isPlaying ? "is-playing" : ""}"
                    data-feed-preview="${escapeHtml(post.id)}"
                    data-preview-key="${escapeHtml(post.previewUrl)}"
                    aria-label="Play 30s preview"
                  >${isPlaying ? "⏸" : "▶"}</button>`
                : ""
            }
          </div>
          <div class="feed-media-info">
            <div class="feed-media-top">
              <div>
                <h3 class="feed-media-title">${escapeHtml(post.title)}</h3>
                ${post.artist ? `<div class="card-artist">${escapeHtml(post.artist)}</div>` : ""}
                ${post.subtitle ? `<div class="card-meta">${escapeHtml(post.subtitle)}</div>` : ""}
              </div>
              ${
                post.rating > 0
                  ? `<span class="rating-badge ${getRatingClass(post.rating)}">${formatRating(post.rating)}/10</span>`
                  : ""
              }
            </div>
            <div class="feed-media-badges">
              ${
                cfg && post.status !== "none"
                  ? `<span class="status-badge status-${post.status}">
                      <span class="status-dot"></span>
                      <span>${escapeHtml(getStatusLabel(post.category, post.status))}</span>
                    </span>`
                  : ""
              }
            </div>
            ${post.body ? `<p class="feed-body-text">${escapeHtml(post.body)}</p>` : ""}
          </div>
        </div>
      `
          : post.body
          ? `<p class="feed-body-text standalone">${escapeHtml(post.body)}</p>`
          : ""
      }

      <div class="feed-card-footer">
        <div class="feed-reactions" data-reactions-wrap="${escapeHtml(post.id)}">
          ${renderPostReactionsHtml(post)}
        </div>

        <div class="feed-footer-actions">
          <button
            type="button"
            class="feed-action-btn"
            data-toggle-comments="${escapeHtml(post.id)}"
          >
            💬 <span>${commentCount}</span>
          </button>
          ${
            currentUser && !isOwnPost && cfg && post.title
              ? `<button
                  type="button"
                  class="feed-action-btn feed-save-btn ${alreadySaved ? "is-saved" : ""}"
                  data-save-post="${escapeHtml(post.id)}"
                  ${alreadySaved ? "disabled" : ""}
                >${alreadySaved ? "✓ Saved" : escapeHtml(saveLabel)}</button>`
              : ""
          }
        </div>
      </div>

      <div class="feed-comments-panel hidden" data-comments-panel="${escapeHtml(post.id)}">
        ${renderPostCommentsHtml(post)}
      </div>
    </article>
  `;
}

function renderFeedList() {
  if (!feedPosts.length) {
    feedList.innerHTML = "";
    feedLoadMoreWrap.classList.add("hidden");
    if (feedMode === "following") {
      feedEmptyTitle.textContent = "Your Following feed is quiet";
      feedEmptyText.textContent = "Follow friends in Explore or switch to Everyone to see community activity.";
    } else {
      feedEmptyTitle.textContent = "No activity yet";
      feedEmptyText.textContent = "Log a movie, game, book, or track to start the feed.";
    }
    feedEmptyState.classList.remove("hidden");
    return;
  }

  feedEmptyState.classList.add("hidden");
  feedList.innerHTML = feedPosts.map(renderFeedPostCard).join("");
  feedLoadMoreWrap.classList.toggle("hidden", !feedHasMore);

  feedList.querySelectorAll(".feed-poster img").forEach((img) => {
    img.addEventListener("error", () => {
      const box = img.parentElement;
      if (box) {
        img.remove();
        const fallback = document.createElement("span");
        fallback.className = "poster-fallback";
        fallback.textContent = "✨";
        box.prepend(fallback);
      }
    });
  });

  syncAudioButtonsUI();
}

async function loadFeedView(append = false) {
  if (feedLoading) return;
  feedLoading = true;
  syncFeedAuthUI();

  if (!append) {
    feedPosts = [];
    feedCursor = null;
    feedHasMore = false;
    feedEmptyState.classList.add("hidden");
    feedLoadMoreWrap.classList.add("hidden");
    feedList.innerHTML = `<div class="list-empty-msg">Loading feed...</div>`;
    loadLiveFriendsStrip();
  } else {
    feedLoadMoreBtn.disabled = true;
    feedLoadMoreBtn.textContent = "Loading...";
  }

  try {
    if (currentUser) {
      await ensureMyCatalogLoaded().catch(() => {});
    }

    const authorIds = currentUser ? [...myFollowingSet, currentUser.id] : [];
    const batch = await dbGetFeedPosts({
      mode: feedMode,
      authorIds,
      limit: FEED_PAGE_SIZE,
      before: append ? feedCursor : null,
    });

    if (append) {
      const existingIds = new Set(feedPosts.map((p) => p.id));
      batch.forEach((p) => {
        if (!existingIds.has(p.id)) feedPosts.push(p);
      });
    } else {
      feedPosts = batch;
    }

    feedHasMore = batch.length === FEED_PAGE_SIZE;
    feedCursor = feedPosts.length ? feedPosts[feedPosts.length - 1].createdAt : null;
    renderFeedList();
  } catch (err) {
    console.error(err);
    if (!append) {
      feedList.innerHTML = `<div class="list-empty-msg">Failed to load feed. Please refresh.</div>`;
    } else {
      showToast("Failed to load more posts.", "error");
    }
  } finally {
    feedLoading = false;
    feedLoadMoreBtn.disabled = false;
    feedLoadMoreBtn.textContent = "Load more";
  }
}

// --- Explore Screen ---
async function loadExploreView() {
  syncFeedAuthUI();
  exploreList.innerHTML = `<div class="list-empty-msg">Loading people...</div>`;
  const query = exploreSearchInput.value.trim().toLowerCase();

  try {
    let profiles = [];
    if (exploreTab === "friends" && currentUser) {
      const friendIds = [...myFollowingSet].filter((id) => myFollowerSet.has(id));
      profiles = await dbGetProfilesByIds(friendIds);
    } else if (exploreTab === "following" && currentUser) {
      profiles = await dbGetProfilesByIds([...myFollowingSet]);
    } else {
      profiles = await dbSearchProfiles(query, 50);
    }

    if (query && exploreTab !== "all") {
      profiles = profiles.filter(
        (p) =>
          p.username.toLowerCase().includes(query) ||
          (p.name || "").toLowerCase().includes(query)
      );
    }

    profiles.sort((a, b) => a.username.localeCompare(b.username));
    const emptyMsg =
      exploreTab === "friends"
        ? "No mutual friends yet. Follow someone who follows you back!"
        : exploreTab === "following"
        ? "You're not following anyone yet."
        : "No matching users found.";

    renderUserListInto(exploreList, profiles, emptyMsg);
  } catch {
    exploreList.innerHTML = `<div class="list-empty-msg">Failed to load users.</div>`;
  }
}

// --- Feed & Explore Event Listeners ---
feedTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-feed-mode]");
  if (!btn) return;
  const nextMode = btn.dataset.feedMode;
  if (nextMode === "following" && !currentUser) {
    openAuthModal("login");
    return;
  }
  if (nextMode === feedMode) return;
  feedMode = nextMode;
  loadFeedView(false);
});

feedLoadMoreBtn.addEventListener("click", () => loadFeedView(true));

feedQuickAddBtn.addEventListener("click", async () => {
  if (!currentUserProfile) {
    openAuthModal("login");
    return;
  }
  await openUserProfile(currentUserProfile.username);
  openItemModal();
});

feedGuestBanner.addEventListener("click", (e) => {
  if (e.target.id === "feedBannerRegisterBtn") openAuthModal("register");
  if (e.target.id === "feedBannerLoginBtn") openAuthModal("login");
});

liveFriendsStrip.addEventListener("click", (e) => {
  const bubble = e.target.closest("[data-live-user]");
  if (!bubble) return;
  const uid = bubble.dataset.liveUser;
  activeLiveUserId = activeLiveUserId === uid ? null : uid;
  renderLiveFriendsStrip();
});

liveFriendDetail.addEventListener("click", async (e) => {
  if (e.target.id === "closeLiveDetailBtn") {
    activeLiveUserId = null;
    renderLiveFriendsStrip();
    return;
  }

  const visitBtn = e.target.closest("[data-visit-username]");
  if (visitBtn) {
    openUserProfile(visitBtn.dataset.visitUsername);
    return;
  }

  const previewBtn = e.target.closest("[data-live-preview]");
  if (previewBtn) {
    const entry = liveEntries.find((x) => x.profile.id === previewBtn.dataset.livePreview);
    if (!entry?.spotify?.song) return;
    previewBtn.disabled = true;
    previewBtn.textContent = "⏳...";
    const match = await resolveSpotifyTrackOnline(entry.spotify);
    previewBtn.disabled = false;
    previewBtn.textContent = "▶ Preview";
    if (!match || !isSafeUrl(match.previewUrl)) {
      showToast("No 30s preview found for this track.", "info");
      return;
    }
    togglePreviewAudio({
      id: `live-strip-${entry.spotify.track_id || entry.spotify.song}`,
      title: entry.spotify.song,
      artist: formatSpotifyArtist(entry.spotify.artist),
      poster: entry.spotify.album_art_url || match.poster || "",
      previewUrl: match.previewUrl,
    });
  }
});

feedList.addEventListener("click", async (e) => {
  const visitBtn = e.target.closest("[data-visit-username]");
  if (visitBtn) {
    const username = visitBtn.dataset.visitUsername;
    if (username) openUserProfile(username);
    return;
  }

  const previewBtn = e.target.closest("[data-feed-preview]");
  if (previewBtn) {
    const post = feedPosts.find((p) => p.id === previewBtn.dataset.feedPreview);
    if (post && isSafeUrl(post.previewUrl)) {
      togglePreviewAudio({
        id: post.mediaItemId || post.id,
        title: post.title,
        artist: post.artist,
        poster: post.poster,
        previewUrl: post.previewUrl,
      });
    }
    return;
  }

  const reactBtn = e.target.closest("[data-react-post]");
  if (reactBtn) {
    if (!currentUser) {
      openAuthModal("login");
      return;
    }
    const postId = reactBtn.dataset.reactPost;
    const emoji = reactBtn.dataset.reactEmoji;
    const post = feedPosts.find((p) => p.id === postId);
    if (!post) return;

    const existingIdx = post.reactions.findIndex(
      (r) => r.userId === currentUser.id && r.emoji === emoji
    );
    const shouldAdd = existingIdx === -1;

    if (shouldAdd) {
      post.reactions.push({ userId: currentUser.id, emoji });
    } else {
      post.reactions.splice(existingIdx, 1);
    }

    const wrap = feedList.querySelector(`[data-reactions-wrap="${CSS.escape(postId)}"]`);
    if (wrap) wrap.innerHTML = renderPostReactionsHtml(post);

    try {
      await dbTogglePostReaction(postId, currentUser.id, emoji, shouldAdd);
    } catch {
      if (shouldAdd) {
        const idx = post.reactions.findIndex(
          (r) => r.userId === currentUser.id && r.emoji === emoji
        );
        if (idx !== -1) post.reactions.splice(idx, 1);
      } else {
        post.reactions.push({ userId: currentUser.id, emoji });
      }
      if (wrap) wrap.innerHTML = renderPostReactionsHtml(post);
      showToast("Failed to update reaction.", "error");
    }
    return;
  }

  const toggleCommentsBtn = e.target.closest("[data-toggle-comments]");
  if (toggleCommentsBtn) {
    const postId = toggleCommentsBtn.dataset.toggleComments;
    const panel = feedList.querySelector(`[data-comments-panel="${CSS.escape(postId)}"]`);
    if (panel) {
      const opened = !panel.classList.toggle("hidden");
      if (opened) {
        panel.querySelector(".comment-input")?.focus();
      }
    }
    return;
  }

  const delCommentBtn = e.target.closest("[data-delete-comment]");
  if (delCommentBtn) {
    const commentId = delCommentBtn.dataset.deleteComment;
    const postId = delCommentBtn.dataset.postId;
    const post = feedPosts.find((p) => p.id === postId);
    if (!post) return;

    delCommentBtn.disabled = true;
    try {
      await dbDeletePostComment(commentId);
      post.comments = post.comments.filter((c) => c.id !== commentId);
      const panel = feedList.querySelector(`[data-comments-panel="${CSS.escape(postId)}"]`);
      if (panel) panel.innerHTML = renderPostCommentsHtml(post);
      const countEl = feedList.querySelector(`[data-toggle-comments="${CSS.escape(postId)}"] span`);
      if (countEl) countEl.textContent = String(post.comments.length);
    } catch {
      delCommentBtn.disabled = false;
      showToast("Could not delete comment.", "error");
    }
    return;
  }

  const saveBtn = e.target.closest("[data-save-post]");
  if (saveBtn) {
    if (!currentUser) {
      openAuthModal("login");
      return;
    }
    const post = feedPosts.find((p) => p.id === saveBtn.dataset.savePost);
    if (!post || !CATEGORY_CONFIG[post.category]) return;

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    try {
      const mine = await ensureMyCatalogLoaded();
      if (hasItemInMyCatalog(post.category, { title: post.title, artist: post.artist })) {
        saveBtn.textContent = "✓ Saved";
        saveBtn.classList.add("is-saved");
        return;
      }

      const yearMatch = post.subtitle.match(/\b(18|19|20)\d{2}\b/);
      const genrePart = post.subtitle
        .split("·")
        .map((s) => s.trim())
        .filter((s) => s && !/^(18|19|20)\d{2}$/.test(s))
        .join(", ");

      const created = await dbCreateMediaItem(currentUser.id, post.category, {
        title: post.title,
        artist: post.artist || "",
        year: yearMatch ? Number(yearMatch[0]) : null,
        genre: genrePart,
        rating: 0,
        status: "plan",
        poster: post.poster || "",
        previewUrl: post.previewUrl || "",
        review: "",
      });

      if (mine && mine[post.category]) {
        mine[post.category].unshift(created);
      }
      saveBtn.textContent = "✓ Saved";
      saveBtn.classList.add("is-saved");
      showToast(`Added "${post.title}" to ${CATEGORY_CONFIG[post.category].statuses.plan}`, "success");
    } catch {
      saveBtn.disabled = false;
      saveBtn.textContent = `+ ${CATEGORY_CONFIG[post.category].statuses.plan}`;
      showToast("Failed to save item.", "error");
    }
  }
});

feedList.addEventListener("submit", async (e) => {
  const form = e.target.closest("[data-comment-form]");
  if (!form) return;
  e.preventDefault();
  if (!currentUser || !currentUserProfile) {
    openAuthModal("login");
    return;
  }

  const postId = form.dataset.commentForm;
  const input = form.querySelector(".comment-input");
  const submitBtn = form.querySelector('button[type="submit"]');
  const text = input.value.trim();
  if (!text) return;

  submitBtn.disabled = true;
  try {
    const created = await dbAddPostComment(postId, currentUser.id, text);
    const post = feedPosts.find((p) => p.id === postId);
    if (post) {
      post.comments.push({ ...created, author: currentUserProfile });
      const panel = feedList.querySelector(`[data-comments-panel="${CSS.escape(postId)}"]`);
      if (panel) panel.innerHTML = renderPostCommentsHtml(post);
      const countEl = feedList.querySelector(`[data-toggle-comments="${CSS.escape(postId)}"] span`);
      if (countEl) countEl.textContent = String(post.comments.length);
    }
  } catch (err) {
    showToast(err?.message || "Failed to post comment.", "error");
    submitBtn.disabled = false;
  }
});

exploreTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-explore-tab]");
  if (!btn) return;
  exploreTab = btn.dataset.exploreTab;
  loadExploreView();
});

exploreSearchInput.addEventListener("input", () => {
  clearTimeout(exploreSearchTimer);
  exploreSearchTimer = setTimeout(loadExploreView, 250);
});

exploreList.addEventListener("click", (e) => handleUserListClick(e, "explore"));
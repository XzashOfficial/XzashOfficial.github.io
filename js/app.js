let currentUser = null;
let currentUserProfile = null;
let viewedProfile = null;
let isOwner = false;

let catalog = createEmptyCatalog();
let myCatalog = null;
let failedPosters = loadFailedPosters();
let currentTheme = loadSavedTheme();

// Social graph state
let viewedFollowGraph = { followerIds: [], followingIds: [], friendIds: [] };
let myFollowingSet = new Set();
let myFollowerSet = new Set();

let activeView = "feed"; // "feed" | "explore" | "chats" | "profile"
let activeTab = "movies";
let activeStatusFilter = "all";
let statsViewMode = "current";
let authMode = "login";
let activeViewItem = null;
let connectionsTab = "friends";

// Avatar upload state (Supabase Storage)
let profileModalAvatarUrl = "";
let profileModalAvatarBlob = null;
let profileModalAvatarPreviewUrl = "";

const inFlightPosterIds = new Set();

// Live lookup & read-only media metadata draft for Add/Edit modal
let lookupDebounceTimer = null;
let lookupRequestSeq = 0;
let detailsRequestSeq = 0;
let lastLookupResults = [];
let modalDraft = createEmptyDraft();

// Global audio preview mini-player state
const previewAudio = new Audio();
previewAudio.preload = "none";
let currentVolume = loadSavedVolume();
let lastNonZeroVolume = currentVolume > 0 ? currentVolume : 0.7;
let playingTrack = null;

// Live Discord / Lanyard state
let lanyardWs = null;
let lanyardHeartbeatTimer = null;
let lanyardReconnectTimer = null;
let lanyardTickerTimer = null;
let lanyardSessionSeq = 0;
let viewedPresence = null;
const lanyardPresenceCache = new Map(); // discordId -> { data, ts }
const spotifyLookupCache = new Map(); // trackKey -> matched iTunes/Deezer track or null

function createEmptyDraft() {
  return {
    title: "",
    artist: "",
    album: "",
    year: "",
    genre: "",
    poster: "",
    previewUrl: "",
    description: "",
    extRating: "",
    extVotes: 0,
    extSource: "",
  };
}

// App Shell & Navigation elements
const brandHomeBtn = document.getElementById("brandHomeBtn");
const appNavTabs = document.getElementById("appNavTabs");
const feedView = document.getElementById("feedView");
const exploreView = document.getElementById("exploreView");
const chatsView = document.getElementById("chatsView");
const chatsExploreBtn = document.getElementById("chatsExploreBtn");
const openAuthBtn = document.getElementById("openAuthBtn");

// Unified Settings popover
const settingsWrap = document.getElementById("settingsWrap");
const openSettingsBtn = document.getElementById("openSettingsBtn");
const settingsPopover = document.getElementById("settingsPopover");
const colorSaveStatus = document.getElementById("colorSaveStatus");
const themeSegmented = document.getElementById("themeSegmented");
const settingsAppearanceSection = document.getElementById("settingsAppearanceSection");
const colorSwatches = document.getElementById("colorSwatches");
const customColorInput = document.getElementById("customColorInput");
const customColorHex = document.getElementById("customColorHex");
const resetColorBtn = document.getElementById("resetColorBtn");
const neonToggleCheckbox = document.getElementById("neonToggleCheckbox");
const shareProfileBtn = document.getElementById("shareProfileBtn");
const settingsEditProfileBtn = document.getElementById("settingsEditProfileBtn");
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

// Profile, presence & social elements
const avatarBtn = document.getElementById("avatarBtn");
const profilePresenceDot = document.getElementById("profilePresenceDot");
const profilePresenceLabel = document.getElementById("profilePresenceLabel");
const liveActivityBar = document.getElementById("liveActivityBar");
const profileName = document.getElementById("profileName");
const profileHandle = document.getElementById("profileHandle");
const profileBio = document.getElementById("profileBio");
const friendsCountBtn = document.getElementById("friendsCountBtn");
const friendsCountVal = document.getElementById("friendsCountVal");
const followersCountBtn = document.getElementById("followersCountBtn");
const followersCountVal = document.getElementById("followersCountVal");
const profileSocialActions = document.getElementById("profileSocialActions");
const followToggleBtn = document.getElementById("followToggleBtn");
const compareProfileBtn = document.getElementById("compareProfileBtn");

const quickStatsBtn = document.getElementById("quickStatsBtn");
const quickCount = document.getElementById("quickCount");
const quickCountLabel = document.getElementById("quickCountLabel");
const quickAvg = document.getElementById("quickAvg");
const quickAvgLabel = document.getElementById("quickAvgLabel");
const quickDone = document.getElementById("quickDone");
const quickDoneLabel = document.getElementById("quickDoneLabel");

// Catalog elements
const itemsGrid = document.getElementById("itemsGrid");
const emptyFilterState = document.getElementById("emptyFilterState");
const emptyFilterTitle = document.getElementById("emptyFilterTitle");
const emptyFilterText = document.getElementById("emptyFilterText");
const searchInput = document.getElementById("searchInput");
const statusSelectWrap = document.getElementById("statusSelectWrap");
const statusSelectTrigger = document.getElementById("statusSelectTrigger");
const statusSelectValue = document.getElementById("statusSelectValue");
const statusSelectMenu = document.getElementById("statusSelectMenu");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");
const addItemBtn = document.getElementById("addItemBtn");

// Floating mini-player elements
const miniPlayer = document.getElementById("miniPlayer");
const miniPlayerCover = document.getElementById("miniPlayerCover");
const miniPlayerTitle = document.getElementById("miniPlayerTitle");
const miniPlayerArtist = document.getElementById("miniPlayerArtist");
const miniPlayerToggleBtn = document.getElementById("miniPlayerToggleBtn");
const miniPlayerTrack = document.getElementById("miniPlayerTrack");
const miniPlayerFill = document.getElementById("miniPlayerFill");
const miniPlayerTime = document.getElementById("miniPlayerTime");
const miniPlayerMuteBtn = document.getElementById("miniPlayerMuteBtn");
const miniPlayerVolume = document.getElementById("miniPlayerVolume");
const miniPlayerCloseBtn = document.getElementById("miniPlayerCloseBtn");

// Connections modal
const connectionsModal = document.getElementById("connectionsModal");
const connectionsModalTitle = document.getElementById("connectionsModalTitle");
const connectionsTabs = document.getElementById("connectionsTabs");
const connFriendsTab = document.getElementById("connFriendsTab");
const connFollowersTab = document.getElementById("connFollowersTab");
const connFollowingTab = document.getElementById("connFollowingTab");
const connectionsList = document.getElementById("connectionsList");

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
const viewItemArtist = document.getElementById("viewItemArtist");
const viewItemMeta = document.getElementById("viewItemMeta");
const viewItemRating = document.getElementById("viewItemRating");
const viewItemExtRating = document.getElementById("viewItemExtRating");
const viewItemStatus = document.getElementById("viewItemStatus");
const viewItemPlayBtn = document.getElementById("viewItemPlayBtn");
const viewItemDescWrap = document.getElementById("viewItemDescWrap");
const viewItemDescription = document.getElementById("viewItemDescription");
const viewItemDescToggle = document.getElementById("viewItemDescToggle");
const viewItemReviewWrap = document.getElementById("viewItemReviewWrap");
const viewItemReview = document.getElementById("viewItemReview");
const viewItemStealBtn = document.getElementById("viewItemStealBtn");
const viewItemEditBtn = document.getElementById("viewItemEditBtn");

// Item edit modal & read-only info card
const itemModal = document.getElementById("itemModal");
const itemForm = document.getElementById("itemForm");
const itemModalTitle = document.getElementById("itemModalTitle");
const itemIdInput = document.getElementById("itemId");

const mediaLookupWrap = document.getElementById("mediaLookupWrap");
const mediaLookupInput = document.getElementById("mediaLookupInput");
const mediaLookupSpinner = document.getElementById("mediaLookupSpinner");
const mediaLookupResults = document.getElementById("mediaLookupResults");

const posterSlot = document.getElementById("posterSlot");
const posterSlotImg = document.getElementById("posterSlotImg");
const posterSlotFallback = document.getElementById("posterSlotFallback");
const modalEmptyHint = document.getElementById("modalEmptyHint");
const modalInfoContent = document.getElementById("modalInfoContent");
const modalItemTitle = document.getElementById("modalItemTitle");
const modalItemArtist = document.getElementById("modalItemArtist");
const modalItemMeta = document.getElementById("modalItemMeta");
const modalExtRatingPill = document.getElementById("modalExtRatingPill");
const modalPlayBtn = document.getElementById("modalPlayBtn");
const modalOverviewWrap = document.getElementById("modalOverviewWrap");
const modalOverviewText = document.getElementById("modalOverviewText");
const modalOverviewToggle = document.getElementById("modalOverviewToggle");

const itemStatusBtn = document.getElementById("itemStatusBtn");
const itemStatusText = document.getElementById("itemStatusText");
const itemRatingInput = document.getElementById("itemRating");
const ratingValueLabel = document.getElementById("ratingValueLabel");
const itemReviewInput = document.getElementById("itemReview");
const deleteItemBtn = document.getElementById("deleteItemBtn");
const saveItemBtn = document.getElementById("saveItemBtn");

let modalCurrentStatus = "none";

// Profile edit modal
const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const avatarUploadPreview = document.getElementById("avatarUploadPreview");
const uploadAvatarBtn = document.getElementById("uploadAvatarBtn");
const removeAvatarBtn = document.getElementById("removeAvatarBtn");
const avatarFileInput = document.getElementById("avatarFileInput");
const inputAvatar = document.getElementById("inputAvatar");
const inputName = document.getElementById("inputName");
const inputBio = document.getElementById("inputBio");
const inputDiscordId = document.getElementById("inputDiscordId");
const saveProfileBtn = document.getElementById("saveProfileBtn");
const exportDataBtn = document.getElementById("exportDataBtn");
const importDataBtn = document.getElementById("importDataBtn");
const importFileInput = document.getElementById("importFileInput");

// Stats modal
const statsModal = document.getElementById("statsModal");
const statsModalTitle = document.getElementById("statsModalTitle");
const statsTabs = document.getElementById("statsTabs");
const statsCurrentTabBtn = document.getElementById("statsCurrentTabBtn");
const statsCompareTabBtn = document.getElementById("statsCompareTabBtn");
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

function isSafeAvatarUrl(url) {
  return isSafeUrl(url);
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

function renderAvatarHtml(profile) {
  if (profile && isSafeAvatarUrl(profile.avatarUrl)) {
    return `<img class="avatar-img" src="${escapeHtml(profile.avatarUrl)}" alt="${escapeHtml(profile.name || profile.username || "Avatar")}" />`;
  }
  return escapeHtml(profile?.avatar || "🎬");
}

function formatVotes(votes) {
  const n = Number(votes) || 0;
  if (!n) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return String(n);
}

function formatAudioTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, "0");
  return `${m}:${rem}`;
}

function formatElapsedMs(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} elapsed`;
  }
  return `${m}:${String(s).padStart(2, "0")} elapsed`;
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

function formatItemMeta(item, includeAlbum = false) {
  const parts = [item.year || "", item.genre || ""];
  if (includeAlbum && item.album) parts.push(item.album);
  return parts.filter(Boolean).join(" · ");
}

function getMediaMatchKey(category, item) {
  const cleanTitle = String(item?.title || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (category === "music" && item?.artist) {
    const cleanArtist = String(item.artist)
      .split(";")[0]
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
    return `${category}::${cleanTitle}::${cleanArtist}`;
  }
  return `${category}::${cleanTitle}`;
}

function hasItemInMyCatalog(category, item) {
  if (!myCatalog || !myCatalog[category] || !item) return false;
  const targetKey = getMediaMatchKey(category, item);
  return myCatalog[category].some((entry) => getMediaMatchKey(category, entry) === targetKey);
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function resizeImageToAvatarBlob(file, size = 256) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;

        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        URL.revokeObjectURL(objectUrl);

        let blob = await canvasToBlob(canvas, "image/webp", 0.85);
        if (!blob || blob.type !== "image/webp") {
          blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
        }
        if (!blob) {
          reject(new Error("Could not encode avatar image."));
          return;
        }
        resolve(blob);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read this image file."));
    };
    img.src = objectUrl;
  });
}

// --- Discord / Lanyard Real-Time Presence & Activity ---
const DISCORD_STATUS_LABELS = {
  online: "Online",
  idle: "Idle",
  dnd: "Do Not Disturb",
  offline: "Offline",
};

function getActivityKindMeta(activity) {
  switch (activity?.type) {
    case 1:
      return { icon: "📡", verb: "Streaming" };
    case 2:
      return { icon: "🎧", verb: "Listening to" };
    case 3:
      return { icon: "🍿", verb: "Watching" };
    case 5:
      return { icon: "🏆", verb: "Competing in" };
    case 0:
    default:
      return { icon: "🎮", verb: "Playing" };
  }
}

function resolveDiscordActivityImage(activity) {
  const raw = activity?.assets?.large_image || activity?.assets?.small_image || "";
  if (!raw) return "";
  if (raw.startsWith("mp:external/")) {
    return `https://media.discordapp.net/${raw.slice(3)}`;
  }
  if (raw.startsWith("spotify:")) {
    return `https://i.scdn.co/image/${raw.slice(8)}`;
  }
  if (isSafeUrl(raw)) {
    return raw;
  }
  if (activity.application_id) {
    return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${raw}.png`;
  }
  return "";
}

function formatSpotifyArtist(rawArtist) {
  return String(rawArtist || "")
    .split(";")
    .map((a) => a.trim())
    .filter(Boolean)
    .join(", ");
}

async function resolveSpotifyTrackOnline(spotify) {
  if (!spotify?.song) return null;
  const primaryArtist = String(spotify.artist || "").split(";")[0].trim();
  const cacheKey = spotify.track_id || `${spotify.song}::${primaryArtist}`.toLowerCase();
  if (spotifyLookupCache.has(cacheKey)) {
    return spotifyLookupCache.get(cacheKey);
  }

  const query = `${spotify.song} ${primaryArtist}`.trim();
  const results = await searchMediaOnline("music", query);
  const songLower = spotify.song.toLowerCase();
  const artistLower = primaryArtist.toLowerCase();

  const best =
    results.find(
      (r) =>
        isSafeUrl(r.previewUrl) &&
        r.title.toLowerCase().includes(songLower) &&
        (!artistLower || (r.artist || "").toLowerCase().includes(artistLower))
    ) ||
    results.find((r) => isSafeUrl(r.previewUrl)) ||
    results[0] ||
    null;

  spotifyLookupCache.set(cacheKey, best);
  return best;
}

function getRelevantDiscordActivities(presence) {
  if (!presence || !Array.isArray(presence.activities)) return [];
  return presence.activities.filter(
    (act) => act && act.type !== 4 && act.id !== "spotify:1" && act.name !== "Spotify"
  );
}

function updateLiveActivityTimers() {
  if (!viewedPresence || liveActivityBar.classList.contains("hidden")) return;
  const now = Date.now();

  liveActivityBar.querySelectorAll("[data-timer-start]").forEach((el) => {
    const start = Number(el.dataset.timerStart) || 0;
    const end = Number(el.dataset.timerEnd) || 0;
    const fillEl = el.querySelector(".activity-progress-fill");
    const timeEl = el.querySelector(".activity-time");

    if (start && end && end > start) {
      const total = end - start;
      const elapsed = Math.max(0, Math.min(total, now - start));
      const pct = Math.min(100, (elapsed / total) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (timeEl) {
        timeEl.textContent = `${formatAudioTime(elapsed / 1000)} / ${formatAudioTime(total / 1000)}`;
      }
    } else if (start && timeEl) {
      timeEl.textContent = formatElapsedMs(now - start);
    }
  });
}

function renderViewedPresence() {
  clearInterval(lanyardTickerTimer);
  lanyardTickerTimer = null;

  if (!viewedProfile?.discordId || !viewedPresence || activeView !== "profile") {
    profilePresenceDot.classList.add("hidden");
    profilePresenceLabel.classList.add("hidden");
    liveActivityBar.classList.add("hidden");
    liveActivityBar.innerHTML = "";
    return;
  }

  const status = ["online", "idle", "dnd", "offline"].includes(viewedPresence.discord_status)
    ? viewedPresence.discord_status
    : "offline";
  const statusText = DISCORD_STATUS_LABELS[status];

  profilePresenceDot.className = `presence-dot presence-${status}`;
  profilePresenceDot.title = `Discord: ${statusText}`;
  profilePresenceLabel.className = `presence-label presence-${status}`;
  profilePresenceLabel.textContent = statusText;

  const cards = [];
  const spotify = viewedPresence.listening_to_spotify ? viewedPresence.spotify : null;

  if (spotify && spotify.song) {
    const artistLabel = formatSpotifyArtist(spotify.artist);
    const spotifyUrl = spotify.track_id
      ? `https://open.spotify.com/track/${encodeURIComponent(spotify.track_id)}`
      : "";
    const start = spotify.timestamps?.start || 0;
    const end = spotify.timestamps?.end || 0;
    const alreadyAdded =
      Boolean(currentUser) &&
      hasItemInMyCatalog("music", { title: spotify.song, artist: artistLabel });

    cards.push(`
      <div class="activity-card is-spotify" data-spotify-track="${escapeHtml(spotify.track_id || "")}">
        <div class="activity-top-row">
          <span class="activity-kind">
            <span class="live-pulse-dot"></span>
            Listening to Spotify
          </span>
          ${
            spotifyUrl
              ? `<a class="activity-open-link" href="${spotifyUrl}" target="_blank" rel="noopener noreferrer">Open Spotify ↗</a>`
              : ""
          }
        </div>
        <div class="activity-main">
          <div class="activity-art">
            ${
              isSafeUrl(spotify.album_art_url)
                ? `<img src="${escapeHtml(spotify.album_art_url)}" alt="${escapeHtml(spotify.song)}" />`
                : `<span>🎵</span>`
            }
          </div>
          <div class="activity-info">
            <div class="activity-title" title="${escapeHtml(spotify.song)}">${escapeHtml(spotify.song)}</div>
            <div class="activity-sub" title="${escapeHtml(artistLabel)}">${escapeHtml(artistLabel)}</div>
            ${spotify.album ? `<div class="activity-extra" title="${escapeHtml(spotify.album)}">on ${escapeHtml(spotify.album)}</div>` : ""}
          </div>
        </div>
        ${
          start && end
            ? `
          <div class="activity-progress-wrap" data-timer-start="${start}" data-timer-end="${end}">
            <div class="activity-progress-track"><div class="activity-progress-fill"></div></div>
            <span class="activity-time">0:00 / 0:00</span>
          </div>
        `
            : ""
        }
        <div class="activity-actions">
          <button type="button" class="activity-btn" id="liveSpotifyPreviewBtn">▶ Play preview</button>
          <button
            type="button"
            class="activity-btn"
            id="liveSpotifyAddBtn"
            ${alreadyAdded ? "disabled" : ""}
          >${alreadyAdded ? "✓ In your Music" : "+ Music"}</button>
        </div>
      </div>
    `);
  }

  const otherActivities = getRelevantDiscordActivities(viewedPresence).slice(0, 2);
  otherActivities.forEach((act) => {
    const kind = getActivityKindMeta(act);
    const imgUrl = resolveDiscordActivityImage(act);
    const start = act.timestamps?.start || 0;
    const end = act.timestamps?.end || 0;
    const hasProgress = Boolean(start && end && end > start);

    cards.push(`
      <div class="activity-card">
        <div class="activity-top-row">
          <span class="activity-kind">
            <span class="live-pulse-dot"></span>
            ${kind.icon} ${escapeHtml(kind.verb)}
          </span>
        </div>
        <div class="activity-main">
          <div class="activity-art" data-fallback-icon="${kind.icon}">
            ${
              imgUrl
                ? `<img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(act.name)}" />`
                : `<span>${kind.icon}</span>`
            }
          </div>
          <div class="activity-info">
            <div class="activity-title" title="${escapeHtml(act.name)}">${escapeHtml(act.name)}</div>
            ${act.details ? `<div class="activity-sub" title="${escapeHtml(act.details)}">${escapeHtml(act.details)}</div>` : ""}
            ${act.state ? `<div class="activity-extra" title="${escapeHtml(act.state)}">${escapeHtml(act.state)}</div>` : ""}
          </div>
        </div>
        ${
          hasProgress
            ? `
          <div class="activity-progress-wrap" data-timer-start="${start}" data-timer-end="${end}">
            <div class="activity-progress-track"><div class="activity-progress-fill"></div></div>
            <span class="activity-time">0:00 / 0:00</span>
          </div>
        `
            : start
            ? `
          <div class="activity-progress-wrap" data-timer-start="${start}">
            <span class="activity-time">${formatElapsedMs(Date.now() - start)}</span>
          </div>
        `
            : ""
        }
      </div>
    `);
  });

  if (!cards.length) {
    liveActivityBar.classList.add("hidden");
    liveActivityBar.innerHTML = "";
    return;
  }

  liveActivityBar.innerHTML = cards.join("");
  liveActivityBar.classList.remove("hidden");

  liveActivityBar.querySelectorAll(".activity-art img").forEach((img) => {
    img.addEventListener("error", () => {
      const box = img.parentElement;
      if (box) {
        box.innerHTML = `<span>${box.dataset.fallbackIcon || "🎮"}</span>`;
      }
    });
  });

  updateLiveActivityTimers();
  syncAudioButtonsUI();
  lanyardTickerTimer = setInterval(updateLiveActivityTimers, 1000);
}

function disconnectLanyard() {
  lanyardSessionSeq++;
  clearInterval(lanyardHeartbeatTimer);
  clearTimeout(lanyardReconnectTimer);
  clearInterval(lanyardTickerTimer);
  lanyardHeartbeatTimer = null;
  lanyardReconnectTimer = null;
  lanyardTickerTimer = null;
  viewedPresence = null;

  if (lanyardWs) {
    const oldWs = lanyardWs;
    lanyardWs = null;
    oldWs.onclose = null;
    oldWs.onmessage = null;
    oldWs.onerror = null;
    try {
      oldWs.close();
    } catch {}
  }

  renderViewedPresence();
}

function connectLanyardForProfile(discordId) {
  disconnectLanyard();
  const cleanId = cleanDiscordId(discordId);
  if (!cleanId) return;

  const sessionId = ++lanyardSessionSeq;

  const openSocket = () => {
    if (sessionId !== lanyardSessionSeq) return;
    let ws;
    try {
      ws = new WebSocket("wss://api.lanyard.rest/socket");
    } catch {
      return;
    }
    lanyardWs = ws;

    ws.onmessage = (event) => {
      if (sessionId !== lanyardSessionSeq) return;
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.op === 1 && msg.d?.heartbeat_interval) {
        clearInterval(lanyardHeartbeatTimer);
        lanyardHeartbeatTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: 3 }));
          }
        }, msg.d.heartbeat_interval);

        ws.send(
          JSON.stringify({
            op: 2,
            d: { subscribe_to_id: cleanId },
          })
        );
      } else if (msg.op === 0 && (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE")) {
        viewedPresence = msg.d || null;
        if (viewedPresence) {
          lanyardPresenceCache.set(cleanId, { data: viewedPresence, ts: Date.now() });
        }
        renderViewedPresence();
      }
    };

    ws.onclose = () => {
      clearInterval(lanyardHeartbeatTimer);
      lanyardHeartbeatTimer = null;
      if (sessionId !== lanyardSessionSeq) return;
      lanyardReconnectTimer = setTimeout(openSocket, 5000);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {}
    };
  };

  openSocket();
}

async function fetchLanyardPresenceCached(discordId) {
  const cleanId = cleanDiscordId(discordId);
  if (!cleanId) return null;

  const cached = lanyardPresenceCache.get(cleanId);
  if (cached && Date.now() - cached.ts < 20000) {
    return cached.data;
  }

  try {
    const res = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(cleanId)}`);
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json.data) return null;
    lanyardPresenceCache.set(cleanId, { data: json.data, ts: Date.now() });
    return json.data;
  } catch {
    return null;
  }
}

function summarizePresenceLine(presence) {
  if (!presence) return { text: "", isSpotify: false };
  const parts = [];
  const other = getRelevantDiscordActivities(presence)[0];
  if (other) {
    const kind = getActivityKindMeta(other);
    parts.push(`${kind.icon} ${kind.verb} ${other.name}`);
  }
  const sp = presence.listening_to_spotify ? presence.spotify : null;
  if (sp?.song) {
    parts.push(`🎵 ${sp.song}`);
  }
  if (parts.length) {
    return { text: parts.join(" · "), isSpotify: !other && Boolean(sp) };
  }
  if (presence.discord_status && presence.discord_status !== "offline") {
    return { text: DISCORD_STATUS_LABELS[presence.discord_status] || "", isSpotify: false };
  }
  return { text: "", isSpotify: false };
}

async function hydrateUserListPresence(containerEl, profiles) {
  const withDiscord = (profiles || []).filter((p) => p.discordId);
  if (!withDiscord.length) return;

  await Promise.all(
    withDiscord.map(async (p) => {
      const presence = await fetchLanyardPresenceCached(p.discordId);
      if (!presence) return;
      const row = containerEl.querySelector(`[data-user-row-id="${CSS.escape(p.id)}"]`);
      if (!row) return;

      const status = ["online", "idle", "dnd", "offline"].includes(presence.discord_status)
        ? presence.discord_status
        : "offline";

      const dot = row.querySelector(".presence-dot");
      if (dot) {
        dot.className = `presence-dot presence-${status}`;
        dot.title = `Discord: ${DISCORD_STATUS_LABELS[status]}`;
      }

      const liveEl = row.querySelector(".user-row-live");
      const summary = summarizePresenceLine(presence);
      if (liveEl && summary.text) {
        liveEl.textContent = summary.text;
        liveEl.classList.toggle("is-spotify", summary.isSpotify);
        liveEl.classList.remove("hidden");
      }
    })
  );
}

// --- Audio Preview Mini-Player Controller ---
function isTrackCurrentlyPlaying(key) {
  return Boolean(playingTrack && playingTrack.key === key && !previewAudio.paused);
}

function syncAudioButtonsUI() {
  const activeKey = playingTrack?.key || "";
  const isPlaying = Boolean(activeKey && !previewAudio.paused);

  document.querySelectorAll("[data-preview-key]").forEach((btn) => {
    const match = isPlaying && btn.dataset.previewKey === activeKey;
    btn.classList.toggle("is-playing", match);
    btn.textContent = match ? "⏸" : "▶";
    btn.closest(".media-card")?.classList.toggle("is-playing-card", match);
  });

  if (activeViewItem && isSafeUrl(activeViewItem.previewUrl)) {
    const match = isPlaying && activeKey === activeViewItem.previewUrl;
    viewItemPlayBtn.classList.toggle("is-playing", match);
    viewItemPlayBtn.textContent = match ? "⏸ Pause preview" : "▶ Play 30s preview";
  }

  if (isSafeUrl(modalDraft.previewUrl)) {
    const match = isPlaying && activeKey === modalDraft.previewUrl;
    modalPlayBtn.classList.toggle("is-playing", match);
    modalPlayBtn.textContent = match ? "⏸ Pause preview" : "▶ Play 30s preview";
  }

  const livePreviewBtn = document.getElementById("liveSpotifyPreviewBtn");
  const liveTrackId = viewedPresence?.listening_to_spotify
    ? viewedPresence.spotify?.track_id || viewedPresence.spotify?.song || ""
    : "";
  if (livePreviewBtn && liveTrackId && !livePreviewBtn.disabled) {
    const match = isPlaying && playingTrack?.liveSpotifyId === liveTrackId;
    livePreviewBtn.classList.toggle("is-playing", match);
    livePreviewBtn.textContent = match ? "⏸ Pause preview" : "▶ Play preview";
  }

  miniPlayerToggleBtn.textContent = isPlaying ? "⏸" : "▶";
}

function showMiniPlayer(track) {
  miniPlayerTitle.textContent = track.title || "Track";
  miniPlayerArtist.textContent = track.artist || "Music preview";
  if (isSafeUrl(track.poster)) {
    miniPlayerCover.innerHTML = `<img src="${escapeHtml(track.poster)}" alt="" />`;
  } else {
    miniPlayerCover.textContent = "🎵";
  }
  miniPlayer.classList.remove("hidden");
  document.body.classList.add("has-mini-player");
}

function stopPreviewAudio() {
  previewAudio.pause();
  previewAudio.removeAttribute("src");
  previewAudio.load();
  playingTrack = null;
  miniPlayerFill.style.width = "0%";
  miniPlayerTime.textContent = "0:00 / 0:30";
  miniPlayer.classList.add("hidden");
  document.body.classList.remove("has-mini-player");
  syncAudioButtonsUI();
}

function togglePreviewAudio(track) {
  if (!track || !isSafeUrl(track.previewUrl)) return;
  const key = track.previewUrl;

  if (playingTrack && playingTrack.key === key) {
    if (track.liveSpotifyId) playingTrack.liveSpotifyId = track.liveSpotifyId;
    if (previewAudio.paused) {
      previewAudio.volume = currentVolume;
      previewAudio.play().catch(() => {});
    } else {
      previewAudio.pause();
    }
    syncAudioButtonsUI();
    return;
  }

  playingTrack = {
    key,
    id: track.id || "",
    liveSpotifyId: track.liveSpotifyId || "",
    title: track.title || "Track",
    artist: track.artist || "",
    poster: track.poster || "",
    previewUrl: track.previewUrl,
  };

  miniPlayerFill.style.width = "0%";
  miniPlayerTime.textContent = "0:00 / 0:30";
  showMiniPlayer(playingTrack);

  previewAudio.src = track.previewUrl;
  previewAudio.currentTime = 0;
  previewAudio.volume = currentVolume;
  previewAudio
    .play()
    .then(() => syncAudioButtonsUI())
    .catch(() => {
      syncAudioButtonsUI();
    });
}

previewAudio.addEventListener("timeupdate", () => {
  const dur =
    Number.isFinite(previewAudio.duration) && previewAudio.duration > 0
      ? previewAudio.duration
      : 30;
  const pct = Math.min(100, (previewAudio.currentTime / dur) * 100);
  miniPlayerFill.style.width = `${pct}%`;
  miniPlayerTime.textContent = `${formatAudioTime(previewAudio.currentTime)} / ${formatAudioTime(dur)}`;
});

previewAudio.addEventListener("play", syncAudioButtonsUI);
previewAudio.addEventListener("pause", syncAudioButtonsUI);
previewAudio.addEventListener("ended", () => {
  miniPlayerFill.style.width = "0%";
  syncAudioButtonsUI();
});

miniPlayerToggleBtn.addEventListener("click", () => {
  if (!playingTrack) return;
  if (previewAudio.paused) {
    previewAudio.volume = currentVolume;
    previewAudio.play().catch(() => {});
  } else {
    previewAudio.pause();
  }
});

miniPlayerTrack.addEventListener("click", (e) => {
  if (!playingTrack || !Number.isFinite(previewAudio.duration) || previewAudio.duration <= 0) return;
  const rect = miniPlayerTrack.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  previewAudio.currentTime = ratio * previewAudio.duration;
});

miniPlayerCloseBtn.addEventListener("click", stopPreviewAudio);

function applyAudioVolume(volume, persist = true) {
  const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
  currentVolume = clamped;
  if (clamped > 0) {
    lastNonZeroVolume = clamped;
  }

  previewAudio.volume = clamped;
  miniPlayerVolume.value = String(clamped);

  if (clamped === 0) {
    miniPlayerMuteBtn.textContent = "🔇";
    miniPlayerMuteBtn.title = "Unmute";
  } else if (clamped <= 0.5) {
    miniPlayerMuteBtn.textContent = "🔉";
    miniPlayerMuteBtn.title = `Volume ${Math.round(clamped * 100)}% (click to mute)`;
  } else {
    miniPlayerMuteBtn.textContent = "🔊";
    miniPlayerMuteBtn.title = `Volume ${Math.round(clamped * 100)}% (click to mute)`;
  }

  if (persist) {
    saveVolume(clamped);
  }
}

miniPlayerVolume.addEventListener("input", () => {
  applyAudioVolume(Number(miniPlayerVolume.value), true);
});

miniPlayerMuteBtn.addEventListener("click", () => {
  if (currentVolume > 0) {
    applyAudioVolume(0, true);
  } else {
    applyAudioVolume(lastNonZeroVolume || 0.7, true);
  }
});

applyAudioVolume(currentVolume, false);

// --- Collapsible 3-line overview ---
function setupCollapsibleOverview(wrapEl, textEl, toggleBtn, text) {
  const clean = String(text || "").trim();
  if (!clean) {
    wrapEl.classList.add("hidden");
    textEl.textContent = "";
    toggleBtn.classList.add("hidden");
    return;
  }

  wrapEl.classList.remove("hidden");
  textEl.textContent = clean;
  textEl.classList.add("clamped");
  toggleBtn.textContent = "Read more";
  toggleBtn.classList.add("hidden");

  requestAnimationFrame(() => {
    if (textEl.scrollHeight > textEl.clientHeight + 2) {
      toggleBtn.classList.remove("hidden");
    }
  });
}

function bindCollapsibleToggle(textEl, toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    const isNowClamped = textEl.classList.toggle("clamped");
    toggleBtn.textContent = isNowClamped ? "Read more" : "Show less";
  });
}

bindCollapsibleToggle(viewItemDescription, viewItemDescToggle);
bindCollapsibleToggle(modalOverviewText, modalOverviewToggle);

function applyTheme(theme) {
  currentTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = currentTheme;

  themeSegmented.querySelectorAll("[data-theme-val]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themeVal === currentTheme);
  });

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

function closeStatusMenu() {
  statusSelectMenu.classList.add("hidden");
  statusSelectTrigger.setAttribute("aria-expanded", "false");
}

// --- App Shell Router & Views ---
function hideAllViews() {
  [feedView, exploreView, chatsView, statusView, profileApp].forEach((el) =>
    el.classList.add("hidden")
  );
}

function showStatusScreen(icon, title, text, buttonsHtml = "") {
  hideAllViews();
  statusView.classList.remove("hidden");
  statusViewIcon.textContent = icon;
  statusViewTitle.textContent = title;
  statusViewText.textContent = text;
  statusViewActions.innerHTML = buttonsHtml;
}

function showProfileScreen() {
  hideAllViews();
  profileApp.classList.remove("hidden");
}

function setAppRouteUrl(view, username = "", replace = false) {
  const url = new URL(window.location.href);
  if (view === "profile" && username) {
    url.searchParams.set("u", username);
    url.hash = "";
  } else {
    url.searchParams.delete("u");
    url.hash = view === "feed" ? "" : `#${view}`;
  }
  if (replace) history.replaceState({}, "", url);
  else history.pushState({}, "", url);
}

function updateTopBar() {
  const isProfileView = activeView === "profile";
  const hasShareTarget = Boolean(
    (isProfileView && viewedProfile) || currentUserProfile
  );
  const canEditAppearance = Boolean(isOwner && isProfileView);

  shareProfileBtn.classList.toggle("hidden", !hasShareTarget);
  settingsAppearanceSection.classList.toggle("hidden", !canEditAppearance);
  settingsEditProfileBtn.classList.toggle("hidden", !currentUserProfile);
  colorSaveStatus.classList.toggle("hidden", !canEditAppearance);

  appNavTabs.querySelectorAll("[data-nav-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.navView === activeView);
  });

  const isSignedIn = Boolean(currentUser && currentUserProfile);
  if (isSignedIn) {
    openAuthBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    logoutBtn.textContent = `🚪 Sign Out (@${currentUserProfile.username})`;
  } else {
    openAuthBtn.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
  }

  if (typeof syncFeedAuthUI === "function") {
    syncFeedAuthUI();
  }
}

async function openUserProfile(username, { replaceUrl = false } = {}) {
  const clean = normalizeUsername(username);
  if (!clean) return;
  activeView = "profile";
  setAppRouteUrl("profile", clean, replaceUrl);
  updateTopBar();
  await loadProfileView(clean);
}

async function navigateTo(view, { username = "", replaceUrl = false } = {}) {
  if (view === "profile") {
    const target = normalizeUsername(username) || currentUserProfile?.username || "";
    if (!target) {
      openAuthModal("login");
      return;
    }
    await openUserProfile(target, { replaceUrl });
    return;
  }

  disconnectLanyard();
  activeView = view;
  setAppRouteUrl(view, "", replaceUrl);
  hideAllViews();

  if (currentUserProfile) {
    applyProfileAppearance(currentUserProfile.accentColor, currentUserProfile.neonEnabled);
  } else {
    applyProfileAppearance(DEFAULT_ACCENT_COLOR, true);
  }

  if (view === "feed") {
    document.title = "Life — Feed";
    feedView.classList.remove("hidden");
    updateTopBar();
    await loadFeedView(false);
  } else if (view === "explore") {
    document.title = "Life — Explore";
    exploreView.classList.remove("hidden");
    updateTopBar();
    await loadExploreView();
  } else if (view === "chats") {
    document.title = "Life — Chats";
    chatsView.classList.remove("hidden");
    updateTopBar();
  }
}

async function resolveCurrentRoute(replaceUrl = true) {
  const urlUser = getRequestedUsernameFromUrl();
  if (urlUser) {
    await openUserProfile(urlUser, { replaceUrl });
    return;
  }
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (hash === "explore" || hash === "chats") {
    await navigateTo(hash, { replaceUrl });
    return;
  }
  if (hash === "profile" && currentUserProfile) {
    await openUserProfile(currentUserProfile.username, { replaceUrl });
    return;
  }
  await navigateTo("feed", { replaceUrl });
}

// --- Social Graph Helpers ---
async function refreshMySocialGraph() {
  if (!currentUser) {
    myFollowingSet = new Set();
    myFollowerSet = new Set();
    return;
  }
  try {
    const graph = await dbGetFollowGraph(currentUser.id);
    myFollowingSet = new Set(graph.followingIds);
    myFollowerSet = new Set(graph.followerIds);
  } catch {
    myFollowingSet = new Set();
    myFollowerSet = new Set();
  }
}

async function ensureMyCatalogLoaded() {
  if (!currentUser) return null;
  if (isOwner && viewedProfile?.id === currentUser.id) {
    myCatalog = catalog;
    return myCatalog;
  }
  if (myCatalog) return myCatalog;
  const data = await dbLoadUserData(currentUser.id);
  myCatalog = data.catalog;
  return myCatalog;
}

function getRelationTo(targetUserId) {
  if (!currentUser || !targetUserId || currentUser.id === targetUserId) return "self";
  const iFollow = myFollowingSet.has(targetUserId);
  const followsMe = myFollowerSet.has(targetUserId);
  if (iFollow && followsMe) return "friend";
  if (iFollow) return "following";
  if (followsMe) return "follows_me";
  return "none";
}

async function toggleFollowForUser(targetUserId) {
  if (!currentUser) {
    openAuthModal("login");
    return false;
  }
  if (!targetUserId || targetUserId === currentUser.id) return false;

  const alreadyFollowing = myFollowingSet.has(targetUserId);
  if (alreadyFollowing) {
    await dbUnfollowUser(currentUser.id, targetUserId);
    myFollowingSet.delete(targetUserId);
  } else {
    await dbFollowUser(currentUser.id, targetUserId);
    myFollowingSet.add(targetUserId);
  }

  if (viewedProfile) {
    if (viewedProfile.id === targetUserId || viewedProfile.id === currentUser.id) {
      viewedFollowGraph = await dbGetFollowGraph(viewedProfile.id);
      renderProfileSocialUI();
    }
  }
  return true;
}

function renderProfileSocialUI() {
  friendsCountVal.textContent = viewedFollowGraph.friendIds.length;
  followersCountVal.textContent = viewedFollowGraph.followerIds.length;

  if (!viewedProfile || isOwner) {
    profileSocialActions.classList.add("hidden");
    return;
  }

  profileSocialActions.classList.remove("hidden");

  if (!currentUser) {
    followToggleBtn.className = "btn-primary social-action-btn";
    followToggleBtn.textContent = "+ Follow";
    compareProfileBtn.classList.add("hidden");
    return;
  }

  const rel = getRelationTo(viewedProfile.id);
  if (rel === "friend") {
    followToggleBtn.className = "btn-secondary btn-friends social-action-btn";
    followToggleBtn.textContent = "🤝 Friends";
    followToggleBtn.title = "Mutual follow · click to unfollow";
  } else if (rel === "following") {
    followToggleBtn.className = "btn-secondary social-action-btn";
    followToggleBtn.textContent = "✓ Following";
    followToggleBtn.title = "Click to unfollow";
  } else if (rel === "follows_me") {
    followToggleBtn.className = "btn-primary social-action-btn";
    followToggleBtn.textContent = "+ Follow Back";
    followToggleBtn.title = "Follow back to become friends";
  } else {
    followToggleBtn.className = "btn-primary social-action-btn";
    followToggleBtn.textContent = "+ Follow";
    followToggleBtn.title = "Follow this user";
  }

  compareProfileBtn.classList.remove("hidden");
}

function updateMigrationBanner() {
  if (!isOwner) {
    migrationBanner.classList.add("hidden");
    return;
  }

  const dismissed = localStorage.getItem(STORAGE_KEYS.migrationDismissed) === "1";
  const localData = readLocalBrowserData();
  const cloudTotal = getAllMediaItems().length;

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

function renderModalMediaCard(loadingBadgeText = "") {
  const hasSelection = Boolean(modalDraft.title);
  const isMusic = activeTab === "music";

  posterSlot.classList.toggle("is-square", isMusic);
  updatePosterPreview(modalDraft.poster);
  modalEmptyHint.classList.toggle("hidden", hasSelection);
  modalInfoContent.classList.toggle("hidden", !hasSelection);
  saveItemBtn.disabled = !hasSelection;

  if (!hasSelection) {
    modalItemArtist.classList.add("hidden");
    modalExtRatingPill.classList.add("hidden");
    modalPlayBtn.classList.add("hidden");
    modalOverviewWrap.classList.add("hidden");
    return;
  }

  modalItemTitle.textContent = modalDraft.title;

  if (modalDraft.artist) {
    modalItemArtist.textContent = modalDraft.artist;
    modalItemArtist.classList.remove("hidden");
  } else {
    modalItemArtist.classList.add("hidden");
  }

  const metaText = formatItemMeta(modalDraft, isMusic);
  modalItemMeta.textContent = metaText || (loadingBadgeText ? "Loading details..." : "");

  if (loadingBadgeText) {
    modalExtRatingPill.textContent = loadingBadgeText;
    modalExtRatingPill.classList.remove("hidden");
  } else {
    const extLine = formatExtRatingLine(
      modalDraft.extRating,
      modalDraft.extVotes,
      modalDraft.extSource
    );
    if (extLine) {
      modalExtRatingPill.textContent = extLine;
      modalExtRatingPill.classList.remove("hidden");
    } else {
      modalExtRatingPill.classList.add("hidden");
    }
  }

  if (isSafeUrl(modalDraft.previewUrl)) {
    modalPlayBtn.classList.remove("hidden");
  } else {
    modalPlayBtn.classList.add("hidden");
  }
  syncAudioButtonsUI();

  setupCollapsibleOverview(
    modalOverviewWrap,
    modalOverviewText,
    modalOverviewToggle,
    modalDraft.description
  );
}

function hideLookupDropdown() {
  mediaLookupResults.classList.add("hidden");
}

function renderLookupResults(results) {
  const cfg = CATEGORY_CONFIG[activeTab];
  const isMusic = activeTab === "music";
  lastLookupResults = results;

  if (!results.length) {
    mediaLookupResults.innerHTML = `<div class="lookup-empty">No matches found. Try another title or artist.</div>`;
    mediaLookupResults.classList.remove("hidden");
    return;
  }

  mediaLookupResults.innerHTML = results
    .map((item, idx) => {
      const thumbSrc = isSafeUrl(item.thumb)
        ? item.thumb
        : isSafeUrl(item.poster)
        ? item.poster
        : "";
      return `
        <button type="button" class="lookup-item" data-lookup-index="${idx}">
          <div class="lookup-thumb ${isMusic ? "is-square" : ""}">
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

  document.title = `${viewedProfile.name} (@${viewedProfile.username}) — Life`;
  const hasPhoto = isSafeAvatarUrl(viewedProfile.avatarUrl);
  avatarBtn.classList.toggle("has-photo", hasPhoto);
  avatarBtn.innerHTML = renderAvatarHtml(viewedProfile);

  profileName.textContent = viewedProfile.name || viewedProfile.username;
  profileHandle.textContent = `@${viewedProfile.username}`;
  profileBio.textContent =
    viewedProfile.bio || (isOwner ? "Click to add a bio" : "");

  [avatarBtn, profileName, profileBio].forEach((el) => {
    el.classList.toggle("readonly", !isOwner);
    el.title = isOwner ? "Click to edit profile" : "";
  });

  addItemBtn.classList.toggle("hidden", !isOwner);

  renderProfileSocialUI();
  updateTopBar();
  updateMigrationBanner();
}

function getAllMediaItems(targetCatalog = catalog) {
  if (!targetCatalog) return [];
  return [
    ...(targetCatalog.movies || []),
    ...(targetCatalog.series || []),
    ...(targetCatalog.games || []),
    ...(targetCatalog.books || []),
    ...(targetCatalog.music || []),
  ];
}

function renderQuickStats() {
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

function renderStatusFilter() {
  const cfg = CATEGORY_CONFIG[activeTab];
  if (!STATUS_ORDER.includes(activeStatusFilter)) {
    activeStatusFilter = "all";
  }

  if (activeStatusFilter === "all") {
    statusSelectValue.innerHTML = `<span>All statuses</span>`;
  } else {
    statusSelectValue.innerHTML = `
      <span class="status-dot dot-${activeStatusFilter}"></span>
      <span>${escapeHtml(cfg.statuses[activeStatusFilter])}</span>
    `;
  }

  const options = [
    { key: "all", label: "All statuses", dot: "" },
    ...STATUS_ORDER.map((key) => ({
      key,
      label: cfg.statuses[key],
      dot: `dot-${key}`,
    })),
  ];

  statusSelectMenu.innerHTML = options
    .map(
      (opt) => `
        <button
          type="button"
          class="custom-select-option ${activeStatusFilter === opt.key ? "active" : ""}"
          data-status-opt="${opt.key}"
          role="option"
          aria-selected="${activeStatusFilter === opt.key ? "true" : "false"}"
        >
          ${opt.dot ? `<span class="status-dot ${opt.dot}"></span>` : ""}
          <span>${escapeHtml(opt.label)}</span>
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
  const isMusic = activeTab === "music";
  const list = catalog[activeTab] || [];
  addItemBtn.textContent = cfg.addBtn;

  const query = searchInput.value.trim().toLowerCase();
  const selectedStatus = activeStatusFilter;
  const selectedGenre = genreFilter.value;
  const sortMode = sortSelect.value;

  const filtered = list.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query) ||
      (item.artist || "").toLowerCase().includes(query) ||
      (item.album || "").toLowerCase().includes(query) ||
      (item.review || "").toLowerCase().includes(query) ||
      (item.description || "").toLowerCase().includes(query) ||
      (item.genre || "").toLowerCase().includes(query);
    const matchesGenre =
      selectedGenre === "all" || splitGenres(item.genre).includes(selectedGenre);
    const itemStatus = STATUS_ORDER.includes(item.status) ? item.status : "none";
    const matchesStatus = selectedStatus === "all" || itemStatus === selectedStatus;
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
      const hasPreview = isMusic && isSafeUrl(item.previewUrl);
      const isPlaying = hasPreview && isTrackCurrentlyPlaying(item.previewUrl);
      const isLoadingPoster = !hasPoster && !hasPosterAttemptFailed(item);
      const metaText = formatItemMeta(item, false);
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
      <article class="media-card ${isPlaying ? "is-playing-card" : ""}" data-id="${escapeHtml(item.id)}">
        <div class="poster-wrap ${isMusic ? "is-square" : ""} ${isLoadingPoster ? "loading" : ""}">
          ${
            hasPoster
              ? `<img class="poster-img" src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
              : `<span class="poster-fallback">${cfg.icon}</span>`
          }
          ${
            hasPreview
              ? `<button
                  type="button"
                  class="cover-play-btn ${isPlaying ? "is-playing" : ""}"
                  data-preview-id="${escapeHtml(item.id)}"
                  data-preview-key="${escapeHtml(item.previewUrl)}"
                  title="Play 30s preview"
                  aria-label="Play 30s preview"
                >${isPlaying ? "⏸" : "▶"}</button>`
              : ""
          }
        </div>
        <div class="card-body">
          <div class="card-top">
            <div>
              <h3 class="card-title">${escapeHtml(item.title)}</h3>
              ${item.artist ? `<div class="card-artist">${escapeHtml(item.artist)}</div>` : ""}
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
        img.remove();
        const fallback = document.createElement("span");
        fallback.className = "poster-fallback";
        fallback.textContent = cfg.icon;
        wrap.prepend(fallback);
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
    const searchQuery = item.artist ? `${item.title} ${item.artist}` : item.title;
    const posterUrl = await findPosterOnline(category, searchQuery);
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

    if (activeTab === category && activeView === "profile") {
      const card = itemsGrid.querySelector(`.media-card[data-id="${CSS.escape(item.id)}"]`);
      const wrap = card?.querySelector(".poster-wrap");
      if (wrap) {
        wrap.classList.remove("loading");
        if (posterUrl) {
          const fallback = wrap.querySelector(".poster-fallback");
          if (fallback) fallback.remove();
          const img = document.createElement("img");
          img.className = "poster-img";
          img.src = posterUrl;
          img.alt = item.title;
          img.loading = "lazy";
          wrap.prepend(img);
        }
      }
    }
  }
}

function renderActiveView() {
  renderQuickStats();
  renderStatusFilter();
  renderGenreFilter();
  renderCatalog();
}

// --- User List Renderer (Explore & Connections with live presence dots & activity) ---
function renderUserListInto(containerEl, profiles, emptyText) {
  if (!profiles.length) {
    containerEl.innerHTML = `<div class="list-empty-msg">${escapeHtml(emptyText)}</div>`;
    return;
  }

  containerEl.innerHTML = profiles
    .map((p) => {
      const rel = getRelationTo(p.id);
      let badgeHtml = "";
      if (rel === "self") badgeHtml = `<span class="relation-tag">You</span>`;
      else if (rel === "friend") badgeHtml = `<span class="relation-tag is-friend">🤝 Friend</span>`;
      else if (rel === "follows_me") badgeHtml = `<span class="relation-tag">Follows you</span>`;

      let actionHtml = "";
      if (currentUser && rel !== "self") {
        if (rel === "friend") {
          actionHtml = `<button type="button" class="btn-secondary btn-friends user-row-follow-btn" data-follow-user="${escapeHtml(p.id)}">🤝 Friends</button>`;
        } else if (rel === "following") {
          actionHtml = `<button type="button" class="btn-secondary user-row-follow-btn" data-follow-user="${escapeHtml(p.id)}">✓ Following</button>`;
        } else if (rel === "follows_me") {
          actionHtml = `<button type="button" class="btn-primary user-row-follow-btn" data-follow-user="${escapeHtml(p.id)}">+ Follow Back</button>`;
        } else {
          actionHtml = `<button type="button" class="btn-primary user-row-follow-btn" data-follow-user="${escapeHtml(p.id)}">+ Follow</button>`;
        }
      }

      return `
        <div class="user-row" data-user-row-id="${escapeHtml(p.id)}">
          <button type="button" class="user-row-main" data-visit-username="${escapeHtml(p.username)}">
            <div class="user-avatar-wrap">
              <div class="user-row-avatar" style="--user-accent: ${escapeHtml(p.accentColor || DEFAULT_ACCENT_COLOR)}">
                ${renderAvatarHtml(p)}
              </div>
              <span class="presence-dot hidden"></span>
            </div>
            <div class="user-row-info">
              <div class="user-row-top">
                <span class="user-row-name">${escapeHtml(p.name)}</span>
                <span class="user-row-handle">@${escapeHtml(p.username)}</span>
                ${badgeHtml}
              </div>
              <div class="user-row-live hidden"></div>
              ${p.bio ? `<div class="user-row-bio">${escapeHtml(p.bio)}</div>` : ""}
            </div>
          </button>
          ${actionHtml}
        </div>
      `;
    })
    .join("");

  hydrateUserListPresence(containerEl, profiles);
}

async function loadConnectionsList() {
  if (!viewedProfile) return;
  connectionsList.innerHTML = `<div class="list-empty-msg">Loading...</div>`;

  connFriendsTab.textContent = `🤝 Friends (${viewedFollowGraph.friendIds.length})`;
  connFollowersTab.textContent = `👥 Followers (${viewedFollowGraph.followerIds.length})`;
  connFollowingTab.textContent = `➡️ Following (${viewedFollowGraph.followingIds.length})`;

  connectionsTabs.querySelectorAll("[data-conn-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.connTab === connectionsTab);
  });

  try {
    let ids = [];
    let emptyText = "";
    if (connectionsTab === "friends") {
      ids = viewedFollowGraph.friendIds;
      emptyText = "No mutual friends yet.";
    } else if (connectionsTab === "followers") {
      ids = viewedFollowGraph.followerIds;
      emptyText = "No followers yet.";
    } else {
      ids = viewedFollowGraph.followingIds;
      emptyText = "Not following anyone yet.";
    }

    const profiles = await dbGetProfilesByIds(ids);
    profiles.sort((a, b) => a.username.localeCompare(b.username));
    renderUserListInto(connectionsList, profiles, emptyText);
  } catch {
    connectionsList.innerHTML = `<div class="list-empty-msg">Failed to load list.</div>`;
  }
}

function openConnectionsModal(tab = "friends") {
  if (!viewedProfile) return;
  connectionsTab = tab;
  connectionsModalTitle.textContent = `@${viewedProfile.username} · Connections`;
  openModal(connectionsModal);
  loadConnectionsList();
}

// --- Detailed Statistics & Taste Comparison ---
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

function renderGlobalStats() {
  statsModalTitle.textContent = "Overall Profile Stats";
  const allMedia = getAllMediaItems();
  const totalMedia = allMedia.length;

  if (!totalMedia) {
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

    <div class="stats-section-title">By section</div>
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

function computeCosineSimilarity(mapA, mapB) {
  const keys = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  keys.forEach((k) => {
    const a = mapA[k] || 0;
    const b = mapB[k] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  });
  if (!magA || !magB) return 0;
  return Math.round((dot / (Math.sqrt(magA) * Math.sqrt(magB))) * 100);
}

function renderDualBarSection(title, rows, myColor, theirColor) {
  if (!rows.length) return "";
  const maxVal = Math.max(1, ...rows.flatMap((r) => [r.mine, r.theirs]));
  return `
    <div class="stats-section-title">${escapeHtml(title)}</div>
    ${rows
      .map((r) => {
        const myPct = Math.round((r.mine / maxVal) * 100);
        const theirPct = Math.round((r.theirs / maxVal) * 100);
        return `
          <div class="dual-bar-row">
            <span class="dual-bar-label" title="${escapeHtml(r.label)}">${escapeHtml(r.label)}</span>
            <div class="dual-bar-tracks">
              <div class="dual-track"><div class="dual-fill" style="width: ${myPct}%; background: ${myColor};"></div></div>
              <div class="dual-track"><div class="dual-fill" style="width: ${theirPct}%; background: ${theirColor};"></div></div>
            </div>
            <span class="dual-bar-counts">${r.mine} / ${r.theirs}</span>
          </div>
        `;
      })
      .join("")}
  `;
}

async function renderCompareStats() {
  if (!currentUser || !currentUserProfile || !viewedProfile || isOwner) return;

  statsModalTitle.textContent = `Compare: You vs @${viewedProfile.username}`;
  statsBody.innerHTML = `<div class="list-empty-msg">Calculating taste comparison...</div>`;

  try {
    const mine = await ensureMyCatalogLoaded();
    const theirs = catalog;

    const myAll = getAllMediaItems(mine);
    const theirAll = getAllMediaItems(theirs);

    if (!myAll.length && !theirAll.length) {
      statsBody.innerHTML = `<div class="list-empty-msg">Both catalogs are empty. Add some titles first!</div>`;
      return;
    }

    const sharedItems = [];
    Object.keys(CATEGORY_CONFIG).forEach((cat) => {
      const theirMap = new Map();
      (theirs[cat] || []).forEach((item) => {
        theirMap.set(getMediaMatchKey(cat, item), item);
      });
      (mine[cat] || []).forEach((myItem) => {
        const key = getMediaMatchKey(cat, myItem);
        const theirItem = theirMap.get(key);
        if (theirItem) {
          sharedItems.push({ category: cat, mine: myItem, theirs: theirItem });
        }
      });
    });

    const sharedRated = sharedItems.filter(
      (s) => Number(s.mine.rating) > 0 && Number(s.theirs.rating) > 0
    );

    const myGenres = {};
    const theirGenres = {};
    const myMusicGenres = {};
    const theirMusicGenres = {};
    const myArtists = {};
    const theirArtists = {};
    const myAllGenres = {};
    const theirAllGenres = {};

    ["movies", "series", "games", "books"].forEach((cat) => {
      (mine[cat] || []).forEach((item) => {
        splitGenres(item.genre).forEach((g) => {
          myGenres[g] = (myGenres[g] || 0) + 1;
          myAllGenres[g] = (myAllGenres[g] || 0) + 1;
        });
      });
      (theirs[cat] || []).forEach((item) => {
        splitGenres(item.genre).forEach((g) => {
          theirGenres[g] = (theirGenres[g] || 0) + 1;
          theirAllGenres[g] = (theirAllGenres[g] || 0) + 1;
        });
      });
    });

    (mine.music || []).forEach((item) => {
      splitGenres(item.genre).forEach((g) => {
        myMusicGenres[g] = (myMusicGenres[g] || 0) + 1;
        myAllGenres[g] = (myAllGenres[g] || 0) + 1;
      });
      if (item.artist) myArtists[item.artist] = (myArtists[item.artist] || 0) + 1;
    });

    (theirs.music || []).forEach((item) => {
      splitGenres(item.genre).forEach((g) => {
        theirMusicGenres[g] = (theirMusicGenres[g] || 0) + 1;
        theirAllGenres[g] = (theirAllGenres[g] || 0) + 1;
      });
      if (item.artist) theirArtists[item.artist] = (theirArtists[item.artist] || 0) + 1;
    });

    const genreSimilarity = computeCosineSimilarity(myAllGenres, theirAllGenres);
    let ratingSimilarity = null;
    if (sharedRated.length) {
      const avgDiff =
        sharedRated.reduce(
          (sum, s) => sum + Math.abs(Number(s.mine.rating) - Number(s.theirs.rating)),
          0
        ) / sharedRated.length;
      ratingSimilarity = Math.max(0, Math.min(100, Math.round(100 - (avgDiff / 9) * 100)));
    }

    let matchScore = null;
    let matchHint = "Add more rated titles to calculate taste match";
    if (ratingSimilarity !== null && sharedRated.length >= 3) {
      matchScore = ratingSimilarity;
      matchHint = `Based on ${sharedRated.length} shared rated titles`;
    } else if (ratingSimilarity !== null) {
      matchScore =
        genreSimilarity > 0
          ? Math.round(ratingSimilarity * 0.7 + genreSimilarity * 0.3)
          : ratingSimilarity;
      matchHint = `Based on ${sharedRated.length} shared rating${sharedRated.length > 1 ? "s" : ""} & genre overlap`;
    } else if (genreSimilarity > 0) {
      matchScore = genreSimilarity;
      matchHint = "Based on genre overlap across catalogs";
    }

    const theirColor = viewedProfile.accentColor || DEFAULT_ACCENT_COLOR;
    let myColor = currentUserProfile.accentColor || "#38bdf8";
    if (myColor.toLowerCase() === theirColor.toLowerCase()) {
      myColor = theirColor.toLowerCase() === "#38bdf8" ? "#f59e0b" : "#38bdf8";
    }

    const myRated = myAll.filter((i) => Number(i.rating) > 0);
    const theirRated = theirAll.filter((i) => Number(i.rating) > 0);
    const myAvg = myRated.length
      ? (myRated.reduce((s, i) => s + Number(i.rating), 0) / myRated.length).toFixed(1)
      : "—";
    const theirAvg = theirRated.length
      ? (theirRated.reduce((s, i) => s + Number(i.rating), 0) / theirRated.length).toFixed(1)
      : "—";

    const categoryRows = Object.entries(CATEGORY_CONFIG).map(([key, cfg]) => ({
      label: `${cfg.icon} ${cfg.name}`,
      mine: (mine[key] || []).length,
      theirs: (theirs[key] || []).length,
    }));

    const buildTopRows = (mapA, mapB, limit = 6) => {
      const keys = [...new Set([...Object.keys(mapA), ...Object.keys(mapB)])];
      return keys
        .map((k) => ({ label: k, mine: mapA[k] || 0, theirs: mapB[k] || 0 }))
        .sort((a, b) => b.mine + b.theirs - (a.mine + a.theirs))
        .slice(0, limit);
    };

    const topGenreRows = buildTopRows(myGenres, theirGenres, 6);
    const topMusicGenreRows = buildTopRows(myMusicGenres, theirMusicGenres, 5);
    const topArtistRows = buildTopRows(myArtists, theirArtists, 5);

    statsBody.innerHTML = `
      <div class="compare-hero">
        <div class="compare-hero-top">
          <span class="compare-score">${matchScore !== null ? `${matchScore}% Taste Match` : "No Match Yet"}</span>
          <span class="compare-subtitle">${escapeHtml(matchHint)}</span>
        </div>
        <div class="compare-meter-track">
          <div class="compare-meter-fill" style="width: ${matchScore ?? 0}%"></div>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stats-box"><strong>${sharedItems.length}</strong><span>Common titles</span></div>
        <div class="stats-box"><strong>${myAvg}</strong><span>Your avg rating</span></div>
        <div class="stats-box"><strong>${theirAvg}</strong><span>@${escapeHtml(viewedProfile.username)} avg</span></div>
      </div>

      <div class="compare-legend">
        <span class="compare-legend-item">
          <span class="legend-swatch" style="background: ${myColor}"></span>
          You (@${escapeHtml(currentUserProfile.username)})
        </span>
        <span class="compare-legend-item">
          <span class="legend-swatch" style="background: ${theirColor}"></span>
          @${escapeHtml(viewedProfile.username)}
        </span>
      </div>

      ${renderDualBarSection("By Section (You / Them)", categoryRows, myColor, theirColor)}
      ${renderDualBarSection("Top Genres · Movies, Shows, Games & Books", topGenreRows, myColor, theirColor)}
      ${renderDualBarSection("🎵 Music Genres", topMusicGenreRows, myColor, theirColor)}
      ${renderDualBarSection("🎤 Top Music Artists", topArtistRows, myColor, theirColor)}

      ${
        sharedItems.length
          ? `
        <div class="stats-section-title">Shared Titles (${sharedItems.length})</div>
        <div class="shared-list">
          ${sharedItems
            .slice(0, 12)
            .map((s) => {
              const cfg = CATEGORY_CONFIG[s.category];
              return `
                <div class="shared-row">
                  <div class="shared-row-info">
                    <div class="shared-row-title">${cfg.icon} ${escapeHtml(s.theirs.title)}</div>
                    <div class="shared-row-sub">${escapeHtml(s.theirs.artist || cfg.name)}</div>
                  </div>
                  <div class="shared-scores">
                    <span class="shared-score-chip" style="border-color: ${myColor}; color: ${myColor};">${formatRating(s.mine.rating)}</span>
                    <span class="shared-score-vs">vs</span>
                    <span class="shared-score-chip" style="border-color: ${theirColor}; color: ${theirColor};">${formatRating(s.theirs.rating)}</span>
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `
          : ""
      }
    `;
  } catch {
    statsBody.innerHTML = `<div class="list-empty-msg">Could not load comparison right now.</div>`;
  }
}

function renderDetailedStats() {
  const cfg = CATEGORY_CONFIG[activeTab];
  statsCurrentTabBtn.textContent = `${cfg.icon} ${cfg.name}`;

  const canCompare = Boolean(currentUser && viewedProfile && !isOwner);
  statsCompareTabBtn.classList.toggle("hidden", !canCompare);
  if (!canCompare && statsViewMode === "compare") {
    statsViewMode = "current";
  }

  statsTabs.querySelectorAll(".stats-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.statsMode === statsViewMode);
  });

  if (statsViewMode === "compare") {
    renderCompareStats();
  } else if (statsViewMode === "all") {
    renderGlobalStats();
  } else {
    renderCategoryStats(activeTab);
  }
}

// --- Detail view modal ---
async function updateStealButtonState(item) {
  if (!currentUser || isOwner || !item) {
    viewItemStealBtn.classList.add("hidden");
    return;
  }

  const planLabel = CATEGORY_CONFIG[activeTab].statuses.plan;
  viewItemStealBtn.classList.remove("hidden");

  await ensureMyCatalogLoaded();
  if (activeViewItem?.id !== item.id) return;

  if (hasItemInMyCatalog(activeTab, item)) {
    viewItemStealBtn.disabled = true;
    viewItemStealBtn.className = "btn-secondary";
    viewItemStealBtn.textContent = "✓ In your catalog";
  } else {
    viewItemStealBtn.disabled = false;
    viewItemStealBtn.className = "btn-primary";
    viewItemStealBtn.textContent = `+ Add to my ${planLabel}`;
  }
}

function openItemViewModal(item) {
  activeViewItem = item;
  const cfg = CATEGORY_CONFIG[activeTab];
  const isMusic = activeTab === "music";
  const status = STATUS_ORDER.includes(item.status) ? item.status : "none";

  viewItemCategory.textContent = `${cfg.icon} ${cfg.name}`;
  viewItemPoster.classList.toggle("is-square", isMusic);
  viewItemTitle.textContent = item.title;

  if (item.artist) {
    viewItemArtist.textContent = item.artist;
    viewItemArtist.classList.remove("hidden");
  } else {
    viewItemArtist.classList.add("hidden");
  }

  viewItemMeta.textContent = formatItemMeta(item, isMusic);

  viewItemRating.className = `rating-badge ${getRatingClass(item.rating)}`;
  viewItemRating.textContent =
    Number(item.rating) > 0
      ? isOwner
        ? `Your rating: ${item.rating}/10`
        : `Rating: ${item.rating}/10`
      : "Unrated";

  const extLine = formatExtRatingLine(item.extRating, item.extVotes, item.extSource);
  if (extLine) {
    viewItemExtRating.textContent = extLine;
    viewItemExtRating.classList.remove("hidden");
  } else {
    viewItemExtRating.classList.add("hidden");
  }

  viewItemStatus.className = `status-badge status-${status}`;
  viewItemStatus.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(getStatusLabel(activeTab, status))}</span>`;

  if (isSafeUrl(item.previewUrl)) {
    viewItemPlayBtn.classList.remove("hidden");
  } else {
    viewItemPlayBtn.classList.add("hidden");
  }
  syncAudioButtonsUI();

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
  updateStealButtonState(item);

  if (isSafeUrl(item.poster)) {
    viewItemPoster.innerHTML = `<img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" />`;
  } else {
    viewItemPoster.innerHTML = `<span class="poster-fallback">${cfg.icon}</span>`;
  }

  openModal(itemViewModal);
  setupCollapsibleOverview(
    viewItemDescWrap,
    viewItemDescription,
    viewItemDescToggle,
    item.description
  );
}

// --- Add / Edit modal ---
function openItemModal(item = null) {
  if (!isOwner) return;
  detailsRequestSeq++;
  const cfg = CATEGORY_CONFIG[activeTab];
  posterSlotFallback.textContent = cfg.icon;
  mediaLookupInput.placeholder =
    activeTab === "music"
      ? `Search tracks or artists (${cfg.titlePlaceholder})...`
      : `Search ${cfg.name.toLowerCase()} (${cfg.titlePlaceholder})...`;
  mediaLookupInput.value = "";
  mediaLookupSpinner.classList.add("hidden");
  hideLookupDropdown();
  mediaLookupWrap.classList.toggle("hidden", Boolean(item));

  if (item) {
    itemModalTitle.textContent = cfg.modalEdit;
    itemIdInput.value = item.id;
    modalDraft = {
      title: item.title || "",
      artist: item.artist || "",
      album: item.album || "",
      year: item.year || "",
      genre: item.genre || "",
      poster: item.poster || "",
      previewUrl: item.previewUrl || "",
      description: item.description || "",
      extRating: item.extRating || "",
      extVotes: Number(item.extVotes) || 0,
      extSource: item.extSource || "",
    };
    updateModalStatusUI(item.status || "none");
    itemRatingInput.value = item.rating ?? 0;
    ratingValueLabel.textContent = Number(item.rating) > 0 ? `${item.rating} / 10` : "Unrated";
    itemReviewInput.value = item.review || "";
    deleteItemBtn.classList.remove("hidden");
  } else {
    itemModalTitle.textContent = cfg.modalAdd;
    itemForm.reset();
    itemIdInput.value = "";
    modalDraft = createEmptyDraft();
    updateModalStatusUI("plan");
    itemRatingInput.value = 0;
    ratingValueLabel.textContent = "Unrated";
    deleteItemBtn.classList.add("hidden");
  }

  openModal(itemModal);
  renderModalMediaCard();
  if (!item) {
    setTimeout(() => mediaLookupInput.focus(), 50);
  }
}

function clearPendingAvatarPreview() {
  if (profileModalAvatarPreviewUrl) {
    URL.revokeObjectURL(profileModalAvatarPreviewUrl);
    profileModalAvatarPreviewUrl = "";
  }
  profileModalAvatarBlob = null;
}

function updateProfileModalAvatarPreview() {
  const previewSrc =
    profileModalAvatarPreviewUrl ||
    (isSafeAvatarUrl(profileModalAvatarUrl) ? profileModalAvatarUrl : "");

  if (previewSrc) {
    avatarUploadPreview.innerHTML = `<img class="avatar-img" src="${escapeHtml(previewSrc)}" alt="Avatar preview" />`;
    removeAvatarBtn.classList.remove("hidden");
  } else {
    avatarUploadPreview.textContent = inputAvatar.value.trim() || "🎬";
    removeAvatarBtn.classList.add("hidden");
  }
}

function openProfileModal() {
  const target = isOwner && viewedProfile ? viewedProfile : currentUserProfile;
  if (!currentUser || !target) return;
  clearPendingAvatarPreview();
  profileModalAvatarUrl = target.avatarUrl || "";
  inputAvatar.value = target.avatar;
  inputName.value = target.name;
  inputBio.value = target.bio;
  inputDiscordId.value = target.discordId || "";
  updateProfileModalAvatarPreview();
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
    authModalTitle.textContent = "Join Life";
    authDisplayNameField.classList.remove("hidden");
    authPasswordInput.autocomplete = "new-password";
    authSubmitBtn.textContent = "Sign Up";
  } else {
    authModalTitle.textContent = "Sign In to Life";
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
  disconnectLanyard();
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
          "Check the link or explore active profiles on Life.",
          `
            <button type="button" class="btn-primary" id="statusHomeBtn">Back to Feed</button>
            <button type="button" class="btn-secondary" id="statusRegisterBtn">Create Account</button>
          `
        );
        return;
      }
    } else if (currentUserProfile) {
      loadedProfile = currentUserProfile;
    } else {
      await navigateTo("feed", { replaceUrl: true });
      return;
    }

    const [userData, followGraph] = await Promise.all([
      dbLoadUserData(loadedProfile.id),
      dbGetFollowGraph(loadedProfile.id).catch(() => ({
        followerIds: [],
        followingIds: [],
        friendIds: [],
      })),
    ]);

    viewedProfile = loadedProfile;
    viewedFollowGraph = followGraph;
    isOwner = Boolean(currentUser && currentUser.id === loadedProfile.id);
    catalog = userData.catalog;
    if (isOwner) {
      myCatalog = catalog;
    }

    showProfileScreen();
    renderProfile();
    renderActiveView();

    if (loadedProfile.discordId) {
      connectLanyardForProfile(loadedProfile.discordId);
    }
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
      await refreshMySocialGraph();
    }
  } catch {
    currentUser = null;
    currentUserProfile = null;
  }

  updateTopBar();
  await resolveCurrentRoute(true);
}

// --- JSON Export / Import ---
async function exportBackup() {
  const targetProfile =
    activeView === "profile" && isOwner && viewedProfile
      ? viewedProfile
      : currentUserProfile;
  if (!targetProfile) return;

  try {
    const targetCatalog = await ensureMyCatalogLoaded();
    const payload = {
      version: 9,
      exportedAt: new Date().toISOString(),
      profile: targetProfile,
      catalog: targetCatalog || catalog,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);

    const link = document.createElement("a");
    link.href = url;
    link.download = `${targetProfile.username}-backup-${dateStamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Backup exported!", "success");
  } catch {
    showToast("Failed to export backup.", "error");
  }
}

async function importBackupFile(file) {
  if (!currentUser || !currentUserProfile) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);

    if (!parsed || typeof parsed !== "object" || (!parsed.catalog && !parsed.profile)) {
      showToast("This file does not look like a valid backup.", "error");
      return;
    }

    if (!confirm("Importing will replace all current entries in your cloud profile. Continue?")) {
      return;
    }

    importDataBtn.disabled = true;
    importDataBtn.textContent = "Importing...";
    await dbReplaceAllUserData(currentUser.id, parsed);
    currentUserProfile = await dbGetProfileById(currentUser.id);
    myCatalog = null;

    closeModal(profileModal);
    showToast("Data imported to the cloud!", "success");

    if (activeView === "profile" && isOwner) {
      await loadProfileView(currentUserProfile.username);
    } else if (activeView === "feed") {
      await loadFeedView(false);
    }
  } catch (err) {
    showToast(err?.message || "Failed to import file.", "error");
  } finally {
    importDataBtn.disabled = false;
    importDataBtn.textContent = "⬆️ Import JSON";
  }
}

// --- Live Spotify Card Actions (Play 30s preview & + Add to Music) ---
liveActivityBar.addEventListener("click", async (e) => {
  const spotify = viewedPresence?.listening_to_spotify ? viewedPresence.spotify : null;
  if (!spotify?.song) return;

  const previewBtn = e.target.closest("#liveSpotifyPreviewBtn");
  if (previewBtn) {
    const liveTrackId = spotify.track_id || spotify.song;
    if (playingTrack?.liveSpotifyId === liveTrackId && !previewAudio.paused) {
      previewAudio.pause();
      return;
    }

    previewBtn.disabled = true;
    previewBtn.textContent = "⏳ Finding preview...";

    const match = await resolveSpotifyTrackOnline(spotify);
    previewBtn.disabled = false;

    if (!match || !isSafeUrl(match.previewUrl)) {
      previewBtn.textContent = "No preview found";
      setTimeout(() => {
        if (previewBtn.isConnected) previewBtn.textContent = "▶ Play preview";
      }, 2000);
      return;
    }

    togglePreviewAudio({
      id: `spotify-${liveTrackId}`,
      liveSpotifyId: liveTrackId,
      title: spotify.song,
      artist: formatSpotifyArtist(spotify.artist),
      poster: spotify.album_art_url || match.poster || "",
      previewUrl: match.previewUrl,
    });
    return;
  }

  const addBtn = e.target.closest("#liveSpotifyAddBtn");
  if (addBtn) {
    if (!currentUser) {
      openAuthModal("login");
      return;
    }

    addBtn.disabled = true;
    addBtn.textContent = "Adding...";

    try {
      const mine = await ensureMyCatalogLoaded();
      const artistLabel = formatSpotifyArtist(spotify.artist);

      if (hasItemInMyCatalog("music", { title: spotify.song, artist: artistLabel })) {
        addBtn.textContent = "✓ In your Music";
        return;
      }

      const match = await resolveSpotifyTrackOnline(spotify);
      let extra = {};
      if (match) {
        extra = await fetchMediaDetails("music", match);
      }

      const parsedYear = Number(extra.year || match?.year);
      const payload = {
        title: spotify.song,
        artist: artistLabel || match?.artist || "",
        album: spotify.album || match?.album || "",
        year: parsedYear > 1880 ? parsedYear : null,
        genre: extra.genre || match?.genre || "",
        rating: 0,
        status: "plan",
        poster: spotify.album_art_url || match?.poster || "",
        previewUrl: match?.previewUrl || "",
        review: "",
        description: extra.description || "",
        extRating: "",
        extVotes: 0,
        extSource: "",
      };

      const created = await dbCreateMediaItem(currentUser.id, "music", payload);
      if (mine && mine.music) {
        mine.music.unshift(created);
      }
      if (isOwner) {
        renderActiveView();
      }
      addBtn.textContent = "✓ Added to Music";
      showToast(`Added "${spotify.song}" to your Music`, "success");
    } catch (err) {
      addBtn.disabled = false;
      addBtn.textContent = "+ Music";
      showToast(err?.message || "Failed to add track.", "error");
    }
  }
});

// --- Navigation & Social Events ---
brandHomeBtn.addEventListener("click", () => navigateTo("feed"));
chatsExploreBtn.addEventListener("click", () => navigateTo("explore"));

appNavTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-nav-view]");
  if (!btn) return;
  navigateTo(btn.dataset.navView);
});

friendsCountBtn.addEventListener("click", () => openConnectionsModal("friends"));
followersCountBtn.addEventListener("click", () => openConnectionsModal("followers"));

connectionsTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-conn-tab]");
  if (!btn) return;
  connectionsTab = btn.dataset.connTab;
  loadConnectionsList();
});

async function handleUserListClick(e, sourceModal) {
  const followBtn = e.target.closest("[data-follow-user]");
  if (followBtn) {
    const targetId = followBtn.dataset.followUser;
    followBtn.disabled = true;
    try {
      await toggleFollowForUser(targetId);
      if (sourceModal === "explore") await loadExploreView();
      if (sourceModal === "connections") await loadConnectionsList();
    } catch (err) {
      showToast(err?.message || "Could not update follow status.", "error");
    } finally {
      followBtn.disabled = false;
    }
    return;
  }

  const visitBtn = e.target.closest("[data-visit-username]");
  if (visitBtn) {
    const username = visitBtn.dataset.visitUsername;
    closeModal(connectionsModal);
    await openUserProfile(username);
  }
}

connectionsList.addEventListener("click", (e) => handleUserListClick(e, "connections"));

followToggleBtn.addEventListener("click", async () => {
  if (!viewedProfile) return;
  if (!currentUser) {
    openAuthModal("login");
    return;
  }
  followToggleBtn.disabled = true;
  try {
    await toggleFollowForUser(viewedProfile.id);
  } catch (err) {
    showToast(err?.message || "Could not update follow status.", "error");
  } finally {
    followToggleBtn.disabled = false;
  }
});

compareProfileBtn.addEventListener("click", () => {
  if (!currentUser || !viewedProfile || isOwner) return;
  statsViewMode = "compare";
  openModal(statsModal);
  renderDetailedStats();
});

viewItemStealBtn.addEventListener("click", async () => {
  if (!currentUser || isOwner || !activeViewItem) return;

  viewItemStealBtn.disabled = true;
  viewItemStealBtn.textContent = "Adding...";

  try {
    const mine = await ensureMyCatalogLoaded();
    if (hasItemInMyCatalog(activeTab, activeViewItem)) {
      viewItemStealBtn.className = "btn-secondary";
      viewItemStealBtn.textContent = "✓ In your catalog";
      return;
    }

    const payload = {
      title: activeViewItem.title,
      artist: activeViewItem.artist || "",
      album: activeViewItem.album || "",
      year: activeViewItem.year || null,
      genre: activeViewItem.genre || "",
      rating: 0,
      status: "plan",
      poster: activeViewItem.poster || "",
      previewUrl: activeViewItem.previewUrl || "",
      review: "",
      description: activeViewItem.description || "",
      extRating: activeViewItem.extRating || "",
      extVotes: Number(activeViewItem.extVotes) || 0,
      extSource: activeViewItem.extSource || "",
    };

    const created = await dbCreateMediaItem(currentUser.id, activeTab, payload);
    if (mine && mine[activeTab]) {
      mine[activeTab].unshift(created);
    }

    const planLabel = CATEGORY_CONFIG[activeTab].statuses.plan;
    viewItemStealBtn.className = "btn-secondary";
    viewItemStealBtn.textContent = `✓ Added to ${planLabel}`;
    showToast(`Added "${activeViewItem.title}" to ${planLabel}`, "success");
  } catch (err) {
    viewItemStealBtn.disabled = false;
    showToast(err?.message || "Failed to add item to your catalog.", "error");
  }
});

// --- Avatar Photo Upload events (Supabase Storage) ---
uploadAvatarBtn.addEventListener("click", () => avatarFileInput.click());

avatarFileInput.addEventListener("change", async () => {
  const file = avatarFileInput.files?.[0];
  avatarFileInput.value = "";
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showToast("Please choose an image file (JPG, PNG, WebP).", "error");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    showToast("Image is too large (max 8 MB).", "error");
    return;
  }

  uploadAvatarBtn.disabled = true;
  uploadAvatarBtn.textContent = "Processing...";
  try {
    const blob = await resizeImageToAvatarBlob(file, 256);
    clearPendingAvatarPreview();
    profileModalAvatarBlob = blob;
    profileModalAvatarPreviewUrl = URL.createObjectURL(blob);
    updateProfileModalAvatarPreview();
  } catch (err) {
    showToast(err?.message || "Could not process this image.", "error");
  } finally {
    uploadAvatarBtn.disabled = false;
    uploadAvatarBtn.textContent = "📷 Upload photo";
  }
});

removeAvatarBtn.addEventListener("click", () => {
  clearPendingAvatarPreview();
  profileModalAvatarUrl = "";
  updateProfileModalAvatarPreview();
});

inputAvatar.addEventListener("input", () => {
  if (!profileModalAvatarUrl && !profileModalAvatarPreviewUrl) {
    updateProfileModalAvatarPreview();
  }
});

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

  modalDraft = {
    title: picked.title || "",
    artist: picked.artist || "",
    album: picked.album || "",
    year: picked.year || "",
    genre: picked.genre || "",
    poster: picked.poster || "",
    previewUrl: picked.previewUrl || "",
    description: picked.description || "",
    extRating: picked.extRating || "",
    extVotes: Number(picked.extVotes) || 0,
    extSource: picked.extSource || "",
  };

  mediaLookupInput.value = "";
  hideLookupDropdown();
  renderModalMediaCard("⏳ Loading details...");

  const reqId = ++detailsRequestSeq;
  const details = await fetchMediaDetails(activeTab, picked);
  if (reqId !== detailsRequestSeq) return;

  modalDraft = {
    title: details.title || modalDraft.title,
    artist: details.artist || modalDraft.artist,
    album: details.album || modalDraft.album,
    year: details.year || modalDraft.year,
    genre: details.genre || modalDraft.genre,
    poster: details.poster || modalDraft.poster,
    previewUrl: details.previewUrl || modalDraft.previewUrl,
    description: details.description || modalDraft.description,
    extRating: details.extRating || modalDraft.extRating,
    extVotes: details.extVotes ?? modalDraft.extVotes,
    extSource: details.extSource || modalDraft.extSource,
  };

  renderModalMediaCard();
});

viewItemPlayBtn.addEventListener("click", () => {
  if (activeViewItem) togglePreviewAudio(activeViewItem);
});

modalPlayBtn.addEventListener("click", () => {
  if (isSafeUrl(modalDraft.previewUrl)) {
    togglePreviewAudio(modalDraft);
  }
});

// --- Settings popover, Theme & Color events ---
openSettingsBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  settingsPopover.classList.toggle("hidden");
});

themeSegmented.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-theme-val]");
  if (!btn) return;
  applyTheme(btn.dataset.themeVal);
  const styleSource =
    activeView === "profile" && viewedProfile ? viewedProfile : currentUserProfile;
  if (styleSource) {
    applyProfileAppearance(styleSource.accentColor, styleSource.neonEnabled);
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

settingsEditProfileBtn.addEventListener("click", () => {
  settingsPopover.classList.add("hidden");
  openProfileModal();
});

shareProfileBtn.addEventListener("click", async () => {
  const target = activeView === "profile" && viewedProfile ? viewedProfile : currentUserProfile;
  if (!target) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}?u=${encodeURIComponent(target.username)}`;
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast("Profile link copied!", "success");
  } catch {
    prompt("Copy profile link:", shareUrl);
  }
});

logoutBtn.addEventListener("click", async () => {
  settingsPopover.classList.add("hidden");
  try {
    await authSignOut();
    currentUser = null;
    currentUserProfile = null;
    myCatalog = null;
    myFollowingSet = new Set();
    myFollowerSet = new Set();
    isOwner = false;
    showToast("Signed out.", "info");
    if (activeView === "profile" && viewedProfile) {
      renderProfile();
      renderActiveView();
    } else {
      await navigateTo("feed");
    }
  } catch (err) {
    showToast(err.message, "error");
  }
});

// --- Colored Status dropdown events ---
statusSelectTrigger.addEventListener("click", (e) => {
  e.stopPropagation();
  const isHidden = statusSelectMenu.classList.toggle("hidden");
  statusSelectTrigger.setAttribute("aria-expanded", String(!isHidden));
});

statusSelectMenu.addEventListener("click", (e) => {
  const opt = e.target.closest("[data-status-opt]");
  if (!opt) return;
  activeStatusFilter = opt.dataset.statusOpt;
  closeStatusMenu();
  renderStatusFilter();
  renderCatalog();
});

document.addEventListener("click", (e) => {
  if (!settingsPopover.classList.contains("hidden") && !settingsWrap.contains(e.target)) {
    settingsPopover.classList.add("hidden");
  }
  if (!statusSelectMenu.classList.contains("hidden") && !statusSelectWrap.contains(e.target)) {
    closeStatusMenu();
  }
  if (!mediaLookupResults.classList.contains("hidden") && !mediaLookupWrap.contains(e.target)) {
    hideLookupDropdown();
  }
});

// --- General event handlers ---
statusViewActions.addEventListener("click", (e) => {
  if (e.target.id === "statusRegisterBtn") openAuthModal("register");
  if (e.target.id === "statusLoginBtn") openAuthModal("login");
  if (e.target.id === "statusRetryBtn") resolveCurrentRoute(true);
  if (e.target.id === "statusHomeBtn") navigateTo("feed");
});

openAuthBtn.addEventListener("click", () => openAuthModal("login"));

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
    myCatalog = null;
    await refreshMySocialGraph();
    closeModal(authModal);

    showToast(`Welcome, ${currentUserProfile.name}!`, "success");
    if (activeView === "profile" && viewedProfile) {
      await loadProfileView(viewedProfile.username);
    } else {
      await navigateTo("feed");
    }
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
    myCatalog = null;
    showToast("Local entries migrated!", "success");
    await loadProfileView(currentUserProfile.username);
  } catch (err) {
    showToast(err?.message || "Failed to migrate data.", "error");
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
    closeStatusMenu();
    searchInput.value = "";
    genreFilter.value = "all";
    renderActiveView();
  });
});

searchInput.addEventListener("input", renderCatalog);
genreFilter.addEventListener("change", renderCatalog);
sortSelect.addEventListener("change", renderCatalog);
addItemBtn.addEventListener("click", () => openItemModal());

itemsGrid.addEventListener("click", async (e) => {
  const playBtn = e.target.closest("[data-preview-id]");
  if (playBtn) {
    e.stopPropagation();
    const id = playBtn.dataset.previewId;
    const item = (catalog[activeTab] || []).find((entry) => entry.id === id);
    if (item) togglePreviewAudio(item);
    return;
  }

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
      showToast("Failed to save status to the cloud.", "error");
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
  if (!isOwner || !currentUser || !modalDraft.title) return;

  const id = itemIdInput.value;
  saveItemBtn.disabled = true;
  saveItemBtn.textContent = "Saving...";

  try {
    const parsedYear = Number(modalDraft.year);
    const payload = {
      title: modalDraft.title,
      artist: modalDraft.artist || "",
      album: modalDraft.album || "",
      year: parsedYear > 1880 ? parsedYear : null,
      genre: modalDraft.genre || "",
      rating: Number(itemRatingInput.value),
      status: modalCurrentStatus,
      poster: modalDraft.poster || "",
      previewUrl: modalDraft.previewUrl || "",
      review: itemReviewInput.value.trim(),
      description: modalDraft.description || "",
      extRating: modalDraft.extRating || "",
      extVotes: Number(modalDraft.extVotes) || 0,
      extSource: modalDraft.extSource || "",
    };

    if (id) {
      const updated = await dbUpdateMediaItem(id, payload);
      catalog[activeTab] = catalog[activeTab].map((m) => (m.id === id ? updated : m));
      if (payload.poster) clearPosterFailed(id);
      else markPosterFailed(id, payload.title);
      showToast("Entry updated!", "success");
    } else {
      const created = await dbCreateMediaItem(currentUser.id, activeTab, payload);
      catalog[activeTab].unshift(created);
      if (!payload.poster) markPosterFailed(created.id, payload.title);
      showToast(`Added "${created.title}"!`, "success");
    }

    if (isOwner) myCatalog = catalog;
    updateMigrationBanner();
    renderActiveView();
    closeModal(itemModal);
  } catch (err) {
    showToast(err?.message || "Failed to save entry.", "error");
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
    if (playingTrack && playingTrack.id === id) {
      stopPreviewAudio();
    }
    catalog[activeTab] = catalog[activeTab].filter((m) => m.id !== id);
    if (isOwner) myCatalog = catalog;
    clearPosterFailed(id);
    renderActiveView();
    closeModal(itemModal);
    showToast("Entry deleted.", "info");
  } catch (err) {
    showToast(err?.message || "Failed to delete entry.", "error");
  }
});

[avatarBtn, profileName, profileBio].forEach((el) =>
  el.addEventListener("click", openProfileModal)
);

document.getElementById("emojiPresets").addEventListener("click", (e) => {
  if (e.target.classList.contains("emoji-chip")) {
    inputAvatar.value = e.target.textContent;
    if (!profileModalAvatarUrl && !profileModalAvatarPreviewUrl) {
      updateProfileModalAvatarPreview();
    }
  }
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !currentUserProfile) return;

  saveProfileBtn.disabled = true;
  saveProfileBtn.textContent = "Saving...";

  try {
    const rawDiscord = inputDiscordId.value.trim();
    const cleanedDiscord = cleanDiscordId(rawDiscord);
    if (rawDiscord && !cleanedDiscord) {
      showToast("Discord User ID must be 17–20 digits (not a username).", "error");
      return;
    }

    let finalAvatarUrl = profileModalAvatarUrl;
    if (profileModalAvatarBlob) {
      saveProfileBtn.textContent = "Uploading photo...";
      finalAvatarUrl = await dbUploadAvatar(currentUser.id, profileModalAvatarBlob);
    } else if (!finalAvatarUrl && currentUserProfile.avatarUrl) {
      await dbDeleteAvatar(currentUser.id);
    }

    const prevDiscordId = currentUserProfile.discordId || "";
    const updated = await dbUpdateProfile(currentUser.id, {
      avatar: inputAvatar.value.trim() || "🎬",
      avatarUrl: finalAvatarUrl,
      name: inputName.value.trim() || currentUserProfile.username,
      bio: inputBio.value.trim(),
      discordId: cleanedDiscord,
    });
    clearPendingAvatarPreview();
    currentUserProfile = updated;

    if (viewedProfile && viewedProfile.id === currentUser.id) {
      viewedProfile = updated;
      renderProfile();
      if (activeView === "profile" && cleanedDiscord !== prevDiscordId) {
        if (cleanedDiscord) connectLanyardForProfile(cleanedDiscord);
        else disconnectLanyard();
      }
    } else if (activeView === "feed") {
      loadLiveFriendsStrip();
    }

    closeModal(profileModal);
    showToast("Profile saved!", "success");
  } catch (err) {
    showToast(err?.message || "Failed to update profile.", "error");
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

quickStatsBtn.addEventListener("click", () => {
  statsViewMode = "current";
  renderDetailedStats();
  openModal(statsModal);
});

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
    settingsPopover.classList.add("hidden");
    closeStatusMenu();
    [
      connectionsModal,
      authModal,
      itemViewModal,
      itemModal,
      profileModal,
      statsModal,
    ].forEach(closeModal);
  }
});

window.addEventListener("popstate", () => {
  resolveCurrentRoute(true);
});

// Start app
initApp();
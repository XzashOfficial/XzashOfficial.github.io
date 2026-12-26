const STORAGE_KEYS = {
  catalog: "movieDiary_catalog_v2",
  profile: "movieDiary_profile_v1",
  failedPosters: "movieDiary_failedPosters_v1",
  migrationDismissed: "movieDiary_migrationDismissed_v1",
  theme: "movieDiary_theme_v1",
  audioVolume: "movieDiary_audioVolume_v1",
};

const DEFAULT_ACCENT_COLOR = "#6366f1";

const NEON_PRESETS = [
  { name: "Indigo", hex: "#6366f1" },
  { name: "Neon Cyan", hex: "#06b6d4" },
  { name: "Cyber Pink", hex: "#ec4899" },
  { name: "Purple", hex: "#a855f7" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Acid Lime", hex: "#84cc16" },
  { name: "Amber", hex: "#f59e0b" },
  { name: "Neon Orange", hex: "#f97316" },
  { name: "Crimson", hex: "#ef4444" },
  { name: "Electric Blue", hex: "#3b82f6" },
];

// One-click status cycle order:
// gray -> yellow -> blue -> green -> red
const STATUS_ORDER = ["none", "plan", "active", "done", "dropped"];

const GLOBAL_STATUS_LABELS = {
  none: "No Status",
  plan: "Planned",
  active: "In Progress",
  done: "Completed",
  dropped: "Dropped",
};

const CATEGORY_CONFIG = {
  movies: {
    icon: "🎬",
    name: "Movies",
    countLabel: "movies",
    doneLabel: "watched",
    addBtn: "+ Add Movie",
    modalAdd: "Add Movie",
    modalEdit: "Edit Movie",
    titlePlaceholder: "e.g. Dune",
    statuses: {
      none: "No Status",
      plan: "Watchlist",
      active: "Watching",
      done: "Watched",
      dropped: "Dropped",
    },
  },
  series: {
    icon: "📺",
    name: "TV Shows",
    countLabel: "shows",
    doneLabel: "watched",
    addBtn: "+ Add Show",
    modalAdd: "Add Show",
    modalEdit: "Edit Show",
    titlePlaceholder: "e.g. Breaking Bad",
    statuses: {
      none: "No Status",
      plan: "Watchlist",
      active: "Watching",
      done: "Watched",
      dropped: "Dropped",
    },
  },
  games: {
    icon: "🎮",
    name: "Games",
    countLabel: "games",
    doneLabel: "completed",
    addBtn: "+ Add Game",
    modalAdd: "Add Game",
    modalEdit: "Edit Game",
    titlePlaceholder: "e.g. Elden Ring",
    statuses: {
      none: "No Status",
      plan: "Backlog",
      active: "Playing",
      done: "Completed",
      dropped: "Dropped",
    },
  },
  books: {
    icon: "📚",
    name: "Books",
    countLabel: "books",
    doneLabel: "read",
    addBtn: "+ Add Book",
    modalAdd: "Add Book",
    modalEdit: "Edit Book",
    titlePlaceholder: "e.g. Dune",
    statuses: {
      none: "No Status",
      plan: "To Read",
      active: "Reading",
      done: "Read",
      dropped: "Dropped",
    },
  },
  music: {
    icon: "🎵",
    name: "Music",
    countLabel: "tracks",
    doneLabel: "listened",
    addBtn: "+ Add Track",
    modalAdd: "Add Track",
    modalEdit: "Edit Track",
    titlePlaceholder: "e.g. Blinding Lights",
    statuses: {
      none: "No Status",
      plan: "To Listen",
      active: "Listening",
      done: "Listened",
      dropped: "Dropped",
    },
  },
};

const DEFAULT_PROFILE = {
  avatar: "🎬",
  name: "XzashOfficial",
  bio: "Personal catalog of movies, games, TV shows, and honest ratings",
  accentColor: DEFAULT_ACCENT_COLOR,
  neonEnabled: true,
};

function createEmptyCatalog() {
  return {
    movies: [],
    series: [],
    games: [],
    books: [],
    music: [],
  };
}

function loadSavedTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme === "light" ? "light" : "dark");
  } catch {}
}

function loadSavedVolume() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.audioVolume);
    if (raw === null) return 0.7;
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return 0.7;
    return Math.max(0, Math.min(1, parsed));
  } catch {
    return 0.7;
  }
}

function saveVolume(volume) {
  try {
    const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
    localStorage.setItem(STORAGE_KEYS.audioVolume, String(clamped));
  } catch {}
}

function loadFailedPosters() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.failedPosters);
    const parsed = saved ? JSON.parse(saved) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveFailedPosters(failedMap) {
  localStorage.setItem(STORAGE_KEYS.failedPosters, JSON.stringify(failedMap));
}

function readLocalBrowserData() {
  try {
    const rawCatalog = localStorage.getItem(STORAGE_KEYS.catalog);
    const rawProfile = localStorage.getItem(STORAGE_KEYS.profile);

    if (!rawCatalog) return null;

    const catalog = JSON.parse(rawCatalog);
    const profile = rawProfile ? JSON.parse(rawProfile) : null;

    const totalItems =
      (catalog.movies?.length || 0) +
      (catalog.series?.length || 0) +
      (catalog.games?.length || 0) +
      (catalog.books?.length || 0) +
      (catalog.music?.length || 0);

    if (!totalItems) return null;
    return { profile, catalog, totalItems };
  } catch {
    return null;
  }
}
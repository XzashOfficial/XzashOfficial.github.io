const STORAGE_KEYS = {
  catalog: "movieDiary_catalog_v2",
  notes: "movieDiary_notes_v1",
  profile: "movieDiary_profile_v1",
  failedPosters: "movieDiary_failedPosters_v1",
  migrationDismissed: "movieDiary_migrationDismissed_v1",
  theme: "movieDiary_theme_v1",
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
    titlePlaceholder: "e.g. Inception",
    genreLabel: "Genre",
    genrePlaceholder: "Sci-Fi",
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
    genreLabel: "Genre",
    genrePlaceholder: "Drama",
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
    genreLabel: "Genre",
    genrePlaceholder: "RPG",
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
    genreLabel: "Genre / Author",
    genrePlaceholder: "Sci-Fi",
    statuses: {
      none: "No Status",
      plan: "To Read",
      active: "Reading",
      done: "Read",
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
    const rawNotes = localStorage.getItem(STORAGE_KEYS.notes);
    const rawProfile = localStorage.getItem(STORAGE_KEYS.profile);

    if (!rawCatalog && !rawNotes) return null;

    const catalog = rawCatalog ? JSON.parse(rawCatalog) : createEmptyCatalog();
    const notes = rawNotes ? JSON.parse(rawNotes) : [];
    const profile = rawProfile ? JSON.parse(rawProfile) : null;

    const totalItems =
      (catalog.movies?.length || 0) +
      (catalog.series?.length || 0) +
      (catalog.games?.length || 0) +
      (catalog.books?.length || 0) +
      (Array.isArray(notes) ? notes.length : 0);

    if (!totalItems) return null;
    return { profile, catalog, notes, totalItems };
  } catch {
    return null;
  }
}
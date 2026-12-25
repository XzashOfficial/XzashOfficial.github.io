const STORAGE_KEYS = {
  catalog: "movieDiary_catalog_v2",
  notes: "movieDiary_notes_v1",
  profile: "movieDiary_profile_v1",
  failedPosters: "movieDiary_failedPosters_v1",
  migrationDismissed: "movieDiary_migrationDismissed_v1",
  theme: "movieDiary_theme_v1",
};

const DEFAULT_ACCENT_COLOR = "#6366f1";

// Пресеты ярких неоновых акцентов для быстрого выбора
const NEON_PRESETS = [
  { name: "Индиго", hex: "#6366f1" },
  { name: "Неон Циан", hex: "#06b6d4" },
  { name: "Кибер Розовый", hex: "#ec4899" },
  { name: "Фиолетовый", hex: "#a855f7" },
  { name: "Изумруд", hex: "#10b981" },
  { name: "Кислотный Лайм", hex: "#84cc16" },
  { name: "Янтарь", hex: "#f59e0b" },
  { name: "Неон Оранж", hex: "#f97316" },
  { name: "Алый", hex: "#ef4444" },
  { name: "Электрик Синий", hex: "#3b82f6" },
];

// Порядок смены статусов по одному клику:
// серый -> жёлтый -> голубой -> зелёный -> красный
const STATUS_ORDER = ["none", "plan", "active", "done", "dropped"];

const GLOBAL_STATUS_LABELS = {
  none: "Без статуса",
  plan: "В планах",
  active: "В процессе",
  done: "Завершено",
  dropped: "Брошено",
};

const CATEGORY_CONFIG = {
  movies: {
    icon: "🎬",
    name: "Фильмы",
    countLabel: "фильмов",
    doneLabel: "просмотрено",
    addBtn: "+ Добавить фильм",
    modalAdd: "Добавить фильм",
    modalEdit: "Редактировать фильм",
    titlePlaceholder: "Например: Начало",
    genreLabel: "Жанр",
    genrePlaceholder: "Фантастика",
    statuses: {
      none: "Без статуса",
      plan: "Watchlist",
      active: "Смотрю",
      done: "Просмотрено",
      dropped: "Брошено",
    },
  },
  series: {
    icon: "📺",
    name: "Сериалы",
    countLabel: "сериалов",
    doneLabel: "просмотрено",
    addBtn: "+ Добавить сериал",
    modalAdd: "Добавить сериал",
    modalEdit: "Редактировать сериал",
    titlePlaceholder: "Например: Во все тяжкие",
    genreLabel: "Жанр",
    genrePlaceholder: "Драма",
    statuses: {
      none: "Без статуса",
      plan: "Watchlist",
      active: "Смотрю",
      done: "Просмотрено",
      dropped: "Брошено",
    },
  },
  games: {
    icon: "🎮",
    name: "Игры",
    countLabel: "игр",
    doneLabel: "пройдено",
    addBtn: "+ Добавить игру",
    modalAdd: "Добавить игру",
    modalEdit: "Редактировать игру",
    titlePlaceholder: "Например: Elden Ring",
    genreLabel: "Жанр",
    genrePlaceholder: "RPG",
    statuses: {
      none: "Без статуса",
      plan: "В планах",
      active: "Играю",
      done: "Пройдено",
      dropped: "Брошено",
    },
  },
  books: {
    icon: "📚",
    name: "Книги",
    countLabel: "книг",
    doneLabel: "прочитано",
    addBtn: "+ Добавить книгу",
    modalAdd: "Добавить книгу",
    modalEdit: "Редактировать книгу",
    titlePlaceholder: "Например: Дюна",
    genreLabel: "Жанр / Автор",
    genrePlaceholder: "Фантастика",
    statuses: {
      none: "Без статуса",
      plan: "В планах",
      active: "Читаю",
      done: "Прочитано",
      dropped: "Брошено",
    },
  },
};

const DEFAULT_PROFILE = {
  avatar: "🎬",
  name: "XzashOfficial",
  bio: "Личный каталог фильмов, игр, сериалов и честных оценок",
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
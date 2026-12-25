const STORAGE_KEYS = {
  catalog: "movieDiary_catalog_v2",
  oldMovies: "movieDiary_movies_v1",
  notes: "movieDiary_notes_v1",
  profile: "movieDiary_profile_v1",
  failedPosters: "movieDiary_failedPosters_v1",
};

// Строгий порядок смены статусов по одному клику:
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
};

const DEFAULT_CATALOG = {
  movies: [
    {
      id: "m1",
      title: "Интерстеллар",
      year: 2014,
      genre: "Фантастика",
      rating: 9.5,
      status: "done",
      poster: "",
      review: "Невероятная музыка Ханса Циммера и масштаб, который пробирает до мурашек.",
    },
    {
      id: "m2",
      title: "Начало",
      year: 2010,
      genre: "Фантастика",
      rating: 9,
      status: "done",
      poster: "",
      review: "Отлично собранный сюжет про сны внутри снов, держит в напряжении до титров.",
    },
    {
      id: "m3",
      title: "Одержимость",
      year: 2014,
      genre: "Драма",
      rating: 9,
      status: "done",
      poster: "",
      review: "Фильм про барабанщика, который ощущается напряжённее любого триллера.",
    },
    {
      id: "m4",
      title: "Джентльмены",
      year: 2019,
      genre: "Криминал",
      rating: 8.5,
      status: "done",
      poster: "",
      review: "Стильные диалоги, харизматичные актёры и фирменный ритм Гая Ричи.",
    },
    {
      id: "m5",
      title: "Бегущий по лезвию 2049",
      year: 2017,
      genre: "Фантастика",
      rating: 8.5,
      status: "plan",
      poster: "",
      review: "Хочу пересмотреть в хорошем качестве на большом экране.",
    },
    {
      id: "m6",
      title: "Достать ножи",
      year: 2019,
      genre: "Детектив",
      rating: 8,
      status: "done",
      poster: "",
      review: "Уютный и остроумный детектив с отличным актёрским составом.",
    },
  ],
  series: [
    {
      id: "s1",
      title: "Во все тяжкие",
      year: 2008,
      genre: "Криминал",
      rating: 10,
      status: "done",
      poster: "",
      review: "Эталонная эволюция главного героя от первой серии до финала.",
    },
    {
      id: "s2",
      title: "Аркейн",
      year: 2021,
      genre: "Анимация",
      rating: 9.5,
      status: "done",
      poster: "",
      review: "Каждый кадр можно ставить на обои, а саундтрек просто разрывной.",
    },
    {
      id: "s3",
      title: "Разделение",
      year: 2022,
      genre: "Триллер",
      rating: 0,
      status: "plan",
      poster: "",
      review: "Отложил на ближайшие выходные, все хвалят концепцию.",
    },
    {
      id: "s4",
      title: "Настоящий детектив",
      year: 2014,
      genre: "Детектив",
      rating: 9,
      status: "done",
      poster: "",
      review: "Первый сезон — абсолютный шедевр атмосферы и диалогов.",
    },
  ],
  games: [
    {
      id: "g1",
      title: "The Witcher 3: Wild Hunt",
      year: 2015,
      genre: "RPG",
      rating: 9.5,
      status: "done",
      poster: "",
      review: "Побочные квесты прописаны лучше, чем основные сюжеты во многих других играх.",
    },
    {
      id: "g2",
      title: "Red Dead Redemption 2",
      year: 2018,
      genre: "Экшен",
      rating: 9.5,
      status: "done",
      poster: "",
      review: "Невероятно живой мир и одна из лучших историй в индустрии.",
    },
    {
      id: "g3",
      title: "Cyberpunk 2077",
      year: 2020,
      genre: "RPG",
      rating: 8.5,
      status: "plan",
      poster: "",
      review: "Ждёт полного прохождения вместе с дополнением Phantom Liberty.",
    },
    {
      id: "g4",
      title: "Hollow Knight",
      year: 2017,
      genre: "Метроидвания",
      rating: 7.5,
      status: "dropped",
      poster: "",
      review: "Очень красивый визуал, но пока отложил на одном из сложных боссов.",
    },
  ],
  books: [
    {
      id: "b1",
      title: "Дюна",
      year: 1965,
      genre: "Фантастика",
      rating: 9,
      status: "done",
      poster: "",
      review: "Глубокая вселенная, политика, философия и атмосфера пустыни.",
    },
    {
      id: "b2",
      title: "1984",
      year: 1949,
      genre: "Антиутопия",
      rating: 9,
      status: "done",
      poster: "",
      review: "Мрачная классика, которая цепляет и остаётся в голове надолго.",
    },
    {
      id: "b3",
      title: "Задача трёх тел",
      year: 2008,
      genre: "Научная фантастика",
      rating: 0,
      status: "plan",
      poster: "",
      review: "В списке на чтение — интересно сравнить с экранизацией.",
    },
  ],
};

const DEFAULT_NOTES = [
  {
    id: "n1",
    title: "Марафон на выходные",
    tag: "Планы",
    content: "Пересмотреть Бегущего по лезвию 2049 и начать первый сезон Разделения.",
    date: "25.12.2026",
  },
  {
    id: "n2",
    title: "Идеи для сайта",
    tag: "Разработка",
    content: "1. Проверить автопостеры и статусы.\n2. Позже подключить облачную базу и вход по паролю.",
    date: "25.12.2026",
  },
];

function cloneDefaultCatalog() {
  return JSON.parse(JSON.stringify(DEFAULT_CATALOG));
}

function loadCatalog() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.catalog);
    if (saved) {
      const parsed = JSON.parse(saved);
      const base = cloneDefaultCatalog();
      return {
        movies: Array.isArray(parsed.movies) ? parsed.movies : base.movies,
        series: Array.isArray(parsed.series) ? parsed.series : base.series,
        games: Array.isArray(parsed.games) ? parsed.games : base.games,
        books: Array.isArray(parsed.books) ? parsed.books : base.books,
      };
    }

    // Перенос старых фильмов из v1 (оставим до переезда на Supabase)
    const oldMovies = localStorage.getItem(STORAGE_KEYS.oldMovies);
    const base = cloneDefaultCatalog();
    if (oldMovies) {
      const parsedOld = JSON.parse(oldMovies);
      if (Array.isArray(parsedOld) && parsedOld.length) {
        base.movies = parsedOld.map((m) => ({
          ...m,
          status: m.status || "done",
          poster: m.poster || "",
        }));
      }
    }
    return base;
  } catch {
    return cloneDefaultCatalog();
  }
}

function saveCatalog(catalog) {
  localStorage.setItem(STORAGE_KEYS.catalog, JSON.stringify(catalog));
}

function loadNotes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.notes);
    return saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(DEFAULT_NOTES));
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_NOTES));
  }
}

function saveNotes(notes) {
  localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
}

function loadProfile() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.profile);
    return saved ? JSON.parse(saved) : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

function saveProfile(profile) {
  localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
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
const STORAGE_KEYS = {
  movies: "movieDiary_movies_v1",
  profile: "movieDiary_profile_v1",
};

const DEFAULT_PROFILE = {
  avatar: "🎬",
  name: "XzashOfficial",
  bio: "Личный каталог просмотренных фильмов и честных оценок",
};

const DEFAULT_MOVIES = [
  {
    id: "m1",
    title: "Интерстеллар",
    year: 2014,
    genre: "Фантастика",
    rating: 9.5,
    review: "Невероятная музыка Ханса Циммера и масштаб, который пробирает до мурашек.",
  },
  {
    id: "m2",
    title: "Начало",
    year: 2010,
    genre: "Фантастика",
    rating: 9,
    review: "Отлично собранный сюжет про сны внутри снов, держит в напряжении до титров.",
  },
  {
    id: "m3",
    title: "Одержимость",
    year: 2014,
    genre: "Драма",
    rating: 9,
    review: "Фильм про барабанщика, который ощущается напряжённее любого триллера.",
  },
  {
    id: "m4",
    title: "Джентльмены",
    year: 2019,
    genre: "Криминал",
    rating: 8.5,
    review: "Стильные диалоги, харизматичные актёры и фирменный ритм Гая Ричи.",
  },
  {
    id: "m5",
    title: "Бегущий по лезвию 2049",
    year: 2017,
    genre: "Фантастика",
    rating: 8.5,
    review: "Гипнотический визуал и атмосфера, которую хочется пересматривать на большом экране.",
  },
  {
    id: "m6",
    title: "Достать ножи",
    year: 2019,
    genre: "Детектив",
    rating: 8,
    review: "Уютный и остроумный детектив с отличным актёрским составом.",
  },
];

function loadMovies() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.movies);
    return saved ? JSON.parse(saved) : [...DEFAULT_MOVIES];
  } catch {
    return [...DEFAULT_MOVIES];
  }
}

function saveMovies(movies) {
  localStorage.setItem(STORAGE_KEYS.movies, JSON.stringify(movies));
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
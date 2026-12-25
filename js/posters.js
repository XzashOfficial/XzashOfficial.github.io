// Live media search + poster lookup using keyless public APIs

function hasCyrillic(text) {
  return /[а-яё]/i.test(text);
}

async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// JSONP helper for Apple iTunes Search API (bypasses browser CORS reliably)
function fetchJsonp(url, timeoutMs = 7000) {
  return new Promise((resolve) => {
    const cbName = `__jsonp_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement("script");
    let finished = false;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      delete window[cbName];
      script.remove();
    };

    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);

    window[cbName] = (data) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      resolve(null);
    };

    const sep = url.includes("?") ? "&" : "?";
    script.src = `${url}${sep}callback=${cbName}`;
    document.head.appendChild(script);
  });
}

// --- 1. MOVIES (Apple iTunes Search API via JSONP) ---
async function searchItunesMovies(query) {
  const country = hasCyrillic(query) ? "kz" : "us";
  const url =
    `https://itunes.apple.com/search?term=${encodeURIComponent(query)}` +
    `&media=movie&entity=movie&country=${country}&limit=8`;

  const data = await fetchJsonp(url);
  if (!data?.results?.length) return [];

  return data.results
    .filter((item) => item.trackName)
    .map((item) => {
      const year = item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : "";
      const genre = item.primaryGenreName || "";
      const thumb = item.artworkUrl100 || "";
      const poster = thumb ? thumb.replace("100x100bb", "600x900bb") : "";
      return {
        title: item.trackName,
        year: Number.isFinite(year) && year > 1880 ? year : "",
        genre,
        poster,
        thumb,
        subtitle: [year, genre].filter(Boolean).join(" · "),
      };
    });
}

// --- 2. TV SHOWS (TVmaze API) ---
async function searchTvmazeShows(query) {
  const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`;
  const data = await fetchJsonSafe(url);
  if (!Array.isArray(data) || !data.length) return [];

  return data
    .slice(0, 8)
    .filter((entry) => entry.show?.name)
    .map((entry) => {
      const show = entry.show;
      const year = show.premiered ? Number(show.premiered.slice(0, 4)) : "";
      const genre = Array.isArray(show.genres) && show.genres.length ? show.genres[0] : "";
      const thumb = show.image?.medium || show.image?.original || "";
      const poster = show.image?.original || show.image?.medium || "";
      return {
        title: show.name,
        year: Number.isFinite(year) && year > 1900 ? year : "",
        genre,
        poster,
        thumb,
        subtitle: [year, genre].filter(Boolean).join(" · "),
      };
    });
}

// --- 3. GAMES (CheapShark + Steam HD covers) ---
async function searchGames(query) {
  const url = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(query)}&limit=8`;
  const data = await fetchJsonSafe(url);
  if (!Array.isArray(data) || !data.length) return [];

  return data
    .filter((g) => g.external)
    .map((g) => {
      const steamCover = g.steamAppID
        ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.steamAppID}/library_600x900.jpg`
        : "";
      const fallbackThumb = g.thumb || "";
      return {
        title: g.external,
        year: "",
        genre: "",
        poster: steamCover || fallbackThumb,
        thumb: fallbackThumb || steamCover,
        subtitle: g.steamAppID ? "Steam · PC" : "PC Game",
      };
    });
}

// --- 4. BOOKS (Open Library API) ---
async function searchBooks(query) {
  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}` +
    `&limit=8&fields=title,first_publish_year,author_name,cover_i`;
  const data = await fetchJsonSafe(url);
  if (!data?.docs?.length) return [];

  return data.docs
    .filter((doc) => doc.title)
    .map((doc) => {
      const year = doc.first_publish_year || "";
      const author = Array.isArray(doc.author_name) && doc.author_name.length ? doc.author_name[0] : "";
      const thumb = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "";
      const poster = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : "";
      return {
        title: doc.title,
        year,
        genre: author,
        poster,
        thumb,
        subtitle: [year, author].filter(Boolean).join(" · "),
      };
    });
}

// --- FALLBACK: Wikipedia API (for Russian titles, console exclusives, rare items) ---
async function searchWikipediaFallback(category, query) {
  const lang = hasCyrillic(query) ? "ru" : "en";
  const hints = {
    movies: lang === "ru" ? "фильм" : "film",
    series: lang === "ru" ? "сериал" : "TV series",
    games: lang === "ru" ? "игра" : "video game",
    books: lang === "ru" ? "книга" : "novel",
  };
  const searchTerm = `${query} ${hints[category] || ""}`.trim();
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchTerm)}&gsrlimit=6` +
    `&prop=pageimages|description&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return [];

  return Object.values(pages)
    .sort((a, b) => (a.index || 99) - (b.index || 99))
    .map((page) => {
      const desc = page.description || "";
      const yearMatch = desc.match(/\b(19|20)\d{2}\b/);
      const cleanTitle = page.title.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const img = page.thumbnail?.source || "";
      return {
        title: cleanTitle,
        year: yearMatch ? Number(yearMatch[0]) : "",
        genre: "",
        poster: img,
        thumb: img,
        subtitle: desc || "Wikipedia",
      };
    });
}

// Main live search entry point used by the Add/Edit modal
async function searchMediaOnline(category, query) {
  const clean = String(query || "").trim();
  if (clean.length < 2) return [];

  let results = [];
  if (category === "movies") {
    results = await searchItunesMovies(clean);
  } else if (category === "series") {
    results = await searchTvmazeShows(clean);
  } else if (category === "games") {
    results = await searchGames(clean);
  } else if (category === "books") {
    results = await searchBooks(clean);
  }

  if (!results.length) {
    results = await searchWikipediaFallback(category, clean);
  }

  return results;
}

// Single-poster auto-fetch (kept for background hydration of older entries)
async function findPosterOnline(category, title) {
  const results = await searchMediaOnline(category, title);
  const withPoster = results.find((item) => item.poster);
  return withPoster ? withPoster.poster : "";
}
// Paste your free OMDb API key from https://www.omdbapi.com/apikey.aspx
// Enables real IMDb ratings, vote counts, plots, years, and genres for Movies & TV Shows
const OMDB_API_KEY = "e95d2f75";

function hasCyrillic(text) {
  return /[а-яё]/i.test(text);
}

function stripHtmlTags(html) {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanText(text, maxLen = 500) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean || clean === "N/A") return "";
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).replace(/\s+\S*$/, "")}…`;
}

function parseYear(val) {
  const match = String(val || "").match(/\b(18|19|20)\d{2}\b/);
  return match ? Number(match[0]) : "";
}

function parseIntSafe(val) {
  const num = parseInt(String(val || "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(num) ? num : 0;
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

// JSONP helper for Apple iTunes Search API (reliable keyless fallback for Movies)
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

// --- IMDb via OMDb API (Movies & TV Shows) ---
async function searchOmdb(query, type) {
  if (!OMDB_API_KEY) return [];
  const url =
    `https://www.omdbapi.com/?apikey=${encodeURIComponent(OMDB_API_KEY)}` +
    `&s=${encodeURIComponent(query)}&type=${type}`;

  const data = await fetchJsonSafe(url);
  if (!data || data.Response !== "True" || !Array.isArray(data.Search)) return [];

  return data.Search.slice(0, 8).map((item) => {
    const poster = item.Poster && item.Poster !== "N/A" ? item.Poster : "";
    const year = parseYear(item.Year);
    return {
      provider: "omdb",
      imdbId: item.imdbID,
      title: item.Title,
      year,
      genre: "",
      poster,
      thumb: poster,
      description: "",
      extRating: "",
      extVotes: 0,
      extSource: "IMDb",
      subtitle: [item.Year, "IMDb"].filter(Boolean).join(" · "),
    };
  });
}

async function fetchOmdbDetails(imdbId) {
  if (!OMDB_API_KEY || !imdbId) return null;
  const url =
    `https://www.omdbapi.com/?apikey=${encodeURIComponent(OMDB_API_KEY)}` +
    `&i=${encodeURIComponent(imdbId)}&plot=short`;

  const data = await fetchJsonSafe(url);
  if (!data || data.Response !== "True") return null;

  const rating =
    data.imdbRating && data.imdbRating !== "N/A" ? `${data.imdbRating}/10` : "";
  const votes = parseIntSafe(data.imdbVotes);
  const poster = data.Poster && data.Poster !== "N/A" ? data.Poster : "";

  return {
    title: data.Title || "",
    year: parseYear(data.Year),
    genre: data.Genre && data.Genre !== "N/A" ? data.Genre : "",
    poster,
    description: cleanText(data.Plot, 500),
    extRating: rating,
    extVotes: votes,
    extSource: rating ? "IMDb" : "",
  };
}

// Free open-source IMDb ratings proxy by IMDb ID (used when OMDb key isn't set)
async function fetchImdbRatingById(imdbId) {
  if (!imdbId) return null;
  const data = await fetchJsonSafe(
    `https://api.agregarr.org/api/ratings?id=${encodeURIComponent(imdbId)}`
  );
  const hit = Array.isArray(data) ? data[0] : null;
  if (!hit || !hit.rating) return null;
  return {
    extRating: `${Number(hit.rating).toFixed(1)}/10`,
    extVotes: Number(hit.votes) || 0,
    extSource: "IMDb",
  };
}

// --- MOVIES fallback (Apple iTunes via JSONP) ---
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
      const year = parseYear(item.releaseDate);
      const genre = item.primaryGenreName || "";
      const thumb = item.artworkUrl100 || "";
      const poster = thumb ? thumb.replace("100x100bb", "600x900bb") : "";
      const description = cleanText(item.longDescription || item.shortDescription || "", 500);
      return {
        provider: "itunes",
        title: item.trackName,
        year,
        genre,
        poster,
        thumb,
        description,
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: [year, genre].filter(Boolean).join(" · "),
      };
    });
}

// --- TV SHOWS (TVmaze API — keyless, has rating, genres, synopsis, IMDb ID) ---
async function searchTvmazeShows(query) {
  const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`;
  const data = await fetchJsonSafe(url);
  if (!Array.isArray(data) || !data.length) return [];

  return data
    .slice(0, 8)
    .filter((entry) => entry.show?.name)
    .map((entry) => {
      const show = entry.show;
      const year = parseYear(show.premiered);
      const genre = Array.isArray(show.genres) && show.genres.length ? show.genres.join(", ") : "";
      const thumb = show.image?.medium || show.image?.original || "";
      const poster = show.image?.original || show.image?.medium || "";
      const rating = show.rating?.average ? `${show.rating.average}/10` : "";
      const description = cleanText(stripHtmlTags(show.summary), 500);
      return {
        provider: "tvmaze",
        imdbId: show.externals?.imdb || "",
        title: show.name,
        year,
        genre,
        poster,
        thumb,
        description,
        extRating: rating,
        extVotes: 0,
        extSource: rating ? "TVmaze" : "",
        subtitle: [year, genre, rating ? `★ ${rating}` : ""].filter(Boolean).join(" · "),
      };
    });
}

// --- GAMES (CheapShark Deals API: Steam rating %, Steam review count, release year, HD cover) ---
async function searchGames(query) {
  const dealsUrl =
    `https://www.cheapshark.com/api/1.0/deals?title=${encodeURIComponent(query)}` +
    `&pageSize=25&sortBy=Reviews`;
  const deals = await fetchJsonSafe(dealsUrl);

  if (Array.isArray(deals) && deals.length) {
    const byGame = new Map();
    deals.forEach((d) => {
      if (!d.title) return;
      const key = d.gameID || d.title.toLowerCase();
      const prev = byGame.get(key);
      const votes = Number(d.steamRatingCount) || 0;
      const prevVotes = prev ? Number(prev.steamRatingCount) || 0 : -1;
      if (!prev || votes > prevVotes || (!prev.steamAppID && d.steamAppID)) {
        byGame.set(key, d);
      }
    });

    const unique = [...byGame.values()].slice(0, 8);
    return unique.map((d) => {
      const steamCover = d.steamAppID
        ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${d.steamAppID}/library_600x900.jpg`
        : "";
      const fallbackThumb = d.thumb || "";
      const releaseTs = Number(d.releaseDate) || 0;
      const year = releaseTs > 0 ? new Date(releaseTs * 1000).getUTCFullYear() : "";
      const steamPct = Number(d.steamRatingPercent) || 0;
      const steamVotes = Number(d.steamRatingCount) || 0;
      const metaScore = Number(d.metacriticScore) || 0;

      let extRating = "";
      let extVotes = 0;
      let extSource = "";
      if (steamPct > 0) {
        extRating = `${steamPct}%`;
        extVotes = steamVotes;
        extSource = "Steam";
      } else if (metaScore > 0) {
        extRating = `${metaScore}/100`;
        extSource = "Metacritic";
      }

      return {
        provider: "cheapshark",
        title: d.title,
        year,
        genre: "",
        poster: steamCover || fallbackThumb,
        thumb: fallbackThumb || steamCover,
        description: "",
        extRating,
        extVotes,
        extSource,
        subtitle: [
          year,
          extRating ? `★ ${extRating}` : "",
          steamVotes ? `${steamVotes.toLocaleString("en-US")} reviews` : "",
        ]
          .filter(Boolean)
          .join(" · "),
      };
    });
  }

  // Fallback to /games endpoint if /deals returns nothing
  const gamesUrl = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(query)}&limit=8`;
  const games = await fetchJsonSafe(gamesUrl);
  if (!Array.isArray(games) || !games.length) return [];

  return games
    .filter((g) => g.external)
    .map((g) => {
      const steamCover = g.steamAppID
        ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.steamAppID}/library_600x900.jpg`
        : "";
      return {
        provider: "cheapshark",
        title: g.external,
        year: "",
        genre: "",
        poster: steamCover || g.thumb || "",
        thumb: g.thumb || steamCover || "",
        description: "",
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: g.steamAppID ? "Steam · PC" : "PC Game",
      };
    });
}

// --- BOOKS (Open Library Search + Works API for description, rating & vote count) ---
async function searchBooks(query) {
  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}` +
    `&limit=8&fields=key,title,first_publish_year,author_name,subject,cover_i,ratings_average,ratings_count`;
  const data = await fetchJsonSafe(url);
  if (!data?.docs?.length) return [];

  return data.docs
    .filter((doc) => doc.title)
    .map((doc) => {
      const year = doc.first_publish_year || "";
      const author =
        Array.isArray(doc.author_name) && doc.author_name.length ? doc.author_name[0] : "";
      const thumb = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : "";
      const poster = doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : "";
      const avg = Number(doc.ratings_average) || 0;
      const votes = Number(doc.ratings_count) || 0;
      const extRating = avg > 0 ? `${avg.toFixed(1)}/5` : "";
      return {
        provider: "openlibrary",
        workKey: doc.key || "",
        title: doc.title,
        year,
        genre: author,
        poster,
        thumb,
        description: "",
        extRating,
        extVotes: votes,
        extSource: extRating ? "Open Library" : "",
        subtitle: [year, author, extRating ? `★ ${extRating}` : ""].filter(Boolean).join(" · "),
      };
    });
}

async function fetchOpenLibraryDetails(workKey) {
  if (!workKey) return null;
  const data = await fetchJsonSafe(`https://openlibrary.org${workKey}.json`);
  if (!data) return null;

  const rawDesc =
    typeof data.description === "string"
      ? data.description
      : data.description?.value || "";

  return {
    description: cleanText(rawDesc, 500),
  };
}

// --- Wikipedia summary helper (enriches Games description/genre & serves as universal fallback) ---
async function fetchWikiSummary(query, hint = "") {
  const lang = hasCyrillic(query) ? "ru" : "en";
  const searchTerm = `${query} ${hint}`.trim();
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchTerm)}&gsrlimit=2` +
    `&prop=extracts|description|pageimages&exintro=1&explaintext=1&exsentences=3` +
    `&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return null;

  const first = Object.values(pages).sort((a, b) => (a.index || 99) - (b.index || 99))[0];
  if (!first) return null;

  const shortDesc = first.description || "";
  const extract = cleanText(first.extract || "", 450);
  const year = parseYear(shortDesc) || parseYear(extract);

  // Extract a clean genre label for games from Wikipedia's short description (e.g. "2022 action role-playing game")
  let genre = "";
  if (hint === "video game" && shortDesc) {
    const cleaned = shortDesc
      .replace(/\b(19|20)\d{2}\b/g, "")
      .replace(/\bvideo game\b/gi, "")
      .replace(/\bgame\b/gi, "")
      .trim();
    if (cleaned && cleaned.length <= 36) {
      genre = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
  }

  return {
    year,
    genre,
    description: extract,
    poster: first.thumbnail?.source || "",
  };
}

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
    `&prop=pageimages|description|extracts&exintro=1&explaintext=1&exsentences=3` +
    `&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return [];

  return Object.values(pages)
    .sort((a, b) => (a.index || 99) - (b.index || 99))
    .map((page) => {
      const desc = page.description || "";
      const cleanTitle = page.title.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const img = page.thumbnail?.source || "";
      return {
        provider: "wiki",
        title: cleanTitle,
        year: parseYear(desc),
        genre: "",
        poster: img,
        thumb: img,
        description: cleanText(page.extract || "", 450),
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: desc || "Wikipedia",
      };
    });
}

// Main live search used by Quick Search dropdown
async function searchMediaOnline(category, query) {
  const clean = String(query || "").trim();
  if (clean.length < 2) return [];

  let results = [];

  if (category === "movies") {
    if (OMDB_API_KEY) results = await searchOmdb(clean, "movie");
    if (!results.length) results = await searchItunesMovies(clean);
  } else if (category === "series") {
    if (OMDB_API_KEY) results = await searchOmdb(clean, "series");
    if (!results.length) results = await searchTvmazeShows(clean);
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

// Fetches rich details (rating, votes, plot/description, genre) right after user picks an item
async function fetchMediaDetails(category, picked) {
  if (!picked) return {};

  // 1. OMDb (IMDb full record: rating, votes, plot, genres, year)
  if (picked.provider === "omdb" && picked.imdbId) {
    const details = await fetchOmdbDetails(picked.imdbId);
    return details || {};
  }

  // 2. TVmaze: try upgrading to real IMDb rating/votes via imdbId if available
  if (picked.provider === "tvmaze" && picked.imdbId) {
    if (OMDB_API_KEY) {
      const omdb = await fetchOmdbDetails(picked.imdbId);
      if (omdb) return omdb;
    }
    const imdb = await fetchImdbRatingById(picked.imdbId);
    if (imdb) return imdb;
  }

  // 3. Games: enrich with description & genre from Wikipedia
  if (category === "games" && !picked.description) {
    const wiki = await fetchWikiSummary(picked.title, "video game");
    if (wiki) {
      return {
        year: picked.year || wiki.year,
        genre: picked.genre || wiki.genre,
        description: wiki.description,
      };
    }
  }

  // 4. Books: fetch synopsis from Open Library Works API
  if (picked.provider === "openlibrary" && picked.workKey) {
    const details = await fetchOpenLibraryDetails(picked.workKey);
    return details || {};
  }

  return {};
}

// Single-poster auto-fetch for background hydration of older cards
async function findPosterOnline(category, title) {
  const results = await searchMediaOnline(category, title);
  const withPoster = results.find((item) => item.poster);
  return withPoster ? withPoster.poster : "";
}
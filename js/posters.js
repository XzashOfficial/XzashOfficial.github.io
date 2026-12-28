// Optional: paste your free OMDb API key from https://www.omdbapi.com/apikey.aspx
// Even without a key, Movies & TV Shows now pull Year, Genres, Overview, and real IMDb ratings/votes via Wikidata + Agregarr!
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

function cleanText(text, maxLen = 700) {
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

function capitalize(str) {
  const s = String(str || "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

// Smart fallback genre detector from Wikipedia summary text
function detectGenresFromText(text) {
  const src = String(text || "").toLowerCase();
  if (!src) return "";

  const rules = [
    ["Sci-Fi", /\b(science fiction|sci-fi|space opera|cyberpunk|dystopian)\b/],
    ["Action", /\baction\b/],
    ["Adventure", /\badventure\b/],
    ["Drama", /\bdrama\b/],
    ["Comedy", /\b(comedy|comedic|satire)\b/],
    ["Thriller", /\bthriller\b/],
    ["Horror", /\bhorror\b/],
    ["Crime", /\b(crime|gangster|neo-noir|heist)\b/],
    ["Fantasy", /\bfantasy\b/],
    ["Animation", /\b(animated|animation|anime)\b/],
    ["Mystery", /\b(mystery|detective)\b/],
    ["Romance", /\b(romance|romantic)\b/],
    ["Biography", /\b(biographical|biopic|biography)\b/],
    ["Documentary", /\bdocumentary\b/],
    ["War", /\bwar film\b/],
    ["Western", /\bwestern\b/],
    ["Musical", /\bmusical\b/],
    ["Superhero", /\bsuperhero\b/],
    ["RPG", /\b(role-playing|rpg)\b/],
    ["Shooter", /\b(first-person shooter|third-person shooter|shooter)\b/],
    ["Platformer", /\b(platformer|platform game|metroidvania)\b/],
    ["Strategy", /\bstrategy\b/],
  ];

  const found = [];
  for (const [label, regex] of rules) {
    if (regex.test(src)) found.push(label);
    if (found.length >= 3) break;
  }
  return found.join(", ");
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

// JSONP helper for Apple iTunes Search API (short timeout so fallback stays snappy)
function fetchJsonp(url, timeoutMs = 3200) {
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

// --- IMDb Ratings API (keyless, official IMDb dataset: rating + vote count) ---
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

// --- Wikidata metadata resolver (keyless, CORS-safe: IMDb ID, exact year, exact genres) ---
async function fetchWikidataMetadata(qid) {
  if (!qid) return null;
  const entityUrl =
    `https://www.wikidata.org/w/api.php?action=wbgetentities` +
    `&ids=${encodeURIComponent(qid)}&props=claims&format=json&origin=*`;

  const data = await fetchJsonSafe(entityUrl);
  const claims = data?.entities?.[qid]?.claims;
  if (!claims) return null;

  const imdbId = claims.P345?.[0]?.mainsnak?.datavalue?.value || "";

  let year = "";
  const pubTime = claims.P577?.[0]?.mainsnak?.datavalue?.value?.time || "";
  if (pubTime) {
    year = parseYear(pubTime);
  }

  let genre = "";
  const genreIds = (claims.P136 || [])
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter(Boolean)
    .slice(0, 3);

  if (genreIds.length) {
    const labelsUrl =
      `https://www.wikidata.org/w/api.php?action=wbgetentities` +
      `&ids=${encodeURIComponent(genreIds.join("|"))}&props=labels&languages=en&format=json&origin=*`;
    const labelsData = await fetchJsonSafe(labelsUrl);
    if (labelsData?.entities) {
      const names = genreIds
        .map((id) => labelsData.entities[id]?.labels?.en?.value || "")
        .filter(Boolean)
        .map((label) =>
          label
            .replace(/\b(film|video game|novel|television series)\b/gi, "")
            .trim()
        )
        .filter(Boolean)
        .map(capitalize);

      genre = [...new Set(names)].slice(0, 3).join(", ");
    }
  }

  return { imdbId, year, genre };
}

// --- OMDb API (optional, if OMDB_API_KEY is set) ---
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
    `&i=${encodeURIComponent(imdbId)}&plot=full`;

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
    description: cleanText(data.Plot, 700),
    extRating: rating,
    extVotes: votes,
    extSource: rating ? "IMDb" : "",
  };
}

// --- MOVIES: Apple iTunes Search API (via JSONP) ---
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
      const description = cleanText(item.longDescription || item.shortDescription || "", 700);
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

// --- TV SHOWS: TVmaze API ---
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
      const description = cleanText(stripHtmlTags(show.summary), 700);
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

// --- GAMES: CheapShark Deals API (Steam rating %, reviews, year, Steam HD cover) ---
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

    return [...byGame.values()].slice(0, 8).map((d) => {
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

// --- BOOKS: Open Library API ---
async function searchBooks(query) {
  const url =
    `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}` +
    `&limit=8&fields=key,title,first_publish_year,author_name,cover_i,ratings_average,ratings_count`;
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
    description: cleanText(rawDesc, 700),
  };
}

// --- MUSIC TRACKS: Apple iTunes (JSONP) + Deezer (JSONP fallback) ---
function formatTrackDuration(seconds) {
  const sec = Math.round(Number(seconds) || 0);
  if (!sec || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

async function searchItunesTracks(query) {
  const country = hasCyrillic(query) ? "kz" : "us";
  const url =
    `https://itunes.apple.com/search?term=${encodeURIComponent(query)}` +
    `&media=music&entity=song&country=${country}&limit=8`;

  const data = await fetchJsonp(url, 3800);
  if (!data?.results?.length) return [];

  return data.results
    .filter((item) => item.trackName)
    .map((item) => {
      const year = parseYear(item.releaseDate);
      const genre = item.primaryGenreName || "";
      const artist = item.artistName || "";
      const album = item.collectionName || "";
      const thumb = item.artworkUrl100 || "";
      const poster = thumb ? thumb.replace("100x100bb", "600x600bb") : "";
      const duration = item.trackTimeMillis ? formatTrackDuration(item.trackTimeMillis / 1000) : "";

      return {
        provider: "itunes_music",
        title: item.trackName,
        artist,
        album,
        year,
        genre,
        poster,
        thumb,
        previewUrl: item.previewUrl || "",
        duration,
        description: "",
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: [artist, year, album].filter(Boolean).join(" · "),
      };
    });
}

async function searchDeezerTracks(query) {
  const url =
    `https://api.deezer.com/search/track?q=${encodeURIComponent(query)}&limit=8&output=jsonp`;
  const data = await fetchJsonp(url, 4200);
  if (!data?.data?.length) return [];

  return data.data
    .filter((item) => item.title)
    .map((item) => {
      const artist = item.artist?.name || "";
      const album = item.album?.title || "";
      const thumb = item.album?.cover_medium || item.album?.cover || "";
      const poster = item.album?.cover_big || item.album?.cover_xl || thumb;
      const duration = formatTrackDuration(item.duration);

      return {
        provider: "deezer",
        albumId: item.album?.id || null,
        title: item.title,
        artist,
        album,
        year: "",
        genre: "",
        poster,
        thumb,
        previewUrl: item.preview || "",
        duration,
        description: "",
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: [artist, album, duration].filter(Boolean).join(" · "),
      };
    });
}

async function fetchDeezerAlbumDetails(albumId) {
  if (!albumId) return null;
  const data = await fetchJsonp(
    `https://api.deezer.com/album/${encodeURIComponent(albumId)}?output=jsonp`,
    3500
  );
  if (!data || data.error) return null;

  const year = parseYear(data.release_date);
  const genre = data.genres?.data?.[0]?.name || "";
  return { year, genre };
}

// --- Wikipedia search & lookup (strict category filtering + Wikidata/IMDb enrichment) ---
function scoreWikiPageForCategory(category, page) {
  const title = (page.title || "").toLowerCase();
  const desc = (page.description || "").toLowerCase();
  const intro = (page.extract || "").slice(0, 240).toLowerCase();

  if (/disambiguation|значения/i.test(desc) || /\(disambiguation\)/i.test(title)) {
    return -1000;
  }

  if (category === "games") {
    const mentionsGame =
      /\b(video game|action role-playing|role-playing game|platform game|shooter game|strategy game|survival horror|metroidvania|developed by|published by)\b|видеоигра|компьютерная игра/i.test(
        `${desc} ${intro}`
      );
    const mentionsNonGame =
      /\b(film|movie|television series|tv series|animated series|soundtrack|album|novel|manga|comic book)\b|фильм|сериал|саундтрек|альбом/i.test(
        `${title} ${desc}`
      );
    if (mentionsNonGame && !mentionsGame) return -500;
    if (mentionsGame) return 100 - (page.index || 0);
  }

  if (category === "movies") {
    const mentionsFilm = /\b(film|movie)\b|фильм/i.test(`${title} ${desc} ${intro}`);
    const mentionsNonFilm =
      /\b(video game|television series|tv series|soundtrack|album|novel)\b|видеоигра|сериал|саундтрек|роман/i.test(
        `${title} ${desc}`
      );
    if (mentionsNonFilm && !mentionsFilm) return -500;
    if (mentionsFilm) return 100 - (page.index || 0);
  }

  if (category === "series") {
    const mentionsSeries =
      /\b(television series|tv series|miniseries|animated series)\b|сериал/i.test(
        `${title} ${desc} ${intro}`
      );
    const mentionsNonSeries = /\b(film|video game|novel|album)\b|фильм|видеоигра/i.test(
      `${title} ${desc}`
    );
    if (mentionsNonSeries && !mentionsSeries) return -500;
    if (mentionsSeries) return 100 - (page.index || 0);
  }

  if (category === "music") {
    const mentionsSong =
      /\b(song|single|track|ballad|composition|recorded by)\b|песня|сингл|композиция/i.test(
        `${title} ${desc} ${intro}`
      );
    const mentionsNonSong = /\b(film|video game|television series|novel)\b|фильм|видеоигра/i.test(
      `${title} ${desc}`
    );
    if (mentionsNonSong && !mentionsSong) return -500;
    if (mentionsSong) return 100 - (page.index || 0);
  }

  return 10 - (page.index || 0);
}

async function fetchWikiPage(query, category = "movies", customHint = "") {
  const lang = hasCyrillic(query) ? "ru" : "en";
  const defaultHints = {
    movies: lang === "ru" ? "фильм" : "film",
    series: lang === "ru" ? "сериал" : "TV series",
    games: lang === "ru" ? "игра" : "video game",
    books: lang === "ru" ? "книга" : "novel",
    music: lang === "ru" ? "песня" : "song",
  };
  const hint = customHint || defaultHints[category] || "";
  const searchTerm = `${query} ${hint}`.trim();
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchTerm)}&gsrlimit=6` +
    `&prop=extracts|description|pageimages|pageprops&ppprop=wikibase_item` +
    `&exintro=1&explaintext=1&exsentences=4&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return null;

  const ranked = Object.values(pages)
    .map((page) => ({ page, score: scoreWikiPageForCategory(category, page) }))
    .filter((entry) => entry.score > -400)
    .sort((a, b) => b.score - a.score);

  const first = ranked[0]?.page;
  if (!first) return null;

  const shortDesc = first.description || "";
  const extract = cleanText(first.extract || "", 700);
  const year = parseYear(first.title) || parseYear(shortDesc) || parseYear(extract);
  const genre = detectGenresFromText(`${shortDesc} ${extract}`);

  return {
    qid: first.pageprops?.wikibase_item || "",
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
    music: lang === "ru" ? "песня" : "song",
  };
  const searchTerm = `${query} ${hints[category] || ""}`.trim();
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchTerm)}&gsrlimit=10` +
    `&prop=pageimages|description|extracts|pageprops&ppprop=wikibase_item` +
    `&exintro=1&explaintext=1&exsentences=4&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return [];

  return Object.values(pages)
    .map((page) => ({ page, score: scoreWikiPageForCategory(category, page) }))
    .filter((entry) => entry.score > -400)
    .sort((a, b) => b.score - a.score)
    .slice(0, 7)
    .map(({ page }) => {
      const desc = page.description || "";
      const extract = cleanText(page.extract || "", 700);
      const year = parseYear(page.title) || parseYear(desc) || parseYear(extract);
      const genre = detectGenresFromText(`${desc} ${extract}`);
      const cleanTitle = page.title.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const img = page.thumbnail?.source || "";
      return {
        provider: "wiki",
        qid: page.pageprops?.wikibase_item || "",
        title: cleanTitle,
        year,
        genre,
        poster: img,
        thumb: img,
        description: extract,
        extRating: "",
        extVotes: 0,
        extSource: "",
        subtitle: [year, genre || desc || "Wikipedia"].filter(Boolean).join(" · "),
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
  } else if (category === "music") {
    results = await searchItunesTracks(clean);
    if (!results.length) results = await searchDeezerTracks(clean);
  }

  if (!results.length) {
    results = await searchWikipediaFallback(category, clean);
  }

  return results;
}

// Enriches picked item with exact Year, Genre, Overview, and ratings/votes
async function fetchMediaDetails(category, picked) {
  if (!picked) return {};

  if (category === "music") {
    const merged = {};

    // Fill Year & Genre for Deezer tracks from album endpoint
    if (picked.provider === "deezer" && picked.albumId) {
      const albumMeta = await fetchDeezerAlbumDetails(picked.albumId);
      if (albumMeta?.year) merged.year = albumMeta.year;
      if (albumMeta?.genre) merged.genre = albumMeta.genre;
    }

    // Try fetching a short Wikipedia background summary for the song
    const wikiQuery = [picked.title, picked.artist].filter(Boolean).join(" ");
    const wiki = await fetchWikiPage(wikiQuery, "music");
    if (wiki?.description) {
      const titleWord = (picked.title || "").split(/\s+/)[0]?.toLowerCase() || "";
      const artistWord = (picked.artist || "").split(/\s+/)[0]?.toLowerCase() || "";
      const introLower = wiki.description.toLowerCase();
      if (
        (!artistWord || introLower.includes(artistWord)) &&
        (!titleWord || introLower.includes(titleWord))
      ) {
        merged.description = wiki.description;
      }
      if (!picked.year && !merged.year && wiki.year) {
        merged.year = wiki.year;
      }
    }

    if (!merged.description && (picked.album || picked.duration)) {
      merged.description = [
        picked.album ? `Album: ${picked.album}` : "",
        picked.duration ? `Duration: ${picked.duration}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
    }

    return merged;
  }

  if (picked.provider === "omdb" && picked.imdbId) {
    const details = await fetchOmdbDetails(picked.imdbId);
    return details || {};
  }

  if (picked.provider === "wiki" && picked.qid) {
    const wd = await fetchWikidataMetadata(picked.qid);
    const merged = {
      year: wd?.year || picked.year || "",
      genre: wd?.genre || picked.genre || "",
    };

    if (wd?.imdbId) {
      if (OMDB_API_KEY) {
        const omdb = await fetchOmdbDetails(wd.imdbId);
        if (omdb) return { ...merged, ...omdb };
      }
      const imdb = await fetchImdbRatingById(wd.imdbId);
      if (imdb) Object.assign(merged, imdb);
    }
    return merged;
  }

  if (picked.provider === "itunes") {
    const hint = picked.year ? `${picked.year} film` : "film";
    const wiki = await fetchWikiPage(picked.title, "movies", hint);
    if (wiki?.qid) {
      const wd = await fetchWikidataMetadata(wiki.qid);
      const merged = {
        year: picked.year || wd?.year || wiki.year || "",
        genre: wd?.genre || picked.genre || wiki.genre || "",
        description: picked.description || wiki.description || "",
      };
      if (wd?.imdbId) {
        if (OMDB_API_KEY) {
          const omdb = await fetchOmdbDetails(wd.imdbId);
          if (omdb) return { ...merged, ...omdb };
        }
        const imdb = await fetchImdbRatingById(wd.imdbId);
        if (imdb) Object.assign(merged, imdb);
      }
      return merged;
    }
    return {};
  }

  if (picked.provider === "tvmaze" && picked.imdbId) {
    if (OMDB_API_KEY) {
      const omdb = await fetchOmdbDetails(picked.imdbId);
      if (omdb) return omdb;
    }
    const imdb = await fetchImdbRatingById(picked.imdbId);
    if (imdb) return imdb;
  }

  if (category === "games") {
    const wiki = await fetchWikiPage(picked.title, "games");
    if (wiki) {
      let wdGenre = "";
      let wdYear = "";
      if (wiki.qid) {
        const wd = await fetchWikidataMetadata(wiki.qid);
        wdGenre = wd?.genre || "";
        wdYear = wd?.year || "";
      }
      return {
        year: picked.year || wdYear || wiki.year || "",
        genre: wdGenre || wiki.genre || picked.genre || "",
        description: wiki.description || picked.description || "",
      };
    }
  }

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
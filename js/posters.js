// Автопоиск постеров и обложек из открытых API без локальных файлов и ключей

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

// Поиск изображения через Wikipedia API (pilicense=any включает постеры и обложки)
async function fetchWikiPoster(query, lang = "ru") {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}&gsrlimit=3` +
    `&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonSafe(url);
  const pages = data?.query?.pages;
  if (!pages) return "";

  const sorted = Object.values(pages).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const page of sorted) {
    if (page.thumbnail?.source) {
      return page.thumbnail.source;
    }
  }
  return "";
}

// Постеры фильмов через iTunes Search API
async function fetchItunesPoster(title, media = "movie") {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(title)}&media=${media}&limit=3`;
  const data = await fetchJsonSafe(url);
  const first = data?.results?.find((item) => item.artworkUrl100);
  if (!first) return "";
  return first.artworkUrl100.replace("100x100bb", "600x900bb");
}

// Постеры сериалов через TVmaze
async function fetchTvmazePoster(title) {
  const url = `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(title)}`;
  const data = await fetchJsonSafe(url);
  if (!Array.isArray(data)) return "";
  const hit = data.find((entry) => entry.show?.image?.medium || entry.show?.image?.original);
  return hit?.show?.image?.medium || hit?.show?.image?.original || "";
}

// Обложки игр через CheapShark + Steam CDN
async function fetchGamePoster(title) {
  const url = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(title)}&limit=3`;
  const data = await fetchJsonSafe(url);
  if (!Array.isArray(data) || !data.length) return "";

  const withSteam = data.find((g) => g.steamAppID);
  if (withSteam) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${withSteam.steamAppID}/library_600x900.jpg`;
  }
  return data[0].thumb || "";
}

// Обложки книг через Open Library
async function fetchBookPoster(title) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(title)}&limit=3`;
  const data = await fetchJsonSafe(url);
  const hit = data?.docs?.find((doc) => doc.cover_i);
  if (!hit) return "";
  return `https://covers.openlibrary.org/b/id/${hit.cover_i}-L.jpg`;
}

async function findPosterOnline(category, title) {
  const cleanTitle = (title || "").trim();
  if (!cleanTitle) return "";

  const isRu = hasCyrillic(cleanTitle);

  if (category === "movies") {
    if (isRu) {
      return (
        (await fetchWikiPoster(`${cleanTitle} фильм`, "ru")) ||
        (await fetchWikiPoster(cleanTitle, "ru")) ||
        (await fetchItunesPoster(cleanTitle, "movie")) ||
        (await fetchWikiPoster(`${cleanTitle} film`, "en"))
      );
    }
    return (
      (await fetchItunesPoster(cleanTitle, "movie")) ||
      (await fetchWikiPoster(`${cleanTitle} film`, "en")) ||
      (await fetchWikiPoster(cleanTitle, "ru"))
    );
  }

  if (category === "series") {
    if (isRu) {
      return (
        (await fetchWikiPoster(`${cleanTitle} сериал`, "ru")) ||
        (await fetchWikiPoster(cleanTitle, "ru")) ||
        (await fetchTvmazePoster(cleanTitle))
      );
    }
    return (
      (await fetchTvmazePoster(cleanTitle)) ||
      (await fetchWikiPoster(`${cleanTitle} TV series`, "en")) ||
      (await fetchWikiPoster(cleanTitle, "ru"))
    );
  }

  if (category === "games") {
    if (isRu) {
      return (
        (await fetchWikiPoster(`${cleanTitle} игра`, "ru")) ||
        (await fetchWikiPoster(cleanTitle, "ru")) ||
        (await fetchGamePoster(cleanTitle))
      );
    }
    return (
      (await fetchGamePoster(cleanTitle)) ||
      (await fetchWikiPoster(`${cleanTitle} video game`, "en")) ||
      (await fetchWikiPoster(cleanTitle, "ru"))
    );
  }

  if (category === "books") {
    if (isRu) {
      return (
        (await fetchWikiPoster(`${cleanTitle} роман`, "ru")) ||
        (await fetchWikiPoster(`${cleanTitle} книга`, "ru")) ||
        (await fetchBookPoster(cleanTitle)) ||
        (await fetchWikiPoster(cleanTitle, "ru"))
      );
    }
    return (
      (await fetchBookPoster(cleanTitle)) ||
      (await fetchWikiPoster(`${cleanTitle} novel`, "en")) ||
      (await fetchWikiPoster(cleanTitle, "ru"))
    );
  }

  return "";
}
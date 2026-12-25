let movies = loadMovies();
let profile = loadProfile();

// Элементы профиля и статистики
const avatarBtn = document.getElementById("avatarBtn");
const profileName = document.getElementById("profileName");
const profileBio = document.getElementById("profileBio");
const quickCount = document.getElementById("quickCount");
const quickAvg = document.getElementById("quickAvg");
const quickTop = document.getElementById("quickTop");

// Элементы каталога
const moviesGrid = document.getElementById("moviesGrid");
const emptyFilterState = document.getElementById("emptyFilterState");
const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const sortSelect = document.getElementById("sortSelect");

// Модалки
const movieModal = document.getElementById("movieModal");
const movieForm = document.getElementById("movieForm");
const movieModalTitle = document.getElementById("movieModalTitle");
const movieIdInput = document.getElementById("movieId");
const movieTitleInput = document.getElementById("movieTitle");
const movieYearInput = document.getElementById("movieYear");
const movieGenreInput = document.getElementById("movieGenre");
const movieRatingInput = document.getElementById("movieRating");
const ratingValueLabel = document.getElementById("ratingValueLabel");
const movieReviewInput = document.getElementById("movieReview");
const deleteMovieBtn = document.getElementById("deleteMovieBtn");

const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");
const inputAvatar = document.getElementById("inputAvatar");
const inputName = document.getElementById("inputName");
const inputBio = document.getElementById("inputBio");

const statsModal = document.getElementById("statsModal");
const statsBody = document.getElementById("statsBody");

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getRatingClass(rating) {
  if (rating >= 8) return "rating-high";
  if (rating >= 6) return "rating-mid";
  return "rating-low";
}

function renderProfile() {
  avatarBtn.textContent = profile.avatar || "🎬";
  profileName.textContent = profile.name || "Киноман";
  profileBio.textContent = profile.bio || "Нажми, чтобы добавить описание";
}

function renderQuickStats() {
  const count = movies.length;
  const avg = count
    ? (movies.reduce((sum, m) => sum + Number(m.rating), 0) / count).toFixed(1)
    : "0.0";
  const top = movies.filter((m) => Number(m.rating) >= 9).length;

  quickCount.textContent = count;
  quickAvg.textContent = avg;
  quickTop.textContent = top;
}

function renderGenreFilter() {
  const current = genreFilter.value;
  const genres = [...new Set(movies.map((m) => m.genre.trim()).filter(Boolean))].sort();
  genreFilter.innerHTML =
    '<option value="all">Все жанры</option>' +
    genres.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");

  if (genres.includes(current)) {
    genreFilter.value = current;
  }
}

function renderMovies() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedGenre = genreFilter.value;
  const sortMode = sortSelect.value;

  let filtered = movies.filter((movie) => {
    const matchesQuery =
      movie.title.toLowerCase().includes(query) ||
      (movie.review || "").toLowerCase().includes(query) ||
      movie.genre.toLowerCase().includes(query);
    const matchesGenre = selectedGenre === "all" || movie.genre === selectedGenre;
    return matchesQuery && matchesGenre;
  });

  filtered.sort((a, b) => {
    if (sortMode === "rating-desc") return b.rating - a.rating;
    if (sortMode === "rating-asc") return a.rating - b.rating;
    if (sortMode === "year-desc") return b.year - a.year;
    return a.title.localeCompare(b.title, "ru");
  });

  if (!filtered.length) {
    moviesGrid.innerHTML = "";
    emptyFilterState.classList.remove("hidden");
    return;
  }

  emptyFilterState.classList.add("hidden");
  moviesGrid.innerHTML = filtered
    .map(
      (movie) => `
      <article class="movie-card" data-id="${escapeHtml(movie.id)}">
        <div class="movie-top">
          <div>
            <h3 class="movie-title">${escapeHtml(movie.title)}</h3>
            <div class="movie-meta">${escapeHtml(movie.year)} · ${escapeHtml(movie.genre)}</div>
          </div>
          <span class="rating-badge ${getRatingClass(movie.rating)}">${movie.rating}</span>
        </div>
        ${movie.review ? `<p class="movie-review">${escapeHtml(movie.review)}</p>` : ""}
      </article>
    `
    )
    .join("");
}

function renderDetailedStats() {
  if (!movies.length) {
    statsBody.innerHTML = `<p style="color: var(--muted); text-align: center; padding: 20px 0;">Добавь хотя бы один фильм, чтобы увидеть аналитику.</p>`;
    return;
  }

  const count = movies.length;
  const avg = (movies.reduce((s, m) => s + Number(m.rating), 0) / count).toFixed(2);
  const sortedByRating = [...movies].sort((a, b) => b.rating - a.rating);
  const best = sortedByRating[0];
  const worst = sortedByRating[sortedByRating.length - 1];

  const genreCounts = {};
  movies.forEach((m) => {
    genreCounts[m.genre] = (genreCounts[m.genre] || 0) + 1;
  });
  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const buckets = [
    { label: "9 – 10", count: movies.filter((m) => m.rating >= 9).length },
    { label: "7 – 8.5", count: movies.filter((m) => m.rating >= 7 && m.rating < 9).length },
    { label: "5 – 6.5", count: movies.filter((m) => m.rating >= 5 && m.rating < 7).length },
    { label: "Ниже 5", count: movies.filter((m) => m.rating < 5).length },
  ];

  statsBody.innerHTML = `
    <div class="stats-grid">
      <div class="stats-box"><strong>${count}</strong><span>Всего фильмов</span></div>
      <div class="stats-box"><strong>${avg}</strong><span>Средняя оценка</span></div>
      <div class="stats-box"><strong>${Object.keys(genreCounts).length}</strong><span>Жанров</span></div>
    </div>

    <div class="stats-section-title">Распределение оценок</div>
    ${buckets
      .map((b) => {
        const pct = Math.round((b.count / count) * 100);
        return `
          <div class="bar-row">
            <span>${b.label}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
            <span>${b.count}</span>
          </div>
        `;
      })
      .join("")}

    <div class="stats-section-title">Любимые жанры</div>
    ${topGenres
      .map(([genre, num]) => {
        const pct = Math.round((num / count) * 100);
        return `
          <div class="bar-row">
            <span>${escapeHtml(genre)}</span>
            <div class="bar-track"><div class="bar-fill" style="width: ${pct}%"></div></div>
            <span>${num}</span>
          </div>
        `;
      })
      .join("")}

    <div class="stats-section-title">Крайности</div>
    <div class="extremes-grid">
      <div class="extreme-card">
        <small>🏆 Лучший фильм</small>
        <strong>${escapeHtml(best.title)} (${best.rating}/10)</strong>
      </div>
      <div class="extreme-card">
        <small>📉 Самая низкая оценка</small>
        <strong>${escapeHtml(worst.title)} (${worst.rating}/10)</strong>
      </div>
    </div>
  `;
}

function openModal(modalEl) {
  modalEl.classList.remove("hidden");
}

function closeModal(modalEl) {
  modalEl.classList.add("hidden");
}

function openMovieModal(movie = null) {
  if (movie) {
    movieModalTitle.textContent = "Редактировать фильм";
    movieIdInput.value = movie.id;
    movieTitleInput.value = movie.title;
    movieYearInput.value = movie.year;
    movieGenreInput.value = movie.genre;
    movieRatingInput.value = movie.rating;
    ratingValueLabel.textContent = movie.rating;
    movieReviewInput.value = movie.review || "";
    deleteMovieBtn.classList.remove("hidden");
  } else {
    movieModalTitle.textContent = "Добавить фильм";
    movieForm.reset();
    movieIdInput.value = "";
    movieYearInput.value = new Date().getFullYear();
    movieRatingInput.value = 8;
    ratingValueLabel.textContent = "8";
    deleteMovieBtn.classList.add("hidden");
  }
  openModal(movieModal);
}

function openProfileModal() {
  inputAvatar.value = profile.avatar;
  inputName.value = profile.name;
  inputBio.value = profile.bio;
  openModal(profileModal);
}

// События вкладок
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// События каталога
searchInput.addEventListener("input", renderMovies);
genreFilter.addEventListener("change", renderMovies);
sortSelect.addEventListener("change", renderMovies);
document.getElementById("addMovieBtn").addEventListener("click", () => openMovieModal());

moviesGrid.addEventListener("click", (e) => {
  const card = e.target.closest(".movie-card");
  if (!card) return;
  const found = movies.find((m) => m.id === card.dataset.id);
  if (found) openMovieModal(found);
});

movieRatingInput.addEventListener("input", () => {
  ratingValueLabel.textContent = movieRatingInput.value;
});

movieForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const id = movieIdInput.value;
  const movieData = {
    id: id || "m_" + Date.now(),
    title: movieTitleInput.value.trim(),
    year: Number(movieYearInput.value),
    genre: movieGenreInput.value.trim(),
    rating: Number(movieRatingInput.value),
    review: movieReviewInput.value.trim(),
  };

  if (id) {
    movies = movies.map((m) => (m.id === id ? movieData : m));
  } else {
    movies.unshift(movieData);
  }

  saveMovies(movies);
  renderGenreFilter();
  renderQuickStats();
  renderMovies();
  closeModal(movieModal);
});

deleteMovieBtn.addEventListener("click", () => {
  const id = movieIdInput.value;
  if (!id) return;
  movies = movies.filter((m) => m.id !== id);
  saveMovies(movies);
  renderGenreFilter();
  renderQuickStats();
  renderMovies();
  closeModal(movieModal);
});

// События профиля
[avatarBtn, profileName, profileBio].forEach((el) =>
  el.addEventListener("click", openProfileModal)
);

document.getElementById("emojiPresets").addEventListener("click", (e) => {
  if (e.target.classList.contains("emoji-chip")) {
    inputAvatar.value = e.target.textContent;
  }
});

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  profile = {
    avatar: inputAvatar.value.trim() || "🎬",
    name: inputName.value.trim() || "Киноман",
    bio: inputBio.value.trim(),
  };
  saveProfile(profile);
  renderProfile();
  closeModal(profileModal);
});

// События статистики
[document.getElementById("openStatsBtn"), document.getElementById("quickStatsMore")].forEach(
  (btn) =>
    btn.addEventListener("click", () => {
      renderDetailedStats();
      openModal(statsModal);
    })
);

// Закрытие модалок
document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => closeModal(document.getElementById(btn.dataset.close)));
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal(backdrop);
  });
});

// Первый рендер
renderProfile();
renderGenreFilter();
renderQuickStats();
renderMovies();
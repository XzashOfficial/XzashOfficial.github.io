const SUPABASE_URL = "https://evikltliccljetevpsyq.supabase.co";
const SUPABASE_KEY = "sb_publishable_iJDnBoBjYZKSrCdunRtk2g_NYfJiMGZ";

// Никнейм профиля, который открывается гостям на главной странице без параметра ?u=
const DEFAULT_FEATURED_USERNAME = "xzashofficial";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PROFILE_COLUMNS = "id, username, display_name, avatar, bio, accent_color, neon_enabled";

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.display_name || row.username,
    avatar: row.avatar || "🎬",
    bio: row.bio || "",
    accentColor: /^#[0-9a-f]{6}$/i.test(row.accent_color || "")
      ? row.accent_color
      : DEFAULT_ACCENT_COLOR,
    neonEnabled: row.neon_enabled !== false,
  };
}

function mapMediaRow(row) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    year: row.year || new Date().getFullYear(),
    genre: row.genre || "",
    rating: Number(row.rating) || 0,
    status: STATUS_ORDER.includes(row.status) ? row.status : "none",
    poster: row.poster || "",
    review: row.review || "",
  };
}

function mapNoteRow(row) {
  return {
    id: row.id,
    title: row.title,
    tag: row.tag || "",
    content: row.content || "",
    date: row.note_date || "",
  };
}

async function dbGetProfileByUsername(username) {
  const clean = String(username || "").trim().toLowerCase();
  if (!clean) return null;

  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", clean)
    .maybeSingle();

  if (error) throw error;
  return mapProfileRow(data);
}

async function dbGetProfileById(userId) {
  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;
  return mapProfileRow(data);
}

async function dbUpdateProfile(userId, updates) {
  const payload = {
    display_name: updates.name,
    avatar: updates.avatar,
    bio: updates.bio,
  };
  if (typeof updates.accentColor === "string" && /^#[0-9a-f]{6}$/i.test(updates.accentColor)) {
    payload.accent_color = updates.accentColor.toLowerCase();
  }
  if (typeof updates.neonEnabled === "boolean") {
    payload.neon_enabled = updates.neonEnabled;
  }

  const { data, error } = await sb
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) throw error;
  return mapProfileRow(data);
}

async function dbUpdateProfileAppearance(userId, accentColor, neonEnabled) {
  const safeColor = /^#[0-9a-f]{6}$/i.test(accentColor || "")
    ? accentColor.toLowerCase()
    : DEFAULT_ACCENT_COLOR;

  const { data, error } = await sb
    .from("profiles")
    .update({
      accent_color: safeColor,
      neon_enabled: Boolean(neonEnabled),
    })
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) throw error;
  return mapProfileRow(data);
}

async function dbLoadUserData(userId) {
  const [mediaRes, notesRes] = await Promise.all([
    sb
      .from("media_items")
      .select("id, category, title, year, genre, rating, status, poster, review")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    sb
      .from("notes")
      .select("id, title, tag, content, note_date")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  if (mediaRes.error) throw mediaRes.error;
  if (notesRes.error) throw notesRes.error;

  const catalogData = createEmptyCatalog();
  (mediaRes.data || []).forEach((row) => {
    if (catalogData[row.category]) {
      catalogData[row.category].push(mapMediaRow(row));
    }
  });

  const notesData = (notesRes.data || []).map(mapNoteRow);
  return { catalog: catalogData, notes: notesData };
}

async function dbCreateMediaItem(userId, category, item) {
  const { data, error } = await sb
    .from("media_items")
    .insert({
      user_id: userId,
      category,
      title: item.title,
      year: item.year,
      genre: item.genre,
      rating: item.rating,
      status: item.status,
      poster: item.poster || "",
      review: item.review || "",
    })
    .select("id, category, title, year, genre, rating, status, poster, review")
    .single();

  if (error) throw error;
  return mapMediaRow(data);
}

async function dbUpdateMediaItem(itemId, updates) {
  const { data, error } = await sb
    .from("media_items")
    .update(updates)
    .eq("id", itemId)
    .select("id, category, title, year, genre, rating, status, poster, review")
    .single();

  if (error) throw error;
  return mapMediaRow(data);
}

async function dbDeleteMediaItem(itemId) {
  const { error } = await sb.from("media_items").delete().eq("id", itemId);
  if (error) throw error;
}

async function dbCreateNote(userId, note) {
  const { data, error } = await sb
    .from("notes")
    .insert({
      user_id: userId,
      title: note.title,
      tag: note.tag || "",
      content: note.content || "",
      note_date: note.date || "",
    })
    .select("id, title, tag, content, note_date")
    .single();

  if (error) throw error;
  return mapNoteRow(data);
}

async function dbUpdateNote(noteId, note) {
  const { data, error } = await sb
    .from("notes")
    .update({
      title: note.title,
      tag: note.tag || "",
      content: note.content || "",
      note_date: note.date || "",
    })
    .eq("id", noteId)
    .select("id, title, tag, content, note_date")
    .single();

  if (error) throw error;
  return mapNoteRow(data);
}

async function dbDeleteNote(noteId) {
  const { error } = await sb.from("notes").delete().eq("id", noteId);
  if (error) throw error;
}

async function dbReplaceAllUserData(userId, payload) {
  if (payload.profile) {
    await dbUpdateProfile(userId, {
      name: String(payload.profile.name || DEFAULT_PROFILE.name).slice(0, 40),
      avatar: String(payload.profile.avatar || DEFAULT_PROFILE.avatar).slice(0, 4),
      bio: String(payload.profile.bio || "").slice(0, 140),
      accentColor: payload.profile.accentColor,
      neonEnabled: payload.profile.neonEnabled,
    });
  }

  if (payload.catalog && typeof payload.catalog === "object") {
    const { error: delMediaErr } = await sb.from("media_items").delete().eq("user_id", userId);
    if (delMediaErr) throw delMediaErr;

    const rows = [];
    Object.keys(CATEGORY_CONFIG).forEach((cat) => {
      const items = Array.isArray(payload.catalog[cat]) ? payload.catalog[cat] : [];
      items.forEach((item) => {
        if (!item?.title) return;
        rows.push({
          user_id: userId,
          category: cat,
          title: String(item.title).trim(),
          year: Number(item.year) || new Date().getFullYear(),
          genre: String(item.genre || "").trim(),
          rating: Math.min(10, Math.max(0, Number(item.rating) || 0)),
          status: STATUS_ORDER.includes(item.status) ? item.status : "none",
          poster: String(item.poster || "").trim(),
          review: String(item.review || "").trim(),
        });
      });
    });

    if (rows.length) {
      const { error: insMediaErr } = await sb.from("media_items").insert(rows);
      if (insMediaErr) throw insMediaErr;
    }
  }

  if (Array.isArray(payload.notes)) {
    const { error: delNotesErr } = await sb.from("notes").delete().eq("user_id", userId);
    if (delNotesErr) throw delNotesErr;

    const noteRows = payload.notes
      .filter((n) => n?.title)
      .map((n) => ({
        user_id: userId,
        title: String(n.title).trim(),
        tag: String(n.tag || "").trim(),
        content: String(n.content || "").trim(),
        note_date: String(n.date || n.note_date || ""),
      }));

    if (noteRows.length) {
      const { error: insNotesErr } = await sb.from("notes").insert(noteRows);
      if (insNotesErr) throw insNotesErr;
    }
  }
}
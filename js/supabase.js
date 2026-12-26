const SUPABASE_URL = "https://evikltliccljetevpsyq.supabase.co";
const SUPABASE_KEY = "sb_publishable_iJDnBoBjYZKSrCdunRtk2g_NYfJiMGZ";

const DEFAULT_FEATURED_USERNAME = "xzashofficial";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PROFILE_COLUMNS =
  "id, username, display_name, avatar, avatar_url, bio, accent_color, neon_enabled, discord_id";
const MEDIA_COLUMNS =
  "id, category, title, year, genre, rating, status, poster, review, description, ext_rating, ext_votes, ext_source, artist, album, preview_url";

function cleanDiscordId(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 17 && digits.length <= 20 ? digits : "";
}

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.display_name || row.username,
    avatar: row.avatar || "🎬",
    avatarUrl: row.avatar_url || "",
    bio: row.bio || "",
    accentColor: /^#[0-9a-f]{6}$/i.test(row.accent_color || "")
      ? row.accent_color
      : DEFAULT_ACCENT_COLOR,
    neonEnabled: row.neon_enabled !== false,
    discordId: cleanDiscordId(row.discord_id),
  };
}

function mapMediaRow(row) {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    year: row.year || null,
    genre: row.genre || "",
    rating: Number(row.rating) || 0,
    status: STATUS_ORDER.includes(row.status) ? row.status : "none",
    poster: row.poster || "",
    review: row.review || "",
    description: row.description || "",
    extRating: row.ext_rating || "",
    extVotes: Number(row.ext_votes) || 0,
    extSource: row.ext_source || "",
    artist: row.artist || "",
    album: row.album || "",
    previewUrl: row.preview_url || "",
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

async function dbGetProfilesByIds(userIds) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  if (!uniqueIds.length) return [];

  const { data, error } = await sb
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .in("id", uniqueIds);

  if (error) throw error;
  return (data || []).map(mapProfileRow);
}

async function dbSearchProfiles(query = "", limit = 40) {
  const clean = String(query || "").trim();
  let req = sb
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .order("username", { ascending: true })
    .limit(limit);

  if (clean) {
    const safe = clean.replace(/[,%()]/g, "");
    if (safe) {
      req = req.or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`);
    }
  }

  const { data, error } = await req;
  if (error) throw error;
  return (data || []).map(mapProfileRow);
}

async function dbUpdateProfile(userId, updates) {
  const payload = {
    display_name: updates.name,
    avatar: updates.avatar,
    bio: updates.bio,
  };
  if ("avatarUrl" in updates) {
    payload.avatar_url = updates.avatarUrl || "";
  }
  if ("discordId" in updates) {
    payload.discord_id = cleanDiscordId(updates.discordId);
  }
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

// --- Social Graph: Follows & Mutual Friends ---
async function dbGetFollowGraph(userId) {
  const { data, error } = await sb
    .from("follows")
    .select("follower_id, following_id")
    .or(`follower_id.eq.${userId},following_id.eq.${userId}`);

  if (error) throw error;

  const followerIds = [];
  const followingIds = [];
  (data || []).forEach((row) => {
    if (row.following_id === userId) followerIds.push(row.follower_id);
    if (row.follower_id === userId) followingIds.push(row.following_id);
  });

  const followingSet = new Set(followingIds);
  const friendIds = followerIds.filter((id) => followingSet.has(id));

  return { followerIds, followingIds, friendIds };
}

async function dbFollowUser(followerId, followingId) {
  const { error } = await sb
    .from("follows")
    .upsert(
      { follower_id: followerId, following_id: followingId },
      { onConflict: "follower_id,following_id", ignoreDuplicates: true }
    );
  if (error) throw error;
}

async function dbUnfollowUser(followerId, followingId) {
  const { error } = await sb
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);
  if (error) throw error;
}

async function dbLoadUserData(userId) {
  const { data, error } = await sb
    .from("media_items")
    .select(MEDIA_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const catalogData = createEmptyCatalog();
  (data || []).forEach((row) => {
    if (catalogData[row.category]) {
      catalogData[row.category].push(mapMediaRow(row));
    }
  });

  return { catalog: catalogData };
}

function toDbMediaPayload(item) {
  const payload = {};
  if ("title" in item) payload.title = item.title;
  if ("year" in item) payload.year = item.year;
  if ("genre" in item) payload.genre = item.genre || "";
  if ("rating" in item) payload.rating = item.rating;
  if ("status" in item) payload.status = item.status;
  if ("poster" in item) payload.poster = item.poster || "";
  if ("review" in item) payload.review = item.review || "";
  if ("description" in item) payload.description = item.description || "";
  if ("extRating" in item) payload.ext_rating = item.extRating || "";
  if ("extVotes" in item) payload.ext_votes = Number(item.extVotes) || 0;
  if ("extSource" in item) payload.ext_source = item.extSource || "";
  if ("artist" in item) payload.artist = item.artist || "";
  if ("album" in item) payload.album = item.album || "";
  if ("previewUrl" in item) payload.preview_url = item.previewUrl || "";
  return payload;
}

async function dbCreateMediaItem(userId, category, item) {
  const { data, error } = await sb
    .from("media_items")
    .insert({
      user_id: userId,
      category,
      ...toDbMediaPayload(item),
    })
    .select(MEDIA_COLUMNS)
    .single();

  if (error) throw error;
  return mapMediaRow(data);
}

async function dbUpdateMediaItem(itemId, updates) {
  const { data, error } = await sb
    .from("media_items")
    .update(toDbMediaPayload(updates))
    .eq("id", itemId)
    .select(MEDIA_COLUMNS)
    .single();

  if (error) throw error;
  return mapMediaRow(data);
}

async function dbDeleteMediaItem(itemId) {
  const { error } = await sb.from("media_items").delete().eq("id", itemId);
  if (error) throw error;
}

async function dbReplaceAllUserData(userId, payload) {
  if (payload.profile) {
    await dbUpdateProfile(userId, {
      name: String(payload.profile.name || DEFAULT_PROFILE.name).slice(0, 40),
      avatar: String(payload.profile.avatar || DEFAULT_PROFILE.avatar).slice(0, 4),
      avatarUrl: String(payload.profile.avatarUrl || payload.profile.avatar_url || ""),
      bio: String(payload.profile.bio || "").slice(0, 140),
      discordId: String(payload.profile.discordId || payload.profile.discord_id || ""),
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
          year: Number(item.year) || null,
          genre: String(item.genre || "").trim(),
          rating: Math.min(10, Math.max(0, Number(item.rating) || 0)),
          status: STATUS_ORDER.includes(item.status) ? item.status : "none",
          poster: String(item.poster || "").trim(),
          review: String(item.review || "").trim(),
          description: String(item.description || "").trim(),
          ext_rating: String(item.extRating || item.ext_rating || "").trim(),
          ext_votes: Number(item.extVotes || item.ext_votes) || 0,
          ext_source: String(item.extSource || item.ext_source || "").trim(),
          artist: String(item.artist || "").trim(),
          album: String(item.album || "").trim(),
          preview_url: String(item.previewUrl || item.preview_url || "").trim(),
        });
      });
    });

    if (rows.length) {
      const { error: insMediaErr } = await sb.from("media_items").insert(rows);
      if (insMediaErr) throw insMediaErr;
    }
  }
}
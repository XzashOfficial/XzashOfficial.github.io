const SUPABASE_URL = "https://evikltliccljetevpsyq.supabase.co";
const SUPABASE_KEY = "sb_publishable_iJDnBoBjYZKSrCdunRtk2g_NYfJiMGZ";

const DEFAULT_FEATURED_USERNAME = "xzashofficial";
const AVATAR_BUCKET = "avatars";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PROFILE_COLUMNS =
  "id, username, display_name, avatar, avatar_url, bio, accent_color, neon_enabled, discord_id";
const MEDIA_COLUMNS =
  "id, category, title, year, genre, rating, status, poster, review, description, ext_rating, ext_votes, ext_source, artist, album, preview_url";

function cleanDiscordId(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 17 && digits.length <= 20 ? digits : "";
}

function cleanHttpUrl(value, maxLen = 1000) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed.length > maxLen) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function mapProfileRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    name: row.display_name || row.username,
    avatar: row.avatar || "🎬",
    avatarUrl: cleanHttpUrl(row.avatar_url, 500),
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

// --- Storage: Avatars ---
async function dbUploadAvatar(userId, blob) {
  if (!userId || !blob) throw new Error("Missing avatar file.");

  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const filePath = `${userId}/avatar.${ext}`;
  const stalePath = `${userId}/avatar.${ext === "webp" ? "jpg" : "webp"}`;

  const { error } = await sb.storage.from(AVATAR_BUCKET).upload(filePath, blob, {
    upsert: true,
    contentType: blob.type || "image/jpeg",
    cacheControl: "3600",
  });

  if (error) throw error;

  // Clean up previous format if user switched browsers
  sb.storage.from(AVATAR_BUCKET).remove([stalePath]).catch(() => {});

  const { data } = sb.storage.from(AVATAR_BUCKET).getPublicUrl(filePath);
  return `${data.publicUrl}?v=${Date.now()}`;
}

async function dbDeleteAvatar(userId) {
  if (!userId) return;
  await sb.storage
    .from(AVATAR_BUCKET)
    .remove([`${userId}/avatar.webp`, `${userId}/avatar.jpg`, `${userId}/avatar.png`])
    .catch(() => {});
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
    const safe = clean.replace(/[,%().*\\]/g, "");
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
    display_name: String(updates.name || "").trim().slice(0, 40),
    avatar: String(updates.avatar || "🎬").trim().slice(0, 8),
    bio: String(updates.bio || "").trim().slice(0, 140),
  };
  if ("avatarUrl" in updates) {
    payload.avatar_url = cleanHttpUrl(updates.avatarUrl, 500);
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
  if ("title" in item) payload.title = String(item.title || "").trim().slice(0, 200);
  if ("year" in item) payload.year = item.year;
  if ("genre" in item) payload.genre = String(item.genre || "").trim().slice(0, 160);
  if ("rating" in item) payload.rating = Math.min(10, Math.max(0, Number(item.rating) || 0));
  if ("status" in item) payload.status = STATUS_ORDER.includes(item.status) ? item.status : "none";
  if ("poster" in item) payload.poster = cleanHttpUrl(item.poster, 1000);
  if ("review" in item) payload.review = String(item.review || "").trim().slice(0, 4000);
  if ("description" in item) payload.description = String(item.description || "").trim().slice(0, 2000);
  if ("extRating" in item) payload.ext_rating = String(item.extRating || "").trim().slice(0, 32);
  if ("extVotes" in item) payload.ext_votes = Math.max(0, Number(item.extVotes) || 0);
  if ("extSource" in item) payload.ext_source = String(item.extSource || "").trim().slice(0, 40);
  if ("artist" in item) payload.artist = String(item.artist || "").trim().slice(0, 160);
  if ("album" in item) payload.album = String(item.album || "").trim().slice(0, 200);
  if ("previewUrl" in item) payload.preview_url = cleanHttpUrl(item.previewUrl, 1000);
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
    const importedAvatarUrl = cleanHttpUrl(
      payload.profile.avatarUrl || payload.profile.avatar_url || "",
      500
    );
    const profilePatch = {
      name: String(payload.profile.name || DEFAULT_PROFILE.name).slice(0, 40),
      avatar: String(payload.profile.avatar || DEFAULT_PROFILE.avatar).slice(0, 8),
      bio: String(payload.profile.bio || "").slice(0, 140),
      discordId: String(payload.profile.discordId || payload.profile.discord_id || ""),
      accentColor: payload.profile.accentColor,
      neonEnabled: payload.profile.neonEnabled,
    };
    // Only overwrite avatar_url if backup has a valid https URL (ignores legacy Base64)
    if (importedAvatarUrl) {
      profilePatch.avatarUrl = importedAvatarUrl;
    }
    await dbUpdateProfile(userId, profilePatch);
  }

  if (payload.catalog && typeof payload.catalog === "object") {
    const rows = [];
    Object.keys(CATEGORY_CONFIG).forEach((cat) => {
      const items = Array.isArray(payload.catalog[cat]) ? payload.catalog[cat] : [];
      items.forEach((item) => {
        if (!item?.title) return;
        rows.push({
          category: cat,
          title: String(item.title).trim().slice(0, 200),
          year: Number(item.year) || null,
          genre: String(item.genre || "").trim().slice(0, 160),
          rating: Math.min(10, Math.max(0, Number(item.rating) || 0)),
          status: STATUS_ORDER.includes(item.status) ? item.status : "none",
          poster: cleanHttpUrl(item.poster, 1000),
          review: String(item.review || "").trim().slice(0, 4000),
          description: String(item.description || "").trim().slice(0, 2000),
          ext_rating: String(item.extRating || item.ext_rating || "").trim().slice(0, 32),
          ext_votes: Math.max(0, Number(item.extVotes || item.ext_votes) || 0),
          ext_source: String(item.extSource || item.ext_source || "").trim().slice(0, 40),
          artist: String(item.artist || "").trim().slice(0, 160),
          album: String(item.album || "").trim().slice(0, 200),
          preview_url: cleanHttpUrl(item.previewUrl || item.preview_url, 1000),
        });
      });
    });

    const { error } = await sb.rpc("replace_my_catalog", { p_items: rows });
    if (error) throw error;
  }
}

// --- Feed, Reactions & Comments ---
const FEED_COLUMNS =
  "id, user_id, kind, media_item_id, category, title, artist, subtitle, poster, preview_url, rating, status, body, mood, created_at";

function mapFeedPostRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    mediaItemId: row.media_item_id || null,
    category: row.category || "",
    title: row.title || "",
    artist: row.artist || "",
    subtitle: row.subtitle || "",
    poster: row.poster || "",
    previewUrl: row.preview_url || "",
    rating: Number(row.rating) || 0,
    status: STATUS_ORDER.includes(row.status) ? row.status : "none",
    body: row.body || "",
    mood: row.mood || "",
    createdAt: row.created_at,
  };
}

async function dbGetFeedPosts({ mode = "all", authorIds = [], limit = 15, before = null } = {}) {
  let req = sb
    .from("feed_posts")
    .select(FEED_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (mode === "following") {
    const cleanIds = [...new Set((authorIds || []).filter(Boolean))];
    if (!cleanIds.length) return [];
    req = req.in("user_id", cleanIds);
  }

  if (before) {
    req = req.lt("created_at", before);
  }

  const { data: rows, error } = await req;
  if (error) throw error;
  if (!rows || !rows.length) return [];

  const posts = rows.map(mapFeedPostRow);
  const postIds = posts.map((p) => p.id);

  const [reactionsRes, commentsRes] = await Promise.all([
    sb.from("post_reactions").select("post_id, user_id, emoji").in("post_id", postIds),
    sb
      .from("post_comments")
      .select("id, post_id, user_id, body, created_at")
      .in("post_id", postIds)
      .order("created_at", { ascending: true }),
  ]);

  const reactions = reactionsRes.data || [];
  const comments = commentsRes.data || [];

  const userIds = [
    ...posts.map((p) => p.userId),
    ...comments.map((c) => c.user_id),
  ];
  const profiles = await dbGetProfilesByIds(userIds);
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const reactionsByPost = new Map();
  reactions.forEach((r) => {
    if (!reactionsByPost.has(r.post_id)) reactionsByPost.set(r.post_id, []);
    reactionsByPost.get(r.post_id).push({ userId: r.user_id, emoji: r.emoji });
  });

  const commentsByPost = new Map();
  comments.forEach((c) => {
    if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
    commentsByPost.get(c.post_id).push({
      id: c.id,
      postId: c.post_id,
      userId: c.user_id,
      body: c.body,
      createdAt: c.created_at,
      author: profileMap.get(c.user_id) || null,
    });
  });

  return posts.map((post) => ({
    ...post,
    author: profileMap.get(post.userId) || null,
    reactions: reactionsByPost.get(post.id) || [],
    comments: commentsByPost.get(post.id) || [],
  }));
}

async function dbTogglePostReaction(postId, userId, emoji, shouldAdd) {
  if (shouldAdd) {
    const { error } = await sb
      .from("post_reactions")
      .upsert(
        { post_id: postId, user_id: userId, emoji },
        { onConflict: "post_id,user_id,emoji", ignoreDuplicates: true }
      );
    if (error) throw error;
  } else {
    const { error } = await sb
      .from("post_reactions")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", userId)
      .eq("emoji", emoji);
    if (error) throw error;
  }
}

async function dbAddPostComment(postId, userId, body) {
  const clean = String(body || "").trim().slice(0, 400);
  if (!clean) throw new Error("Comment cannot be empty.");

  const { data, error } = await sb
    .from("post_comments")
    .insert({ post_id: postId, user_id: userId, body: clean })
    .select("id, post_id, user_id, body, created_at")
    .single();

  if (error) throw error;
  return {
    id: data.id,
    postId: data.post_id,
    userId: data.user_id,
    body: data.body,
    createdAt: data.created_at,
  };
}

async function dbDeletePostComment(commentId) {
  const { error } = await sb.from("post_comments").delete().eq("id", commentId);
  if (error) throw error;
}

// --- Friends Direct Messages & Friend Streaks ---
const MESSAGE_COLUMNS = "id, sender_id, recipient_id, body, shared_media, read_at, created_at";

function sanitizeSharedMediaPayload(media) {
  if (!media || typeof media !== "object" || !media.title) return null;
  const cat = CATEGORY_CONFIG[media.category] ? media.category : "movies";
  return {
    category: cat,
    title: String(media.title || "").trim().slice(0, 200),
    artist: String(media.artist || "").trim().slice(0, 160),
    subtitle: String(media.subtitle || "").trim().slice(0, 200),
    poster: cleanHttpUrl(media.poster, 1000),
    previewUrl: cleanHttpUrl(media.previewUrl || media.preview_url, 1000),
    rating: Math.min(10, Math.max(0, Number(media.rating) || 0)),
    status: STATUS_ORDER.includes(media.status) ? media.status : "none",
  };
}

function mapMessageRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    body: row.body || "",
    sharedMedia: row.shared_media || null,
    readAt: row.read_at || null,
    createdAt: row.created_at,
  };
}

async function dbGetRecentMessages(userId, limit = 300) {
  const { data, error } = await sb
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapMessageRow);
}

async function dbGetConversation(userId, friendId, limit = 100) {
  const { data, error } = await sb
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data || []).map(mapMessageRow).reverse();
}

async function dbSendMessage(senderId, recipientId, body, sharedMedia = null) {
  const cleanBody = String(body || "").trim().slice(0, 2000);
  const cleanMedia = sanitizeSharedMediaPayload(sharedMedia);
  if (!cleanBody && !cleanMedia) {
    throw new Error("Message cannot be empty.");
  }

  const { data, error } = await sb
    .from("messages")
    .insert({
      sender_id: senderId,
      recipient_id: recipientId,
      body: cleanBody,
      shared_media: cleanMedia,
    })
    .select(MESSAGE_COLUMNS)
    .single();

  if (error) {
    const msg = String(error.message || "").toLowerCase();
    if (msg.includes("row-level security") || error.code === "42501") {
      throw new Error("Only mutual friends can message each other.");
    }
    throw error;
  }

  return mapMessageRow(data);
}

async function dbMarkConversationRead(userId, friendId) {
  const { error } = await sb
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", userId)
    .eq("sender_id", friendId)
    .is("read_at", null);

  if (error) throw error;
}

async function dbDeleteMessage(messageId) {
  const { error } = await sb.from("messages").delete().eq("id", messageId);
  if (error) throw error;
}

async function dbGetFriendStreaks(userId) {
  const { data, error } = await sb
    .from("friend_streaks")
    .select("user_a, user_b, streak_count, user_a_last_date, user_b_last_date, last_completed_date")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`);

  if (error) throw error;

  const map = new Map();
  (data || []).forEach((row) => {
    const peerId = row.user_a === userId ? row.user_b : row.user_a;
    const myLast = row.user_a === userId ? row.user_a_last_date : row.user_b_last_date;
    const peerLast = row.user_a === userId ? row.user_b_last_date : row.user_a_last_date;
    map.set(peerId, {
      count: Number(row.streak_count) || 0,
      myLastDate: myLast || null,
      peerLastDate: peerLast || null,
      lastCompletedDate: row.last_completed_date || null,
    });
  });
  return map;
}

// --- Daily Check-ins & Personal Streaks ---
async function dbCreateCheckin(userId, { mood = "", body = "", media = null } = {}) {
  const cleanMood = String(mood || "").trim().slice(0, 32);
  const cleanBody = String(body || "").trim().slice(0, 1000);
  const cleanMedia = sanitizeSharedMediaPayload(media);

  if (!cleanBody && !cleanMood && !cleanMedia) {
    throw new Error("Write a note, pick a mood, or attach a title first.");
  }

  const payload = {
    user_id: userId,
    kind: "checkin",
    mood: cleanMood,
    body: cleanBody,
    category: cleanMedia ? cleanMedia.category : "",
    title: cleanMedia ? cleanMedia.title : "",
    artist: cleanMedia ? cleanMedia.artist : "",
    subtitle: cleanMedia ? cleanMedia.subtitle : "",
    poster: cleanMedia ? cleanMedia.poster : "",
    preview_url: cleanMedia ? cleanMedia.previewUrl : "",
    rating: cleanMedia ? cleanMedia.rating : 0,
    status: cleanMedia ? cleanMedia.status : "none",
  };

  const { data, error } = await sb
    .from("feed_posts")
    .insert(payload)
    .select(FEED_COLUMNS)
    .single();

  if (error) throw error;
  return mapFeedPostRow(data);
}

async function dbDeleteFeedPost(postId) {
  const { error } = await sb.from("feed_posts").delete().eq("id", postId);
  if (error) throw error;
}

async function dbGetUserStreaksByIds(userIds) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  const map = new Map();
  if (!uniqueIds.length) return map;

  const { data, error } = await sb
    .from("user_streaks")
    .select("user_id, current_streak, best_streak, last_active_date")
    .in("user_id", uniqueIds);

  if (error) throw error;

  (data || []).forEach((row) => {
    map.set(row.user_id, {
      currentStreak: Number(row.current_streak) || 0,
      bestStreak: Number(row.best_streak) || 0,
      lastActiveDate: row.last_active_date || null,
    });
  });
  return map;
}

async function dbGetUserStreak(userId) {
  if (!userId) return null;
  const map = await dbGetUserStreaksByIds([userId]);
  return map.get(userId) || null;
}

// --- Profile Top 4 Favorites Showcase ---
async function dbGetUserFavorites(userId) {
  if (!userId) return [];
  const { data, error } = await sb
    .from("media_items")
    .select(`${MEDIA_COLUMNS}, is_favorite, favorited_at`)
    .eq("user_id", userId)
    .eq("is_favorite", true)
    .order("favorited_at", { ascending: true })
    .limit(4);

  if (error) throw error;
  return (data || []).map((row) => ({
    ...mapMediaRow(row),
    isFavorite: true,
    favoritedAt: row.favorited_at || null,
  }));
}

async function dbSetMediaFavorite(itemId, isFavorite) {
  const { data, error } = await sb
    .from("media_items")
    .update({ is_favorite: Boolean(isFavorite) })
    .eq("id", itemId)
    .select(`${MEDIA_COLUMNS}, is_favorite, favorited_at`)
    .single();

  if (error) throw error;
  return {
    ...mapMediaRow(data),
    isFavorite: Boolean(data.is_favorite),
    favoritedAt: data.favorited_at || null,
  };
}
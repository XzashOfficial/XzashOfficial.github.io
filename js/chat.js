// Life V2: Friends-Only Realtime Messenger, Shared Media Cards & Friend Streaks

let chatFriends = []; // Mutual friend profiles
let chatMessagesByPeer = new Map(); // peerId -> message[]
let chatUnreadByPeer = new Map(); // peerId -> unread count
let chatLastMsgByPeer = new Map(); // peerId -> latest message
let chatStreaksByPeer = new Map(); // peerId -> { count, myLastDate, peerLastDate, lastCompletedDate }

let activeChatPeerId = null;
let pendingChatMedia = null;
let shareModalMedia = null;
let chatRealtimeChannel = null;
let chatSubscribedUserId = null;

// DOM refs
const navChatsBadge = document.getElementById("navChatsBadge");
const chatsGuestState = document.getElementById("chatsGuestState");
const chatsGuestLoginBtn = document.getElementById("chatsGuestLoginBtn");
const chatsGuestRegisterBtn = document.getElementById("chatsGuestRegisterBtn");
const chatsShell = document.getElementById("chatsShell");
const chatsFriendSearch = document.getElementById("chatsFriendSearch");
const chatsFriendsList = document.getElementById("chatsFriendsList");
const chatsEmptyFriends = document.getElementById("chatsEmptyFriends");

const chatEmptyPane = document.getElementById("chatEmptyPane");
const chatActivePane = document.getElementById("chatActivePane");
const chatBackBtn = document.getElementById("chatBackBtn");
const chatPeerHeaderBtn = document.getElementById("chatPeerHeaderBtn");
const chatPeerAvatar = document.getElementById("chatPeerAvatar");
const chatPeerDot = document.getElementById("chatPeerDot");
const chatPeerName = document.getElementById("chatPeerName");
const chatPeerSub = document.getElementById("chatPeerSub");
const chatPeerStreak = document.getElementById("chatPeerStreak");

const chatMessagesList = document.getElementById("chatMessagesList");
const chatPendingMediaEl = document.getElementById("chatPendingMedia");
const chatAttachBtn = document.getElementById("chatAttachBtn");
const chatComposerForm = document.getElementById("chatComposerForm");
const chatMessageInput = document.getElementById("chatMessageInput");
const chatSendBtn = document.getElementById("chatSendBtn");

// Cross-screen triggers & modals
const messageProfileBtn = document.getElementById("messageProfileBtn");
const viewItemShareChatBtn = document.getElementById("viewItemShareChatBtn");
const shareChatModal = document.getElementById("shareChatModal");
const shareChatPreview = document.getElementById("shareChatPreview");
const shareChatNote = document.getElementById("shareChatNote");
const shareChatFriendsList = document.getElementById("shareChatFriendsList");

const chatAttachModal = document.getElementById("chatAttachModal");
const chatAttachSearch = document.getElementById("chatAttachSearch");
const chatAttachList = document.getElementById("chatAttachList");

// --- UTC Date Helpers for Friend Streaks ---
function getUtcDateStr(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

function getEffectiveStreak(peerId) {
  const info = chatStreaksByPeer.get(peerId);
  if (!info || !info.count || !info.lastCompletedDate) {
    return { count: 0, state: "none" };
  }
  const today = getUtcDateStr(0);
  const yesterday = getUtcDateStr(-1);

  if (info.lastCompletedDate === today) {
    return { count: info.count, state: "done" };
  }
  if (info.lastCompletedDate === yesterday) {
    return { count: info.count, state: "pending" };
  }
  return { count: 0, state: "none" };
}

function formatMessageClock(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function summarizeMessagePreview(msg) {
  if (!msg) return "Start a conversation";
  if (msg.body) return msg.body;
  if (msg.sharedMedia?.title) {
    const cfg = CATEGORY_CONFIG[msg.sharedMedia.category];
    return `${cfg ? cfg.icon : "🎬"} ${msg.sharedMedia.title}`;
  }
  return "Shared a card";
}

function buildMediaSnapshot(category, item) {
  if (!item?.title) return null;
  const cat = CATEGORY_CONFIG[category] ? category : "movies";
  const subtitle =
    item.subtitle ||
    [item.year || "", item.genre || ""].filter(Boolean).join(" · ");
  return {
    category: cat,
    title: item.title,
    artist: item.artist || "",
    subtitle,
    poster: item.poster || "",
    previewUrl: item.previewUrl || "",
    rating: Number(item.rating) || 0,
    status: STATUS_ORDER.includes(item.status) ? item.status : "none",
  };
}

// --- Unread Badge ---
function updateChatsUnreadBadge() {
  if (!navChatsBadge) return;
  let total = 0;
  chatUnreadByPeer.forEach((n) => {
    total += Number(n) || 0;
  });

  if (total > 0 && currentUser) {
    navChatsBadge.textContent = total > 99 ? "99+" : String(total);
    navChatsBadge.classList.remove("hidden");
  } else {
    navChatsBadge.classList.add("hidden");
  }
}

// --- Realtime Subscription ---
function stopChatsRealtime() {
  if (chatRealtimeChannel) {
    sb.removeChannel(chatRealtimeChannel).catch(() => {});
    chatRealtimeChannel = null;
  }
  chatSubscribedUserId = null;
  chatFriends = [];
  chatMessagesByPeer.clear();
  chatUnreadByPeer.clear();
  chatLastMsgByPeer.clear();
  chatStreaksByPeer.clear();
  activeChatPeerId = null;
  pendingChatMedia = null;
  updateChatsUnreadBadge();
}

async function refreshChatInboxState(userId) {
  if (!userId) return;
  try {
    const [graph, recentMsgs, streaks] = await Promise.all([
      dbGetFollowGraph(userId),
      dbGetRecentMessages(userId, 300),
      dbGetFriendStreaks(userId).catch(() => new Map()),
    ]);

    myFollowingSet = new Set(graph.followingIds);
    myFollowerSet = new Set(graph.followerIds);
    chatStreaksByPeer = streaks;

    const friendProfiles = await dbGetProfilesByIds(graph.friendIds);
    chatFriends = friendProfiles;

    chatLastMsgByPeer.clear();
    chatUnreadByPeer.clear();

    recentMsgs.forEach((msg) => {
      const peerId = msg.senderId === userId ? msg.recipientId : msg.senderId;
      if (!chatLastMsgByPeer.has(peerId)) {
        chatLastMsgByPeer.set(peerId, msg);
      }
      if (msg.recipientId === userId && !msg.readAt) {
        chatUnreadByPeer.set(peerId, (chatUnreadByPeer.get(peerId) || 0) + 1);
      }
    });

    updateChatsUnreadBadge();
  } catch (err) {
    console.error("Chat inbox sync failed:", err);
  }
}

function handleRealtimeMessageInsert(rawRow) {
  if (!currentUser) return;
  const msg = mapMessageRow(rawRow);
  if (!msg) return;

  const isIncoming = msg.recipientId === currentUser.id;
  const peerId = isIncoming ? msg.senderId : msg.recipientId;

  // Update latest message for sidebar sorting
  chatLastMsgByPeer.set(peerId, msg);

  // Append to cached thread if loaded (deduplicated)
  if (chatMessagesByPeer.has(peerId)) {
    const list = chatMessagesByPeer.get(peerId);
    if (!list.some((m) => m.id === msg.id)) {
      list.push(msg);
    }
  }

  const isOpenNow = activeView === "chats" && activeChatPeerId === peerId;

  if (isIncoming) {
    if (isOpenNow) {
      dbMarkConversationRead(currentUser.id, peerId).catch(() => {});
      msg.readAt = new Date().toISOString();
    } else {
      chatUnreadByPeer.set(peerId, (chatUnreadByPeer.get(peerId) || 0) + 1);
      const sender = chatFriends.find((f) => f.id === peerId);
      const senderLabel = sender ? sender.name : "a friend";
      showToast(`💬 ${senderLabel}: ${summarizeMessagePreview(msg).slice(0, 60)}`, "info");
    }
  }

  // Refresh friend streaks in background after any message
  dbGetFriendStreaks(currentUser.id)
    .then((streaks) => {
      chatStreaksByPeer = streaks;
      if (activeView === "chats") {
        renderChatsFriendsList();
        renderChatPeerHeader();
      }
    })
    .catch(() => {});

  updateChatsUnreadBadge();

  if (activeView === "chats") {
    // If a brand-new mutual friend messaged us, refresh friend profiles too
    if (!chatFriends.some((f) => f.id === peerId)) {
      refreshChatInboxState(currentUser.id).then(() => renderChatsFriendsList());
    } else {
      renderChatsFriendsList();
    }
    if (isOpenNow) {
      renderChatMessages(true);
    }
  }
}

function handleRealtimeMessageUpdate(rawRow) {
  if (!currentUser) return;
  const msg = mapMessageRow(rawRow);
  if (!msg) return;
  const peerId = msg.senderId === currentUser.id ? msg.recipientId : msg.senderId;

  const list = chatMessagesByPeer.get(peerId);
  if (list) {
    const target = list.find((m) => m.id === msg.id);
    if (target) target.readAt = msg.readAt;
  }

  if (activeView === "chats" && activeChatPeerId === peerId) {
    renderChatMessages(false);
  }
}

function handleRealtimeMessageDelete(oldRow) {
  if (!currentUser || !oldRow?.id) return;
  const peerId = oldRow.sender_id === currentUser.id ? oldRow.recipient_id : oldRow.sender_id;

  if (peerId && chatMessagesByPeer.has(peerId)) {
    const filtered = chatMessagesByPeer.get(peerId).filter((m) => m.id !== oldRow.id);
    chatMessagesByPeer.set(peerId, filtered);
    if (chatLastMsgByPeer.get(peerId)?.id === oldRow.id) {
      if (filtered.length) chatLastMsgByPeer.set(peerId, filtered[filtered.length - 1]);
      else chatLastMsgByPeer.delete(peerId);
    }
  }

  if (activeView === "chats") {
    renderChatsFriendsList();
    if (activeChatPeerId === peerId) renderChatMessages(false);
  }
}

async function initChatsRealtime(userId) {
  if (!userId) {
    stopChatsRealtime();
    return;
  }
  if (chatSubscribedUserId === userId && chatRealtimeChannel) return;

  stopChatsRealtime();
  chatSubscribedUserId = userId;

  await refreshChatInboxState(userId);

  chatRealtimeChannel = sb
    .channel(`life-dm-${userId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${userId}` },
      (payload) => handleRealtimeMessageInsert(payload.new)
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `sender_id=eq.${userId}` },
      (payload) => handleRealtimeMessageInsert(payload.new)
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "messages", filter: `sender_id=eq.${userId}` },
      (payload) => handleRealtimeMessageUpdate(payload.new)
    )
    .on(
      "postgres_changes",
      { event: "DELETE", schema: "public", table: "messages", filter: `recipient_id=eq.${userId}` },
      (payload) => handleRealtimeMessageDelete(payload.old)
    )
    .subscribe();
}

// --- Rendering Chats Screen ---
function renderChatsFriendsList() {
  if (!chatsFriendsList) return;

  if (!chatFriends.length) {
    chatsFriendsList.innerHTML = "";
    chatsEmptyFriends.classList.remove("hidden");
    return;
  }

  chatsEmptyFriends.classList.add("hidden");
  const query = (chatsFriendSearch?.value || "").trim().toLowerCase();

  const sorted = [...chatFriends]
    .filter((f) => {
      if (!query) return true;
      return (
        f.username.toLowerCase().includes(query) ||
        (f.name || "").toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      const timeA = chatLastMsgByPeer.get(a.id)?.createdAt || "";
      const timeB = chatLastMsgByPeer.get(b.id)?.createdAt || "";
      if (timeA !== timeB) return timeB.localeCompare(timeA);
      return a.username.localeCompare(b.username);
    });

  if (!sorted.length) {
    chatsFriendsList.innerHTML = `<div class="list-empty-msg">No friends match "${escapeHtml(query)}".</div>`;
    return;
  }

  chatsFriendsList.innerHTML = sorted
    .map((friend) => {
      const isSelected = activeChatPeerId === friend.id;
      const lastMsg = chatLastMsgByPeer.get(friend.id);
      const unread = chatUnreadByPeer.get(friend.id) || 0;
      const streak = getEffectiveStreak(friend.id);
      const previewPrefix = lastMsg && lastMsg.senderId === currentUser?.id ? "You: " : "";
      const previewText = lastMsg ? `${previewPrefix}${summarizeMessagePreview(lastMsg)}` : "Say hello 👋";
      const timeLabel = lastMsg ? formatRelativeTime(lastMsg.createdAt) : "";

      const streakHtml =
        streak.count > 0
          ? `<span class="friend-streak-pill ${streak.state === "pending" ? "is-pending" : ""}" title="${
              streak.state === "done"
                ? `${streak.count}-day friend streak (active today)`
                : `${streak.count}-day streak — exchange a message today to keep it!`
            }">🔥 ${streak.count}</span>`
          : "";

      return `
        <button
          type="button"
          class="chat-friend-row ${isSelected ? "is-active" : ""}"
          data-chat-peer="${escapeHtml(friend.id)}"
          data-user-row-id="${escapeHtml(friend.id)}"
        >
          <div class="user-avatar-wrap">
            <div class="user-row-avatar" style="--user-accent: ${escapeHtml(friend.accentColor || DEFAULT_ACCENT_COLOR)}">
              ${renderAvatarHtml(friend)}
            </div>
            <span class="presence-dot hidden"></span>
          </div>
          <div class="chat-friend-info">
            <div class="chat-friend-top">
              <span class="chat-friend-name">${escapeHtml(friend.name)}</span>
              ${streakHtml}
              ${timeLabel ? `<span class="chat-friend-time">${escapeHtml(timeLabel)}</span>` : ""}
            </div>
            <div class="chat-friend-bottom">
              <span class="chat-friend-preview ${unread ? "is-unread" : ""}">${escapeHtml(previewText)}</span>
              ${unread ? `<span class="chat-unread-pill">${unread > 99 ? "99+" : unread}</span>` : ""}
            </div>
          </div>
        </button>
      `;
    })
    .join("");

  hydrateUserListPresence(chatsFriendsList, sorted);
}

function renderChatPeerHeader() {
  const peer = chatFriends.find((f) => f.id === activeChatPeerId);
  if (!peer) return;

  chatPeerAvatar.style.setProperty("--user-accent", peer.accentColor || DEFAULT_ACCENT_COLOR);
  chatPeerAvatar.innerHTML = renderAvatarHtml(peer);
  chatPeerName.textContent = peer.name;
  chatPeerSub.textContent = `@${peer.username}`;
  chatPeerDot.className = "presence-dot hidden";

  const streak = getEffectiveStreak(peer.id);
  if (streak.count > 0) {
    chatPeerStreak.textContent = `🔥 ${streak.count}d`;
    chatPeerStreak.className = `friend-streak-pill ${streak.state === "pending" ? "is-pending" : ""}`;
    chatPeerStreak.title =
      streak.state === "done"
        ? `${streak.count}-day streak active today!`
        : `${streak.count}-day streak — both send a message today to extend it!`;
  } else {
    chatPeerStreak.className = "friend-streak-pill hidden";
  }

  if (peer.discordId) {
    fetchLanyardPresenceCached(peer.discordId).then((presence) => {
      if (!presence || activeChatPeerId !== peer.id) return;
      const status = ["online", "idle", "dnd", "offline"].includes(presence.discord_status)
        ? presence.discord_status
        : "offline";
      chatPeerDot.className = `presence-dot presence-${status}`;
      const summary = summarizePresenceLine(presence);
      chatPeerSub.textContent = summary.text
        ? `@${peer.username} · ${summary.text}`
        : `@${peer.username}`;
    });
  }
}

function renderPendingMediaBar() {
  if (!pendingChatMedia) {
    chatPendingMediaEl.classList.add("hidden");
    chatPendingMediaEl.innerHTML = "";
    return;
  }

  const cfg = CATEGORY_CONFIG[pendingChatMedia.category] || CATEGORY_CONFIG.movies;
  chatPendingMediaEl.innerHTML = `
    <div class="chat-pending-chip">
      <span class="chat-pending-icon">${cfg.icon}</span>
      <div class="chat-pending-meta">
        <strong>${escapeHtml(pendingChatMedia.title)}</strong>
        ${pendingChatMedia.artist ? `<span>${escapeHtml(pendingChatMedia.artist)}</span>` : ""}
      </div>
      <button type="button" class="modal-close" id="clearPendingMediaBtn" title="Remove attachment">✕</button>
    </div>
  `;
  chatPendingMediaEl.classList.remove("hidden");
}

function renderSharedMediaCardHtml(media, isMine, msgId) {
  if (!media?.title) return "";
  const cfg = CATEGORY_CONFIG[media.category] || CATEGORY_CONFIG.movies;
  const isMusic = media.category === "music";
  const hasPoster = isSafeUrl(media.poster);
  const hasPreview = isMusic && isSafeUrl(media.previewUrl);
  const isPlaying = hasPreview && isTrackCurrentlyPlaying(media.previewUrl);
  const alreadySaved =
    !isMine && hasItemInMyCatalog(media.category, { title: media.title, artist: media.artist });

  return `
    <div class="chat-media-card">
      <div class="chat-media-poster ${isMusic ? "is-square" : ""}">
        ${
          hasPoster
            ? `<img src="${escapeHtml(media.poster)}" alt="${escapeHtml(media.title)}" loading="lazy" />`
            : `<span class="poster-fallback">${cfg.icon}</span>`
        }
        ${
          hasPreview
            ? `<button
                type="button"
                class="cover-play-btn chat-cover-play ${isPlaying ? "is-playing" : ""}"
                data-chat-preview="${escapeHtml(msgId)}"
                data-preview-key="${escapeHtml(media.previewUrl)}"
                aria-label="Play 30s preview"
              >${isPlaying ? "⏸" : "▶"}</button>`
            : ""
        }
      </div>
      <div class="chat-media-info">
        <div class="chat-media-cat">${cfg.icon} ${escapeHtml(cfg.name)}</div>
        <div class="chat-media-title">${escapeHtml(media.title)}</div>
        ${media.artist ? `<div class="chat-media-artist">${escapeHtml(media.artist)}</div>` : ""}
        ${media.subtitle ? `<div class="chat-media-sub">${escapeHtml(media.subtitle)}</div>` : ""}
        <div class="chat-media-footer">
          ${
            media.rating > 0
              ? `<span class="rating-badge ${getRatingClass(media.rating)}">${formatRating(media.rating)}/10</span>`
              : ""
          }
          ${
            !isMine
              ? `<button
                  type="button"
                  class="chat-media-save-btn ${alreadySaved ? "is-saved" : ""}"
                  data-chat-save-media="${escapeHtml(msgId)}"
                  ${alreadySaved ? "disabled" : ""}
                >${alreadySaved ? "✓ Saved" : `+ ${escapeHtml(cfg.statuses.plan)}`}</button>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function renderChatMessages(scrollToBottom = true) {
  if (!activeChatPeerId || !currentUser) return;
  const list = chatMessagesByPeer.get(activeChatPeerId) || [];

  if (!list.length) {
    chatMessagesList.innerHTML = `
      <div class="chat-empty-thread">
        <div class="empty-icon">👋</div>
        <p>No messages yet. Say hi or share a movie, game, or track with 📎!</p>
      </div>
    `;
    return;
  }

  chatMessagesList.innerHTML = list
    .map((msg) => {
      const isMine = msg.senderId === currentUser.id;
      const tickHtml = isMine
        ? `<span class="msg-tick ${msg.readAt ? "is-read" : ""}" title="${msg.readAt ? "Read" : "Sent"}">${
            msg.readAt ? "✓✓" : "✓"
          }</span>`
        : "";

      return `
        <div class="msg-row ${isMine ? "is-mine" : "is-theirs"}" data-msg-id="${escapeHtml(msg.id)}">
          <div class="msg-bubble ${isMine ? "is-mine" : "is-theirs"}">
            ${renderSharedMediaCardHtml(msg.sharedMedia, isMine, msg.id)}
            ${msg.body ? `<div class="msg-text">${escapeHtml(msg.body)}</div>` : ""}
            <div class="msg-meta">
              <span>${escapeHtml(formatMessageClock(msg.createdAt))}</span>
              ${tickHtml}
              ${
                isMine
                  ? `<button type="button" class="msg-del-btn" data-delete-msg="${escapeHtml(msg.id)}" title="Delete message">✕</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  syncAudioButtonsUI();

  if (scrollToBottom) {
    requestAnimationFrame(() => {
      chatMessagesList.scrollTop = chatMessagesList.scrollHeight;
    });
  }
}

async function selectChatPeer(peerId) {
  if (!currentUser || !peerId) return;
  activeChatPeerId = peerId;
  chatsShell.classList.add("has-active-chat");
  chatEmptyPane.classList.add("hidden");
  chatActivePane.classList.remove("hidden");

  renderChatsFriendsList();
  renderChatPeerHeader();
  renderPendingMediaBar();

  chatMessagesList.innerHTML = `<div class="list-empty-msg">Loading messages...</div>`;

  try {
    await ensureMyCatalogLoaded().catch(() => {});
    const msgs = await dbGetConversation(currentUser.id, peerId, 100);
    chatMessagesByPeer.set(peerId, msgs);

    if ((chatUnreadByPeer.get(peerId) || 0) > 0) {
      chatUnreadByPeer.delete(peerId);
      updateChatsUnreadBadge();
      renderChatsFriendsList();
      dbMarkConversationRead(currentUser.id, peerId).catch(() => {});
    }

    renderChatMessages(true);
    setTimeout(() => chatMessageInput?.focus(), 40);
  } catch (err) {
    chatMessagesList.innerHTML = `<div class="list-empty-msg">Failed to load conversation.</div>`;
    showToast(err?.message || "Could not load chat.", "error");
  }
}

async function loadChatsView(preselectPeerId = null) {
  if (!currentUser || !currentUserProfile) {
    chatsGuestState.classList.remove("hidden");
    chatsShell.classList.add("hidden");
    return;
  }

  chatsGuestState.classList.add("hidden");
  chatsShell.classList.remove("hidden");

  if (!chatRealtimeChannel || chatSubscribedUserId !== currentUser.id) {
    await initChatsRealtime(currentUser.id);
  } else {
    await refreshChatInboxState(currentUser.id);
  }

  const targetId = preselectPeerId || activeChatPeerId;
  const stillFriend = targetId && chatFriends.some((f) => f.id === targetId);

  if (stillFriend) {
    await selectChatPeer(targetId);
  } else {
    activeChatPeerId = null;
    chatsShell.classList.remove("has-active-chat");
    chatActivePane.classList.add("hidden");
    chatEmptyPane.classList.remove("hidden");
    renderChatsFriendsList();
  }
}

async function openChatWithUser(peerId) {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }
  activeChatPeerId = peerId;
  await navigateTo("chats");
}

// --- Share-to-Friend Modal (from Feed posts or Profile items) ---
async function openShareToChatModal(mediaSnapshot) {
  if (!currentUser) {
    openAuthModal("login");
    return;
  }
  if (!mediaSnapshot?.title) return;

  shareModalMedia = mediaSnapshot;
  shareChatNote.value = "";

  const cfg = CATEGORY_CONFIG[mediaSnapshot.category] || CATEGORY_CONFIG.movies;
  shareChatPreview.innerHTML = `
    <div class="chat-pending-chip">
      <span class="chat-pending-icon">${cfg.icon}</span>
      <div class="chat-pending-meta">
        <strong>${escapeHtml(mediaSnapshot.title)}</strong>
        <span>${escapeHtml([mediaSnapshot.artist, mediaSnapshot.subtitle].filter(Boolean).join(" · ") || cfg.name)}</span>
      </div>
    </div>
  `;

  shareChatFriendsList.innerHTML = `<div class="list-empty-msg">Loading mutual friends...</div>`;
  openModal(shareChatModal);

  await refreshChatInboxState(currentUser.id);

  if (!chatFriends.length) {
    shareChatFriendsList.innerHTML = `
      <div class="list-empty-msg">
        No mutual friends yet. Follow someone who follows you back to message them!
      </div>
    `;
    return;
  }

  shareChatFriendsList.innerHTML = chatFriends
    .sort((a, b) => a.username.localeCompare(b.username))
    .map(
      (f) => `
      <div class="user-row">
        <div class="user-row-main" style="cursor: default;">
          <div class="user-row-avatar" style="--user-accent: ${escapeHtml(f.accentColor || DEFAULT_ACCENT_COLOR)}">
            ${renderAvatarHtml(f)}
          </div>
          <div class="user-row-info">
            <div class="user-row-name">${escapeHtml(f.name)}</div>
            <div class="user-row-handle">@${escapeHtml(f.username)}</div>
          </div>
        </div>
        <button type="button" class="btn-primary btn-sm" data-send-share-to="${escapeHtml(f.id)}">
          Send
        </button>
      </div>
    `
    )
    .join("");
}

// --- Attach Media from Own Catalog Modal ---
async function openChatAttachModal() {
  if (!currentUser) return;
  chatAttachSearch.value = "";
  chatAttachList.innerHTML = `<div class="list-empty-msg">Loading your catalog...</div>`;
  openModal(chatAttachModal);
  await ensureMyCatalogLoaded();
  renderChatAttachList();
  setTimeout(() => chatAttachSearch.focus(), 50);
}

function renderChatAttachList() {
  const query = chatAttachSearch.value.trim().toLowerCase();
  const all = [];
  Object.keys(CATEGORY_CONFIG).forEach((cat) => {
    (myCatalog?.[cat] || []).forEach((item) => {
      all.push({ category: cat, item });
    });
  });

  const filtered = all
    .filter(({ item }) => {
      if (!query) return true;
      return (
        item.title.toLowerCase().includes(query) ||
        (item.artist || "").toLowerCase().includes(query) ||
        (item.genre || "").toLowerCase().includes(query)
      );
    })
    .slice(0, 40);

  if (!filtered.length) {
    chatAttachList.innerHTML = `<div class="list-empty-msg">No titles found in your catalog.</div>`;
    return;
  }

  chatAttachList.innerHTML = filtered
    .map(({ category, item }, idx) => {
      const cfg = CATEGORY_CONFIG[category];
      const hasPoster = isSafeUrl(item.poster);
      return `
        <button type="button" class="lookup-item" data-attach-cat="${category}" data-attach-id="${escapeHtml(item.id)}" data-idx="${idx}">
          <div class="lookup-thumb ${category === "music" ? "is-square" : ""}">
            ${hasPoster ? `<img src="${escapeHtml(item.poster)}" alt="" loading="lazy" />` : `<span>${cfg.icon}</span>`}
          </div>
          <div class="lookup-meta">
            <div class="lookup-title">${escapeHtml(item.title)}</div>
            <div class="lookup-sub">${cfg.icon} ${escapeHtml([item.artist, item.year, item.rating > 0 ? `★ ${item.rating}/10` : ""].filter(Boolean).join(" · ") || cfg.name)}</div>
          </div>
        </button>
      `;
    })
    .join("");
}

// --- Cross-App Button Sync (Profile, Item View Modal, Feed Posts) ---
function syncProfileMessageButton() {
  if (!messageProfileBtn) return;
  const canMsg = Boolean(
    currentUser &&
      viewedProfile &&
      !isOwner &&
      getRelationTo(viewedProfile.id) === "friend"
  );
  messageProfileBtn.classList.toggle("hidden", !canMsg);
}

function syncItemViewShareButton(item) {
  if (!viewItemShareChatBtn) return;
  viewItemShareChatBtn.classList.toggle("hidden", !Boolean(currentUser && item));
}

function injectFeedShareButtons() {
  if (!currentUser || !feedList) return;
  feedList.querySelectorAll(".feed-card[data-post-id]").forEach((card) => {
    const actions = card.querySelector(".feed-footer-actions");
    if (!actions || actions.querySelector("[data-share-post-dm]")) return;
    const postId = card.dataset.postId;
    const post = (typeof feedPosts !== "undefined" ? feedPosts : []).find((p) => p.id === postId);
    if (!post || !post.title) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "feed-action-btn";
    btn.dataset.sharePostDm = postId;
    btn.title = "Send to a friend in Chats";
    btn.innerHTML = "📨 <span>Send</span>";
    actions.appendChild(btn);
  });
}

// --- Event Listeners ---
chatsGuestLoginBtn?.addEventListener("click", () => openAuthModal("login"));
chatsGuestRegisterBtn?.addEventListener("click", () => openAuthModal("register"));

chatsFriendSearch?.addEventListener("input", renderChatsFriendsList);

chatsFriendsList?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-chat-peer]");
  if (!btn) return;
  selectChatPeer(btn.dataset.chatPeer);
});

chatBackBtn?.addEventListener("click", () => {
  activeChatPeerId = null;
  chatsShell.classList.remove("has-active-chat");
  chatActivePane.classList.add("hidden");
  chatEmptyPane.classList.remove("hidden");
  renderChatsFriendsList();
});

chatPeerHeaderBtn?.addEventListener("click", () => {
  const peer = chatFriends.find((f) => f.id === activeChatPeerId);
  if (peer) openUserProfile(peer.username);
});

chatAttachBtn?.addEventListener("click", openChatAttachModal);

chatPendingMediaEl?.addEventListener("click", (e) => {
  if (e.target.id === "clearPendingMediaBtn") {
    pendingChatMedia = null;
    renderPendingMediaBar();
  }
});

chatComposerForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !activeChatPeerId) return;

  const text = chatMessageInput.value.trim();
  const media = pendingChatMedia;
  if (!text && !media) return;

  chatSendBtn.disabled = true;
  try {
    const sent = await dbSendMessage(currentUser.id, activeChatPeerId, text, media);
    chatMessageInput.value = "";
    pendingChatMedia = null;
    renderPendingMediaBar();

    const list = chatMessagesByPeer.get(activeChatPeerId) || [];
    if (!list.some((m) => m.id === sent.id)) {
      list.push(sent);
      chatMessagesByPeer.set(activeChatPeerId, list);
    }
    chatLastMsgByPeer.set(activeChatPeerId, sent);

    renderChatMessages(true);
    renderChatsFriendsList();

    dbGetFriendStreaks(currentUser.id)
      .then((streaks) => {
        chatStreaksByPeer = streaks;
        renderChatsFriendsList();
        renderChatPeerHeader();
      })
      .catch(() => {});
  } catch (err) {
    showToast(err?.message || "Failed to send message.", "error");
  } finally {
    chatSendBtn.disabled = false;
    chatMessageInput.focus();
  }
});

chatMessagesList?.addEventListener("click", async (e) => {
  const playBtn = e.target.closest("[data-chat-preview]");
  if (playBtn) {
    const msgId = playBtn.dataset.chatPreview;
    const msg = (chatMessagesByPeer.get(activeChatPeerId) || []).find((m) => m.id === msgId);
    if (msg?.sharedMedia && isSafeUrl(msg.sharedMedia.previewUrl)) {
      togglePreviewAudio({
        id: `chat-${msg.id}`,
        title: msg.sharedMedia.title,
        artist: msg.sharedMedia.artist,
        poster: msg.sharedMedia.poster,
        previewUrl: msg.sharedMedia.previewUrl,
      });
    }
    return;
  }

  const saveBtn = e.target.closest("[data-chat-save-media]");
  if (saveBtn) {
    const msgId = saveBtn.dataset.chatSaveMedia;
    const msg = (chatMessagesByPeer.get(activeChatPeerId) || []).find((m) => m.id === msgId);
    const media = msg?.sharedMedia;
    if (!media || !CATEGORY_CONFIG[media.category]) return;

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    try {
      const mine = await ensureMyCatalogLoaded();
      if (hasItemInMyCatalog(media.category, media)) {
        saveBtn.textContent = "✓ Saved";
        saveBtn.classList.add("is-saved");
        return;
      }

      const yearMatch = (media.subtitle || "").match(/\b(18|19|20)\d{2}\b/);
      const genrePart = (media.subtitle || "")
        .split("·")
        .map((s) => s.trim())
        .filter((s) => s && !/^(18|19|20)\d{2}$/.test(s))
        .join(", ");

      const created = await dbCreateMediaItem(currentUser.id, media.category, {
        title: media.title,
        artist: media.artist || "",
        year: yearMatch ? Number(yearMatch[0]) : null,
        genre: genrePart,
        rating: 0,
        status: "plan",
        poster: media.poster || "",
        previewUrl: media.previewUrl || "",
        review: "",
      });

      if (mine && mine[media.category]) {
        mine[media.category].unshift(created);
      }
      saveBtn.textContent = "✓ Saved";
      saveBtn.classList.add("is-saved");
      showToast(`Added "${media.title}" to ${CATEGORY_CONFIG[media.category].statuses.plan}`, "success");
    } catch {
      saveBtn.disabled = false;
      saveBtn.textContent = `+ ${CATEGORY_CONFIG[media.category].statuses.plan}`;
      showToast("Failed to save item.", "error");
    }
    return;
  }

  const delBtn = e.target.closest("[data-delete-msg]");
  if (delBtn) {
    const msgId = delBtn.dataset.deleteMsg;
    delBtn.disabled = true;
    try {
      await dbDeleteMessage(msgId);
      handleRealtimeMessageDelete({
        id: msgId,
        sender_id: currentUser.id,
        recipient_id: activeChatPeerId,
      });
    } catch {
      delBtn.disabled = false;
      showToast("Could not delete message.", "error");
    }
  }
});

// Profile "💬 Message" button
messageProfileBtn?.addEventListener("click", () => {
  if (viewedProfile) openChatWithUser(viewedProfile.id);
});

// Item view modal "📨 Send" button
viewItemShareChatBtn?.addEventListener("click", () => {
  if (!activeViewItem) return;
  const snapshot = buildMediaSnapshot(activeTab, activeViewItem);
  closeModal(itemViewModal);
  openShareToChatModal(snapshot);
});

// Feed post "📨 Send" button
feedList?.addEventListener("click", (e) => {
  const shareBtn = e.target.closest("[data-share-post-dm]");
  if (!shareBtn) return;
  const post = (typeof feedPosts !== "undefined" ? feedPosts : []).find(
    (p) => p.id === shareBtn.dataset.sharePostDm
  );
  if (!post) return;
  openShareToChatModal(buildMediaSnapshot(post.category, post));
});

// Share modal actions
shareChatFriendsList?.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-send-share-to]");
  if (!btn || !currentUser || !shareModalMedia) return;

  const friendId = btn.dataset.sendShareTo;
  btn.disabled = true;
  btn.textContent = "Sending...";
  try {
    const note = shareChatNote.value.trim();
    await dbSendMessage(currentUser.id, friendId, note, shareModalMedia);
    btn.textContent = "✓ Sent";
    btn.className = "btn-secondary btn-sm";
    showToast("Sent to friend!", "success");
  } catch (err) {
    btn.disabled = false;
    btn.textContent = "Send";
    showToast(err?.message || "Failed to send.", "error");
  }
});

// Attach from catalog modal actions
chatAttachSearch?.addEventListener("input", renderChatAttachList);

chatAttachList?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-attach-id]");
  if (!btn) return;
  const cat = btn.dataset.attachCat;
  const id = btn.dataset.attachId;
  const item = (myCatalog?.[cat] || []).find((x) => x.id === id);
  if (!item) return;

  pendingChatMedia = buildMediaSnapshot(cat, item);
  renderPendingMediaBar();
  closeModal(chatAttachModal);
  chatMessageInput?.focus();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal(shareChatModal);
    closeModal(chatAttachModal);
  }
});

// --- Clean Hooks into Existing App & Feed Without Editing app.js / feed.js ---
(function wireChatHooks() {
  if (typeof navigateTo === "function") {
    const _origNavigateTo = navigateTo;
    navigateTo = async function (view, opts) {
      const res = await _origNavigateTo(view, opts);
      if (view === "chats") {
        await loadChatsView();
      }
      return res;
    };
  }

  if (typeof renderProfileSocialUI === "function") {
    const _origRenderProfileSocialUI = renderProfileSocialUI;
    renderProfileSocialUI = function () {
      _origRenderProfileSocialUI();
      syncProfileMessageButton();
    };
  }

  if (typeof openItemViewModal === "function") {
    const _origOpenItemViewModal = openItemViewModal;
    openItemViewModal = function (item) {
      _origOpenItemViewModal(item);
      syncItemViewShareButton(item);
    };
  }

  if (typeof renderFeedList === "function") {
    const _origRenderFeedList = renderFeedList;
    renderFeedList = function () {
      _origRenderFeedList();
      injectFeedShareButtons();
    };
  }

  sb.auth.onAuthStateChange((event, session) => {
    const uid = session?.user?.id || null;
    if (uid) {
      initChatsRealtime(uid);
      if (activeView === "chats") {
        loadChatsView();
      }
    } else {
      stopChatsRealtime();
      if (activeView === "chats") {
        loadChatsView();
      }
    }
  });

  if (currentUser?.id) {
    initChatsRealtime(currentUser.id);
  }
  if (activeView === "chats") {
    loadChatsView();
  }
  syncProfileMessageButton();
  injectFeedShareButtons();
})();
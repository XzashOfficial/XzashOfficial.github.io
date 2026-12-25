// Авторизация только по никнейму и паролю (без поля почты в интерфейсе)
const AUTH_INTERNAL_DOMAIN = "xzashdiary.com";
const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

function normalizeUsername(raw) {
  return String(raw || "").trim().toLowerCase();
}

function usernameToInternalEmail(username) {
  return `${username}@${AUTH_INTERNAL_DOMAIN}`;
}

function translateAuthError(error) {
  const msg = String(error?.message || "").toLowerCase();
  if (msg.includes("invalid login credentials")) {
    return "Неверный никнейм или пароль.";
  }
  if (msg.includes("already registered") || msg.includes("already been registered")) {
    return "Этот никнейм уже занят. Выбери другой или перейди во «Вход».";
  }
  if (msg.includes("password") && msg.includes("6")) {
    return "Пароль должен быть не короче 6 символов.";
  }
  if (msg.includes("email not confirmed")) {
    return "В Supabase не отключён Confirm email — выключи его в Authentication → Providers.";
  }
  if (msg.includes("rate limit")) {
    return "Слишком много попыток подряд. Подожди минуту и попробуй снова.";
  }
  return error?.message || "Не удалось выполнить запрос. Проверь подключение к сети.";
}

async function authGetCurrentUser() {
  const { data, error } = await sb.auth.getSession();
  if (error) return null;
  return data?.session?.user || null;
}

async function authSignUp(rawUsername, password, rawDisplayName = "") {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error("Никнейм: 3–24 символа, только латинские буквы, цифры и _");
  }
  if (!password || password.length < 6) {
    throw new Error("Пароль должен быть не короче 6 символов.");
  }

  const displayName = String(rawDisplayName || "").trim() || rawUsername.trim();
  const { data, error } = await sb.auth.signUp({
    email: usernameToInternalEmail(username),
    password,
    options: {
      data: {
        username,
        display_name: displayName,
      },
    },
  });

  if (error) {
    throw new Error(translateAuthError(error));
  }
  if (!data?.session) {
    throw new Error("Аккаунт создан, но вход не выполнен: проверь, что Confirm email отключён в Supabase.");
  }

  return { user: data.user, username };
}

async function authSignIn(rawUsername, password) {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error("Введи корректный никнейм (латиница, цифры и _).");
  }
  if (!password) {
    throw new Error("Введи пароль.");
  }

  const { data, error } = await sb.auth.signInWithPassword({
    email: usernameToInternalEmail(username),
    password,
  });

  if (error) {
    throw new Error(translateAuthError(error));
  }
  return { user: data.user, username };
}

async function authSignOut() {
  const { error } = await sb.auth.signOut();
  if (error) throw new Error(translateAuthError(error));
}
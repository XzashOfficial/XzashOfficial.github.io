// Username + password authentication (no email field exposed in UI)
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
    return "Invalid username or password.";
  }
  if (msg.includes("already registered") || msg.includes("already been registered")) {
    return "This username is already taken. Choose another or switch to Sign In.";
  }
  if (msg.includes("password") && msg.includes("6")) {
    return "Password must be at least 6 characters long.";
  }
  if (msg.includes("email not confirmed")) {
    return "Confirm email is still enabled in Supabase — disable it in Authentication → Providers.";
  }
  if (msg.includes("rate limit")) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  return error?.message || "Request failed. Please check your internet connection.";
}

async function authGetCurrentUser() {
  const { data, error } = await sb.auth.getSession();
  if (error) return null;
  return data?.session?.user || null;
}

async function authSignUp(rawUsername, password, rawDisplayName = "") {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error("Username must be 3–24 characters (letters, numbers, and _ only).");
  }
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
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
    throw new Error("Account created, but sign-in failed: make sure Confirm email is disabled in Supabase.");
  }

  return { user: data.user, username };
}

async function authSignIn(rawUsername, password) {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username)) {
    throw new Error("Please enter a valid username (letters, numbers, and _).");
  }
  if (!password) {
    throw new Error("Please enter your password.");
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
const TOKEN_KEY = "auth_token";
const USER_ID_KEY = "user_id";

export function setAuth(token: string, userId: number) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_ID_KEY, userId.toString());
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUserId() {
  const id = localStorage.getItem(USER_ID_KEY);
  return id ? parseInt(id) : null;
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
}

export function isAuthenticated() {
  return !!getToken();
}

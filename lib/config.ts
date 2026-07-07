// Server-only base URL — never exposed to the browser.
export const API_BASE_URL =
  process.env.API_BASE_URL || "http://localhost:8000";

export const AUTH_COOKIE = "auth_token";
export const AUTH_COOKIE_MAX_AGE = 60 * 60; // 1h — matches backend access_token_expire_minutes

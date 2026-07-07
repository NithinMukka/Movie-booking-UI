import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL, AUTH_COOKIE, AUTH_COOKIE_MAX_AGE } from "@/lib/config";

// Register + auto-login: create the user, then immediately exchange creds
// for a JWT and set the cookie so the user lands on / already signed in.
export async function POST(req: NextRequest) {
  const { name, email, password } = await req.json();

  const reg = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
    cache: "no-store",
  });
  const regBody = await reg.json().catch(() => ({}));
  if (!reg.ok) {
    return NextResponse.json(
      { detail: regBody?.detail || "Register failed" },
      { status: reg.status },
    );
  }

  const form = new URLSearchParams({ username: email, password });
  const login = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
  });
  const loginBody = await login.json().catch(() => ({}));
  if (!login.ok) {
    return NextResponse.json({ ok: true, needsLogin: true });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: AUTH_COOKIE,
    value: loginBody.access_token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
  });
  return res;
}

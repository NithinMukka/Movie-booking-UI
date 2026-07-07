import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL, AUTH_COOKIE, AUTH_COOKIE_MAX_AGE } from "@/lib/config";

// Proxy login: FE sends JSON {email, password}; backend expects the
// OAuth2PasswordRequestForm form-encoded body. On success we drop the JWT
// into an httpOnly cookie so the browser never handles it directly.
export async function POST(req: NextRequest) {
  const { email, password } = await req.json();

  const form = new URLSearchParams({ username: email, password });
  const upstream = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
    cache: "no-store",
  });

  const body = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    return NextResponse.json(
      { detail: body?.detail || "Login failed" },
      { status: upstream.status },
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: AUTH_COOKIE,
    value: body.access_token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
  });
  return res;
}

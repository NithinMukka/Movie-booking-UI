// Server-side fetch: reads the httpOnly auth cookie, forwards Bearer to the
// backend. Use ONLY from Server Components / Route Handlers.
import { cookies } from "next/headers";
import { API_BASE_URL, AUTH_COOKIE } from "./config";

export type ApiError = { status: number; detail: string };

export async function serverFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!res.ok) throw { status: res.status, detail: await detail(res) } as ApiError;
  return (await res.json()) as T;
}

async function detail(res: Response): Promise<string> {
  try {
    const b = await res.json();
    return typeof b?.detail === "string" ? b.detail : JSON.stringify(b);
  } catch {
    return res.statusText;
  }
}

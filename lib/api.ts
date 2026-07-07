// Client-side fetch wrapper. Calls hit /api/proxy/<path> which forwards to
// the backend with the auth cookie attached — so the browser never sees the
// JWT or the backend URL.
export type ApiError = { status: number; detail: string };

export async function api<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`/api/proxy${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const b = await res.json();
      if (typeof b?.detail === "string") detail = b.detail;
    } catch {}
    throw { status: res.status, detail } as ApiError;
  }
  return (await res.json()) as T;
}

// Catch-all backend proxy for the browser.
//
// Reads the httpOnly auth cookie and forwards the request to the FastAPI
// backend with an Authorization: Bearer header. This way the JWT lives only
// in an httpOnly cookie the browser can't read, and Client Components can
// call `api("/whatever/", ...)` without knowing the backend URL.
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL, AUTH_COOKIE } from "@/lib/config";

async function forward(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await ctx.params;
  const url = new URL(req.url);
  const target = `${API_BASE_URL}/${path.join("/")}${url.search}`;

  const token = (await cookies()).get(AUTH_COOKIE)?.value;

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const body =
    req.method === "GET" || req.method === "HEAD"
      ? undefined
      : await req.arrayBuffer();

  const upstream = await fetch(target, {
    method: req.method,
    headers,
    body,
    cache: "no-store",
  });

  // Strip hop-by-hop / encoding headers so Next can re-serialize cleanly.
  const respHeaders = new Headers();
  const upstreamCT = upstream.headers.get("content-type");
  if (upstreamCT) respHeaders.set("Content-Type", upstreamCT);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: respHeaders,
  });
}

export {
  forward as GET,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};

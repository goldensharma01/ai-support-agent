import { NextResponse } from "next/server";

/**
 * When `INGEST_API_SECRET` is set, require matching `x-ingest-secret` header
 * for demo-protected server routes (ingest, knowledge, RAG chat, tickets,
 * analytics, automation test).
 */
export function requireIngestSecret(request: Request): NextResponse | null {
  const secret = process.env.INGEST_API_SECRET;
  if (!secret) return null;

  const adminToken =
    process.env.ADMIN_ACCESS_TOKEN ||
    process.env.ADMIN_PASSWORD ||
    (process.env.NODE_ENV === "production" ? "" : "admin123");
  const cookie = request.headers.get("cookie") ?? "";
  const adminCookie = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("admin_access_token="))
    ?.slice("admin_access_token=".length);
  const decodedAdminCookie = adminCookie
    ? decodeURIComponent(adminCookie)
    : "";
  if (adminToken && decodedAdminCookie === adminToken) return null;

  const header = request.headers.get("x-ingest-secret");
  if (header !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

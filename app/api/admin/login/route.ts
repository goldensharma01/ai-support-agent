import { NextResponse } from "next/server";

export const runtime = "nodejs";

function getAdminCredentials() {
  const username = process.env.ADMIN_USERNAME || "admin";
  const password =
    process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_ACCESS_TOKEN ||
    process.env.INGEST_API_SECRET ||
    (process.env.NODE_ENV === "production" ? "" : "admin123");
  const sessionToken = process.env.ADMIN_ACCESS_TOKEN || password;

  return { username, password, sessionToken };
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const credentials = getAdminCredentials();

  if (
    !credentials.password ||
    !credentials.sessionToken ||
    username !== credentials.username ||
    password !== credentials.password
  ) {
    return NextResponse.redirect(new URL("/admin/login?error=1", request.url), 303);
  }

  const response = NextResponse.redirect(new URL("/admin", request.url), 303);
  response.cookies.set("admin_access_token", credentials.sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: 60 * 60 * 8,
  });

  return response;
}

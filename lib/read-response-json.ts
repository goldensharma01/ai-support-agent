/**
 * Read fetch Response as JSON with clear errors when body is empty or not JSON
 * (avoids cryptic "Unexpected end of JSON input" in the browser).
 */
export async function readResponseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text.trim()) {
    const authHint =
      res.status === 401
        ? "401: missing/wrong x-ingest-secret if INGEST_API_SECRET is set in .env.local."
        : "";
    const generic =
      res.status >= 500
        ? "Empty server response — check the terminal running `next dev` and .env (Supabase keys, migrations)."
        : `Empty response (HTTP ${res.status}). Same project par dev server chal raha hai?`;
    throw new Error([generic, authHint].filter(Boolean).join(" "));
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Invalid JSON (HTTP ${res.status}): ${text.slice(0, 180)}${text.length > 180 ? "…" : ""}`,
    );
  }
}

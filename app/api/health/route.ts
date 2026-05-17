import { NextResponse } from "next/server";

type HealthPayload = {
  ok: boolean;
  checks: {
    nextPublicSupabaseUrl: boolean;
    nextPublicSupabaseAnonKey: boolean;
    supabaseServiceRoleKey: boolean;
    aiApiKey: boolean;
    n8nWebhookUrl: boolean;
  };
  supabaseAuthReachable: boolean | null;
  message?: string;
};

function getAiProvider() {
  return (process.env.AI_PROVIDER ?? "openai").toString().toLowerCase();
}

function hasAiApiKey() {
  const provider = getAiProvider();
  if (provider === "groq") {
    return Boolean(process.env.GROQ_API_KEY?.length);
  }
  return Boolean(process.env.OPENAI_API_KEY?.length);
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const n8n = process.env.N8N_WEBHOOK_URL;

  const checks = {
    nextPublicSupabaseUrl: Boolean(url?.length),
    nextPublicSupabaseAnonKey: Boolean(anon?.length),
    supabaseServiceRoleKey: Boolean(service?.length),
    aiApiKey: hasAiApiKey(),
    n8nWebhookUrl: Boolean(n8n?.length),
  };

  let supabaseAuthReachable: boolean | null = null;

  if (url && anon) {
    try {
      const authUrl = new URL("/auth/v1/health", url.replace(/\/$/, ""));
      const res = await fetch(authUrl, {
        headers: { apikey: anon, Authorization: `Bearer ${anon}` },
        cache: "no-store",
      });
      supabaseAuthReachable = res.ok;
    } catch {
      supabaseAuthReachable = false;
    }
  }

  const coreReady =
    checks.nextPublicSupabaseUrl &&
    checks.nextPublicSupabaseAnonKey &&
    supabaseAuthReachable === true;

  const payload: HealthPayload = {
    ok: coreReady,
    checks,
    supabaseAuthReachable,
    message: coreReady
      ? "Supabase reachable; anon + URL configured."
      : "Configure .env.local (see .env.example) and ensure Supabase project is active.",
  };

  return NextResponse.json(payload);
}

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

type RatingBody = {
  sessionId?: string;
  messageIndex?: number;
  rating?: string;
};

export async function POST(request: Request) {
  let body: RatingBody;
  try {
    body = (await request.json()) as RatingBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  const messageIndex = Number(body.messageIndex);
  const rating = body.rating === "positive" || body.rating === "negative"
    ? body.rating
    : null;

  if (!sessionId) {
    return NextResponse.json({ error: "`sessionId` is required" }, { status: 400 });
  }

  if (!Number.isInteger(messageIndex) || messageIndex < 0) {
    return NextResponse.json(
      { error: "`messageIndex` must be a non-negative integer" },
      { status: 400 },
    );
  }

  if (!rating) {
    return NextResponse.json(
      { error: "`rating` must be positive or negative" },
      { status: 400 },
    );
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("message_ratings").insert({
    session_id: sessionId,
    message_index: messageIndex,
    rating,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

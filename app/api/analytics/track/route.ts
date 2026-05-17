import { NextResponse } from "next/server";
import { logSupportEvent } from "@/lib/analytics/log-event";

type TrackBody = {
  eventType?: string;
  visitorId?: string;
  pagePath?: string;
};

/** Public endpoint for homepage visit tracking (no ingest secret). */
export async function POST(request: Request) {
  let body: TrackBody;
  try {
    body = (await request.json()) as TrackBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.eventType !== "page_visit") {
    return NextResponse.json(
      { error: "Only page_visit is allowed on this route" },
      { status: 400 },
    );
  }

  const visitorId =
    typeof body.visitorId === "string" ? body.visitorId.trim() : "";
  if (!visitorId) {
    return NextResponse.json({ error: "`visitorId` is required" }, { status: 400 });
  }

  await logSupportEvent({
    eventType: "page_visit",
    visitorId,
    pagePath: typeof body.pagePath === "string" ? body.pagePath : "/",
    metadata: { userAgent: request.headers.get("user-agent") ?? undefined },
  });

  return NextResponse.json({ ok: true });
}

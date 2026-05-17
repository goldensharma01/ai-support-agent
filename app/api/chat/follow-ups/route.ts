import { NextResponse } from "next/server";
import OpenAI from "openai";

type FollowUpBody = {
  question?: string;
  answer?: string;
};

function parseSuggestions(content: string): string[] {
  try {
    const parsed = JSON.parse(content) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 3);
    }
  } catch {
    // Fall back to line parsing below.
  }

  return content
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*\d.\s"']+/, "").replace(/["']$/, "").trim())
    .filter(Boolean)
    .slice(0, 3);
}

export async function POST(request: Request) {
  let body: FollowUpBody;
  try {
    body = (await request.json()) as FollowUpBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";

  if (!question || !answer) {
    return NextResponse.json(
      { error: "`question` and `answer` are required" },
      { status: 400 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ suggestions: [] });
  }

  const client = new OpenAI({ apiKey });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
    temperature: 0.3,
    messages: [
      {
        role: "user",
        content: `Based on this Q&A, suggest 3 short follow-up questions the user might ask.
Return as JSON array of strings.

Question: ${question}

Answer: ${answer}`,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content ?? "[]";
  return NextResponse.json({ suggestions: parseSuggestions(content) });
}

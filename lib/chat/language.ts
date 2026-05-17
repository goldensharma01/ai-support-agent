import OpenAI from "openai";

export type SupportedLanguageCode = "en" | "hi" | "hinglish" | "ta" | "te" | "bn";

const supportedLanguages: Record<SupportedLanguageCode, string> = {
  en: "English",
  hi: "Hindi",
  hinglish: "Hinglish",
  ta: "Tamil",
  te: "Telugu",
  bn: "Bengali",
};

function normalizeLanguageCode(value: string): SupportedLanguageCode {
  const code = value.trim().toLowerCase().replace(/[`'".\s]/g, "");
  if (code === "hi-en" || code === "hien" || code === "hinglish") return "hinglish";
  if (code === "hi") return "hi";
  if (code === "ta") return "ta";
  if (code === "te") return "te";
  if (code === "bn") return "bn";
  return "en";
}

export function languageName(code: SupportedLanguageCode): string {
  return supportedLanguages[code];
}

export async function detectUserLanguage(message: string): Promise<SupportedLanguageCode> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return "en";

  const client = new OpenAI({ apiKey });
  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini",
    temperature: 0,
    messages: [
      {
        role: "user",
        content: `Detect the language of this text and respond ONLY with the ISO language code (e.g. 'hi' for Hindi, 'en' for English): ${message}

Supported outputs: en, hi, hinglish, ta, te, bn.`,
      },
    ],
  });

  return normalizeLanguageCode(completion.choices[0]?.message?.content ?? "en");
}

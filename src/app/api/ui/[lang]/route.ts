import { openai } from "@ai-sdk/openai";
import { generateText, Output } from "ai";
import { z } from "zod";
import { isLang } from "@/utils/language";
import { MESSAGES, type Messages } from "@/utils/messages";

export const maxDuration = 60;

const en = MESSAGES.en!;
const schema = z.object(Object.fromEntries(Object.keys(en).map((key) => [key, z.string()])));

/** Textos de la aplicación en un idioma. Se traducen una vez y la CDN los sirve a todo el mundo durante un mes. */
export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) return Response.json({ error: "unknown_language" }, { status: 404 });

  const headers = { "Cache-Control": "public, max-age=86400", "CDN-Cache-Control": "public, max-age=2592000, stale-while-revalidate=2592000" };
  if (MESSAGES[lang]) return Response.json(MESSAGES[lang], { headers });

  try {
    const { output } = await generateText({
      model: openai("gpt-5.2-2025-12-11"),
      system: `Translate the interface texts of a journaling app for language learners from English to "${lang}" (ISO 639-1). Friendly and concise. Keep {n} exactly as it is.`,
      prompt: JSON.stringify(en),
      output: Output.object({ schema }),
      maxRetries: 1,
    });
    return Response.json(output as Messages, { headers });
  } catch (error) {
    console.error("[ui]", error instanceof Error ? error.message : error);
    return Response.json({ error: "ai_error" }, { status: 502 });
  }
}

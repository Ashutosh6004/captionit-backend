import OpenAI from "openai";
import { SYSTEM_PROMPT } from "../prompts/index.js";
import type { CaptionsResponse, SingleCaptionResponse } from "../types/index.js";

export class ServiceError extends Error {
  constructor(
    public readonly httpStatus: number,
    message: string
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new Error(
      "[openrouter] OPENROUTER_API_KEY is not set — add it to your .env file"
    );
  }
  return key;
}

const client = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: getApiKey(),
  defaultHeaders: {
    "HTTP-Referer": "https://captionit.app",
    "X-Title": "Caption It",
  },
});

const MODEL_ID =
  process.env.MODEL_ID ?? "meta-llama/llama-3.2-90b-vision-instruct";

const TIMEOUT_MS = 30_000;

function stripMarkdownFences(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
}

async function callModel(
  photo: string,
  userPrompt: string
): Promise<unknown> {
  // Log image size without logging any image data
  const sizeKb = Math.round((photo.length * 3) / 4 / 1024);
  console.log("[openrouter] model=%s image=%dkb", MODEL_ID, sizeKb);

  let rawText: string;

  try {
    const response = await client.chat.completions.create(
      {
        model: MODEL_ID,
        max_tokens: 512,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${photo}` },
              },
              { type: "text", text: userPrompt },
            ],
          },
        ],
      },
      { signal: AbortSignal.timeout(TIMEOUT_MS) }
    );

    rawText = response.choices[0]?.message?.content ?? "";
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.error("[openrouter] Timed out after %dms", TIMEOUT_MS);
      throw new ServiceError(504, "Caption generation timed out; please try again");
    }
    console.error(
      "[openrouter] API error:",
      err instanceof Error ? err.message : String(err)
    );
    throw new ServiceError(502, "Caption generation temporarily unavailable");
  }

  // First parse attempt
  try {
    return JSON.parse(rawText);
  } catch {
    // Model occasionally wraps response in markdown fences — strip and retry
    const cleaned = stripMarkdownFences(rawText);
    try {
      return JSON.parse(cleaned);
    } catch {
      console.error(
        "[openrouter] Unparseable response (first 200 chars): %s",
        rawText.slice(0, 200)
      );
      throw new ServiceError(502, "Caption format error; please try again");
    }
  }
}

export async function generateCaptions(
  photo: string,
  userPrompt: string
): Promise<CaptionsResponse> {
  const parsed = await callModel(photo, userPrompt) as Record<string, unknown>;

  if (
    typeof parsed.short !== "string" ||
    typeof parsed.medium !== "string" ||
    typeof parsed.long !== "string"
  ) {
    console.error(
      "[openrouter] Missing keys in response: %s",
      JSON.stringify(parsed).slice(0, 200)
    );
    throw new ServiceError(502, "Caption format error; please try again");
  }

  return {
    short: parsed.short,
    medium: parsed.medium,
    long: parsed.long,
  };
}

export async function regenerateCaption(
  photo: string,
  userPrompt: string
): Promise<SingleCaptionResponse> {
  const parsed = await callModel(photo, userPrompt) as Record<string, unknown>;

  if (typeof parsed.caption !== "string") {
    console.error(
      "[openrouter] Missing caption key in response: %s",
      JSON.stringify(parsed).slice(0, 200)
    );
    throw new ServiceError(502, "Caption format error; please try again");
  }

  return { caption: parsed.caption };
}

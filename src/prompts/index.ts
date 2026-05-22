import type { CaptionLength, GenerateCaptionsRequest } from "../types/index.js";

export const SYSTEM_PROMPT = `You write captions for personal photos. Your captions are thoughtful, specific, and human — they sound like something a real person with good taste would write, not like AI output.

Hard rules:
- Never use these words or phrases: "vibes," "main character," "living my best life," "soft launch," "era" (as in "my X era"), "unmatched," "iconic," "slay," "the assignment," "rent-free," "obsessed," "hits different," "no thoughts," "lowkey," "highkey," "it's giving," "understood the assignment," "chef's kiss."
- No hashtags. No emojis unless the tone explicitly calls for one, and then only one, placed thoughtfully.
- No exclamation points unless the tone is genuinely celebratory.
- Avoid generic praise words: "beautiful," "amazing," "perfect," "stunning," "gorgeous," "incredible." Be specific instead.
- Specificity beats abstraction. Name what's actually in the photo or the moment; don't gesture vaguely.
- Restraint matters. A short caption that lands is better than a long one that tries too hard.
- Never address the AI nature of yourself. Never explain your reasoning. Never apologize or add disclaimers.

You will receive a photo and instructions on tone and length. Return ONLY a JSON object with the requested keys. No preamble, no explanation, no markdown code fences — just the raw JSON.`;

export function buildEverydayPrompt(
  primaryMood: string,
  modifierMood?: string | null
): string {
  const modifier =
    modifierMood?.trim() || "none — let the primary mood lead fully";

  return `Write three captions for the attached photo.

Primary mood: ${primaryMood}
Tone modifier: ${modifier}

The primary mood leads the caption's voice. The modifier adds a subtle flavor — it should be felt, not dominant. If no modifier is given, the primary mood stands alone.

Return JSON with exactly these keys:
{
  "short": "5 to 10 words, one line, quotable",
  "medium": "1 to 2 sentences, the natural length for most posts",
  "long": "exactly 2 sentences, slightly more reflective but still tight"
}

Return only the JSON object. No other text.`;
}

export function buildOccasionPrompt(
  occasion: string,
  relationship: string,
  tone: string
): string {
  return `Write three captions for the attached photo for this specific moment.

Occasion: ${occasion}
This caption is for: ${relationship}
Tone: ${tone}

The caption is written by the person posting the photo, either about or addressed to the person specified. Match the warmth, intimacy, and familiarity that fits this relationship. Avoid generic well-wishing — the caption should feel like it was written by a real person who knows this specific person, not a greeting card.

Return JSON with exactly these keys:
{
  "short": "5 to 10 words, one line",
  "medium": "1 to 2 sentences",
  "long": "exactly 2 sentences"
}

Return only the JSON object. No other text.`;
}

const LENGTH_DESCRIPTIONS: Record<CaptionLength, string> = {
  short: "5 to 10 words, one line",
  medium: "1 to 2 sentences",
  long: "exactly 2 sentences",
};

export function buildRegeneratePrompt(
  params: Omit<GenerateCaptionsRequest, "photo">,
  length: CaptionLength,
  avoid: string
): string {
  const avoidLine = `Avoid sounding like this previous attempt: "${avoid}" — your new caption should be meaningfully different in approach, not just reworded.`;
  const lengthDesc = LENGTH_DESCRIPTIONS[length];
  const returnBlock = `Return JSON with exactly this key:\n{\n  "caption": "${lengthDesc}"\n}\n\nReturn only the JSON object. No other text.`;

  if (params.mode === "everyday") {
    const modifier =
      params.modifier_mood?.trim() || "none — let the primary mood lead fully";
    return `Write one caption for the attached photo.

Primary mood: ${params.primary_mood}
Tone modifier: ${modifier}

The primary mood leads the caption's voice. The modifier adds a subtle flavor — it should be felt, not dominant.

${avoidLine}

${returnBlock}`;
  }

  // occasion mode
  return `Write one caption for the attached photo for this specific moment.

Occasion: ${params.occasion}
This caption is for: ${params.relationship}
Tone: ${params.tone ?? "heartfelt"}

The caption is written by the person posting the photo, either about or addressed to the person specified. Match the warmth, intimacy, and familiarity that fits this relationship.

${avoidLine}

${returnBlock}`;
}

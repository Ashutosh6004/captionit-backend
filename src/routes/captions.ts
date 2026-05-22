import { Router, Request, Response } from "express";
import type {
  GenerateCaptionsRequest,
  RegenerateCaptionRequest,
  CaptionsResponse,
  SingleCaptionResponse,
  ErrorResponse,
} from "../types/index.js";
import {
  buildEverydayPrompt,
  buildOccasionPrompt,
  buildRegeneratePrompt,
} from "../prompts/index.js";
import {
  generateCaptions,
  regenerateCaption,
  ServiceError,
} from "../services/captionService.js";

const router = Router();

// Validates fields shared by both endpoints.
// Returns an error message string, or null if valid.
function validateBase(body: GenerateCaptionsRequest): string | null {
  if (!body.photo || typeof body.photo !== "string") {
    return "Missing required field: photo";
  }
  if (body.mode !== "everyday" && body.mode !== "occasion") {
    return 'Invalid or missing field: mode must be "everyday" or "occasion"';
  }
  if (body.mode === "everyday") {
    if (!body.primary_mood || typeof body.primary_mood !== "string") {
      return "Missing required field for everyday mode: primary_mood";
    }
  }
  if (body.mode === "occasion") {
    if (!body.occasion || typeof body.occasion !== "string") {
      return "Missing required field for occasion mode: occasion";
    }
    if (!body.relationship || typeof body.relationship !== "string") {
      return "Missing required field for occasion mode: relationship";
    }
  }
  return null;
}

function handleServiceError(
  err: unknown,
  res: Response<ErrorResponse>
): void {
  if (err instanceof ServiceError) {
    res.status(err.httpStatus).json({ error: err.message });
  } else {
    console.error("[route] Unexpected error:", err);
    res.status(500).json({ error: "Unexpected server error" });
  }
}

// POST /generate-captions
router.post(
  "/generate-captions",
  async (
    req: Request<object, CaptionsResponse | ErrorResponse, GenerateCaptionsRequest>,
    res: Response<CaptionsResponse | ErrorResponse>
  ) => {
    const validationError = validateBase(req.body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const { photo, mode, primary_mood, modifier_mood, occasion, relationship, tone } =
      req.body;

    console.log("[generate-captions] mode=%s", mode);
    if (mode === "everyday") {
      console.log(
        "[generate-captions] primary_mood=%s modifier_mood=%s",
        primary_mood,
        modifier_mood ?? "none"
      );
    } else {
      console.log(
        "[generate-captions] occasion=%s relationship=%s tone=%s",
        occasion,
        relationship,
        tone ?? "heartfelt"
      );
    }

    const userPrompt =
      mode === "everyday"
        ? buildEverydayPrompt(primary_mood!, modifier_mood)
        : buildOccasionPrompt(occasion!, relationship!, tone ?? "heartfelt");

    try {
      const captions = await generateCaptions(photo, userPrompt);
      res.json(captions);
    } catch (err) {
      handleServiceError(err, res as Response<ErrorResponse>);
    }
  }
);

// POST /regenerate-caption
router.post(
  "/regenerate-caption",
  async (
    req: Request<object, SingleCaptionResponse | ErrorResponse, RegenerateCaptionRequest>,
    res: Response<SingleCaptionResponse | ErrorResponse>
  ) => {
    const validationError = validateBase(req.body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const { photo, length, avoid } = req.body;

    if (!length || !["short", "medium", "long"].includes(length)) {
      res.status(400).json({
        error: 'Missing or invalid field: length must be "short", "medium", or "long"',
      });
      return;
    }
    if (!avoid || typeof avoid !== "string") {
      res.status(400).json({ error: "Missing required field: avoid" });
      return;
    }

    console.log(
      "[regenerate-caption] length=%s avoid=%s",
      length,
      avoid.slice(0, 60)
    );

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { photo: _photo, ...params } = req.body;
    const userPrompt = buildRegeneratePrompt(params, length, avoid);

    try {
      const result = await regenerateCaption(photo, userPrompt);
      res.json(result);
    } catch (err) {
      handleServiceError(err, res as Response<ErrorResponse>);
    }
  }
);

export default router;

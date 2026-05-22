export type CaptionLength = "short" | "medium" | "long";
export type AppMode = "everyday" | "occasion";

export interface GenerateCaptionsRequest {
  photo: string;
  mode: AppMode;
  // everyday mode
  primary_mood?: string;
  modifier_mood?: string | null;
  // occasion mode
  occasion?: string;
  relationship?: string;
  tone?: string;
}

export interface RegenerateCaptionRequest extends GenerateCaptionsRequest {
  length: CaptionLength;
  avoid: string;
}

export interface CaptionsResponse {
  short: string;
  medium: string;
  long: string;
}

export interface SingleCaptionResponse {
  caption: string;
}

export interface ErrorResponse {
  error: string;
}

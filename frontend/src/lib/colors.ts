export type Tone = "safe" | "risk" | "neutral";

/**
 * Returns the tone for a vehicle, job or decision status.
 * Backend decision outcomes (ACCEPT, REJECT) are treated the same as accepted and rejected.
 */
export function statusTone(status: string): Tone {
  switch (status.toLowerCase()) {
    case "ready":
    case "accepted":
    case "accept":
      return "safe";
    case "charging":
    case "maintenance":
    case "rejected":
    case "reject":
      return "risk";
    default:
      return "neutral";
  }
}

const TONE_CLASSES: Record<Tone, string> = {
  safe: "text-safe border-safe",
  risk: "text-risk border-risk",
  neutral: "text-muted border-border",
};

/**
 * Returns the Tailwind classes for a tone, using the theme colours from src/index.css.
 */
export function toneClasses(tone: Tone): string {
  return TONE_CLASSES[tone];
}


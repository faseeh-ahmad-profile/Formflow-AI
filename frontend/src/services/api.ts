import { sanitizeProfile, type Profile } from "@/types/profile";

export interface ExtractResult {
  profile: Profile;
  /** "ai" = Gemini, "rules" = rule-based fallback */
  source: "ai" | "rules";
  warning?: string;
}

const API_BASE = import.meta.env.VITE_API_URL ?? "";

/** `extraInfo` = the notes already saved, so the AI can update them rather than replace them. */
export async function extractProfile(paragraph: string, extraInfo = ""): Promise<ExtractResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/profile/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paragraph, extraInfo }),
    });
  } catch {
    throw new Error("Couldn't reach the FormFlow server. Make sure the backend is running.");
  }

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok) {
    const message = data?.error;
    if (res.status >= 500 && !message) throw new Error("Couldn't reach the FormFlow server. Make sure the backend is running.");
    throw new Error(typeof message === "string" ? message : "Something went wrong while extracting your information.");
  }
  return {
    profile: sanitizeProfile(data?.profile),
    source: data?.source === "ai" ? "ai" : "rules",
    warning: typeof data?.warning === "string" ? data.warning : undefined,
  };
}

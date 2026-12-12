import { sanitizeProfile, type Profile } from "@/types/profile";

export async function extractProfile(paragraph: string): Promise<Profile> {
  let res: Response;
  try {
    res = await fetch("/api/profile/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paragraph }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (data as { error?: unknown } | null)?.error;
    throw new Error(typeof message === "string" ? message : "Something went wrong while extracting your information.");
  }
  return sanitizeProfile((data as { profile?: unknown } | null)?.profile);
}

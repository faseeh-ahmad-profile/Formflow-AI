import { Router } from "express";
import { aiAvailable, aiExtractProfile } from "../services/ai.js";
import { extractProfile as fallbackExtract, fallbackExtraInfo } from "../services/fallbackExtract.js";
import { keepGroundedValues, sanitizeProfile } from "../utils/validation.js";

const MAX_LENGTH = 5000;
export const profileRouter = Router();

function rulesResult(paragraph: string, existingExtraInfo: string, warning: string) {
  const profile = fallbackExtract(paragraph);
  profile.extraInfo = fallbackExtraInfo(paragraph, profile, existingExtraInfo);
  return { profile, source: "rules" as const, warning };
}

profileRouter.post("/extract", async (req, res) => {
  const paragraph = req.body?.paragraph;
  if (typeof paragraph !== "string" || !paragraph.trim()) {
    return res.status(400).json({ error: "Please write a few sentences about yourself." });
  }
  if (paragraph.length > MAX_LENGTH) {
    return res.status(413).json({ error: `Please keep your description under ${MAX_LENGTH} characters.` });
  }
  // Notes the user already saved, so the AI can update them instead of starting over.
  const existingExtraInfo = typeof req.body?.extraInfo === "string" ? req.body.extraInfo.slice(0, 2000) : "";

  if (aiAvailable()) {
    try {
      const raw = await aiExtractProfile(paragraph, existingExtraInfo);
      const profile = keepGroundedValues(sanitizeProfile(raw), paragraph);
      return res.json({ profile, source: "ai" });
    } catch (err) {
      // Never log the paragraph or profile values; only the error kind.
      console.warn("[extract] Gemini failed, using rule-based fallback:", (err as Error).message?.slice(0, 120));
      return res.json(rulesResult(paragraph, existingExtraInfo, "AI unavailable. Used rule-based extraction."));
    }
  }
  return res.json(rulesResult(paragraph, existingExtraInfo, "AI not configured. Used rule-based extraction."));
});

import { Router } from "express";
import { mapFields } from "../services/mapping.js";
import { sanitizeFields, sanitizeProfile } from "../utils/validation.js";

export const mappingRouter = Router();

mappingRouter.post("/map", async (req, res) => {
  const fields = sanitizeFields(req.body?.fields);
  if (!req.body?.profile || typeof req.body.profile !== "object") {
    return res.status(400).json({ error: "A saved profile is required." });
  }
  if (!fields.length) return res.status(400).json({ error: "No supported form fields were sent." });

  const profile = sanitizeProfile(req.body.profile);
  const { mappings, aiUsed, aiError } = await mapFields(profile, fields);
  res.json({ mappings, aiUsed, ...(aiError ? { warning: "AI unavailable. Used rule-based matching only." } : {}) });
});

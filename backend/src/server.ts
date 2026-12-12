import "dotenv/config";
import cors from "cors";
import express from "express";
import { mappingRouter } from "./routes/mapping.js";
import { profileRouter } from "./routes/profile.js";
import { aiAvailable } from "./services/ai.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const allowed = new Set(
  (process.env.ALLOWED_ORIGINS ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

app.use(
  cors({
    origin(origin, cb) {
      // No origin = curl/same-origin; chrome-extension:// = our popup.
      if (!origin || allowed.has(origin) || origin.startsWith("chrome-extension://")) return cb(null, true);
      cb(null, false);
    },
  }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", ai: aiAvailable() ? "gemini" : "rules" }));
app.use("/api/profile", profileRouter);
app.use("/api/form", mappingRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status = (err as { status?: number }).status ?? 500;
  res.status(status).json({ error: status === 400 ? "Request body must be valid JSON." : "Something went wrong." });
});

app.listen(PORT, () => {
  console.log(`FormFlow backend on http://localhost:${PORT} (AI: ${aiAvailable() ? "Gemini" : "not configured, rule-based fallback"})`);
});

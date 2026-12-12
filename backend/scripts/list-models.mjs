// Lists Gemini models available to the key in .env: node scripts/list-models.mjs
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const pager = await ai.models.list();
for await (const m of pager) {
  if (m.supportedActions?.includes("generateContent") && /flash/i.test(m.name)) console.log(m.name);
}

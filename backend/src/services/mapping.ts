import type { FieldMeta, Profile } from "../utils/validation.js";
import { aiAnswerFromNotes, aiAvailable, aiMapFields } from "./ai.js";

/** Profile keys plus derived ones the form may ask for. */
export type MapKey = keyof Profile | "fullName";

export interface Mapping {
  fieldId: string;
  profileKey: MapKey | null;
  value: string;
  confidence: number;
  reason: string;
  source: "rules" | "ai" | "notes" | "none";
}

const MAP_KEYS: MapKey[] = [
  "fullName",
  "firstName",
  "lastName",
  "email",
  "phone",
  "city",
  "country",
  "university",
  "degree",
  "studyYear",
  "skills",
];

/** Normalised aliases (lowercase, words separated by single spaces). Longer aliases are checked first. */
const ALIASES: Record<MapKey, string[]> = {
  fullName: ["full name", "your name", "name", "applicant name", "student name", "complete name", "fullname"],
  firstName: ["first name", "given name", "forename", "fname", "firstname", "first"],
  lastName: ["last name", "family name", "surname", "lname", "lastname", "last"],
  email: ["email address", "e mail", "email", "mail", "e mail address"],
  phone: ["phone number", "mobile number", "telephone", "phone", "mobile", "cell", "contact number", "tel"],
  city: ["city", "town", "city town", "locality"],
  country: ["country", "country of residence", "nation"],
  university: [
    "university",
    "college",
    "school",
    "institution",
    "university name",
    "organization",
    "organisation",
    "company",
    "employer",
    "current school",
  ],
  degree: [
    "degree",
    "major",
    "field of study",
    "program",
    "programme",
    "course",
    "course of study",
    "profession",
    "job title",
    "occupation",
    "title",
  ],
  studyYear: ["year of study", "study year", "current year", "academic year", "class year", "year level", "year"],
  skills: ["skills", "skill", "key skills", "technical skills", "expertise", "competencies"],
  extraInfo: [], // never matched by alias; used only for notes-based answers
};

export const KEY_LABELS: Record<MapKey, string> = {
  fullName: "full name",
  firstName: "first name",
  lastName: "last name",
  email: "email",
  phone: "phone",
  city: "city",
  country: "country",
  university: "university or organization",
  degree: "degree or profession",
  studyYear: "year of study",
  skills: "skills",
  extraInfo: "your extra info",
};

const SENSITIVE =
  /\b(pass(word)?|pwd|otp|pin|card|cc|cvv|cvc|csc|expir\w*|exp|iban|swift|bic|routing|account number|acct|bank|ssn|social security|national id|nin|tax|tin|passport|driver'?s? licen[cs]e|licen[cs]e number|date of birth|dob|birth ?date|aadhaar|nric|sin)\b/;

function normalise(s: string): string {
  return s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[_\-.:*()[\]/]+/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function profileValue(profile: Profile, key: MapKey): string {
  if (key === "fullName") return [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  if (key === "skills") return profile.skills.join(", ");
  return profile[key];
}

function isSensitive(field: FieldMeta): boolean {
  return [field.label, field.name, field.id, field.placeholder].some((s) => SENSITIVE.test(normalise(s)));
}

/** Score a text against the aliases: exact = 1, contains the whole alias as words = 0.85. */
function scoreText(text: string): { key: MapKey; score: number } | null {
  if (!text) return null;
  const words = text.split(" ").length;
  let best: { key: MapKey; score: number; len: number } | null = null;
  for (const key of MAP_KEYS) {
    for (const alias of ALIASES[key]) {
      let score = 0;
      if (text === alias) score = 1;
      // Partial matches only for short labels; long questions ("Why do you want to join this program?") are ambiguous.
      // Bare "name" only counts as an exact match ("Emergency contact name" is someone else's name).
      else if (alias.length >= 4 && alias !== "name" && words <= alias.split(" ").length + 2 && ` ${text} `.includes(` ${alias} `)) score = 0.85;
      if (!score) continue;
      if (!best || score > best.score || (score === best.score && alias.length > best.len)) {
        best = { key, score, len: alias.length };
      }
    }
  }
  return best ? { key: best.key, score: best.score } : null;
}

function deterministicMatch(field: FieldMeta): { key: MapKey; confidence: number; reason: string } | null {
  if (field.type === "email") return { key: "email", confidence: 0.99, reason: "The field is an email input." };
  if (field.type === "tel") return { key: "phone", confidence: 0.97, reason: "The field is a telephone input." };

  const sources: { text: string; weight: number; what: string }[] = [
    { text: normalise(field.label), weight: 0.99, what: "label" },
    { text: normalise(field.name), weight: 0.92, what: "name attribute" },
    { text: normalise(field.id), weight: 0.9, what: "id attribute" },
    { text: normalise(field.placeholder), weight: 0.85, what: "placeholder" },
  ];
  let best: { key: MapKey; confidence: number; reason: string } | null = null;
  for (const s of sources) {
    const hit = scoreText(s.text);
    if (!hit) continue;
    const confidence = Math.round(hit.score * s.weight * 100) / 100;
    if (!best || confidence > best.confidence) {
      best = { key: hit.key, confidence, reason: `The field ${s.what} matches ${KEY_LABELS[hit.key]}.` };
    }
  }
  return best;
}

/** For selects, the value must be one of the options; otherwise we don't fill. */
function fitToOptions(field: FieldMeta, value: string): string | null {
  if (field.type !== "select" && field.type !== "select-one") return value;
  const v = value.toLowerCase();
  const exact = field.options.find((o) => o.toLowerCase() === v);
  if (exact) return exact;
  const partial = field.options.filter((o) => o.length > 1 && (o.toLowerCase().includes(v) || v.includes(o.toLowerCase())));
  return partial.length === 1 ? partial[0] : null;
}

function unmatched(fieldId: string, reason: string): Mapping {
  return { fieldId, profileKey: null, value: "", confidence: 0, reason, source: "none" };
}

function build(field: FieldMeta, profile: Profile, key: MapKey, confidence: number, reason: string, source: Mapping["source"]): Mapping {
  const raw = profileValue(profile, key);
  if (!raw) return unmatched(field.fieldId, `Matches ${KEY_LABELS[key]}, but that's empty in your profile.`);
  const value = fitToOptions(field, raw);
  if (value === null) return unmatched(field.fieldId, `Matches ${KEY_LABELS[key]}, but no dropdown option matches your value.`);
  return { fieldId: field.fieldId, profileKey: key, value, confidence, reason, source };
}

export const MIN_CONFIDENCE = 0.6;
/** Answers written from notes never reach the popup's "safe" threshold (0.85). */
const NOTES_MAX_CONFIDENCE = 0.8;

/** No-AI fallback: for hobby/interest fields, return note lines that talk about hobbies. */
function keywordAnswer(field: FieldMeta, notes: string): string {
  const text = normalise([field.label, field.name, field.id, field.placeholder].join(" "));
  if (!/\b(hobb\w*|interests?|pastimes?|free time|leisure)\b/.test(text)) return "";
  const lines = notes
    .split(/\n|(?<=[.!?])\s+/)
    .map((l) => l.trim())
    .filter((l) => /\b(hobb\w*|enjoy\w*|love|like|interest\w*|passion\w*|free time|spare time|fan of)\b/i.test(l));
  return lines.join(" ").slice(0, 500);
}

export async function mapFields(profile: Profile, fields: FieldMeta[]): Promise<{ mappings: Mapping[]; aiUsed: boolean; aiError: boolean }> {
  const results = new Map<string, Mapping>();
  const ambiguous: FieldMeta[] = [];
  const sensitive = new Set<string>();

  for (const field of fields) {
    if (isSensitive(field)) {
      sensitive.add(field.fieldId);
      results.set(field.fieldId, unmatched(field.fieldId, "Sensitive field. FormFlow never fills it."));
      continue;
    }
    const hit = deterministicMatch(field);
    if (hit && hit.confidence >= 0.8) {
      results.set(field.fieldId, build(field, profile, hit.key, hit.confidence, hit.reason, "rules"));
    } else {
      ambiguous.push(field);
      results.set(field.fieldId, hit ? build(field, profile, hit.key, hit.confidence, hit.reason, "rules") : unmatched(field.fieldId, "No matching profile field."));
    }
  }

  let aiUsed = false;
  let aiError = false;
  if (ambiguous.length && aiAvailable()) {
    const availableKeys = MAP_KEYS.filter((k) => profileValue(profile, k));
    try {
      const suggestions = await aiMapFields(ambiguous, availableKeys as never);
      aiUsed = true;
      const allowed = new Set(ambiguous.map((f) => f.fieldId));
      for (const s of suggestions) {
        if (!s || typeof s !== "object" || !allowed.has(s.fieldId)) continue;
        const key = s.profileKey as MapKey;
        const confidence = Math.max(0, Math.min(1, Number(s.confidence) || 0));
        if (!MAP_KEYS.includes(key) || confidence < MIN_CONFIDENCE) continue;
        const field = ambiguous.find((f) => f.fieldId === s.fieldId)!;
        const current = results.get(field.fieldId);
        if (current && current.confidence >= confidence) continue;
        const reason = typeof s.reason === "string" && s.reason.trim() ? s.reason.trim().slice(0, 160) : "Suggested by AI.";
        results.set(field.fieldId, build(field, profile, key, Math.round(confidence * 100) / 100, reason, "ai"));
      }
    } catch {
      aiError = true;
    }
  }

  // Fields that still have no match (e.g. "Hobbies") can be answered from the user's extra-info notes.
  const notes = profile.extraInfo.trim();
  const open = fields.filter((f) => !sensitive.has(f.fieldId) && !results.get(f.fieldId)?.profileKey);
  if (notes && open.length) {
    if (aiAvailable() && !aiError) {
      try {
        const answers = await aiAnswerFromNotes(open, notes);
        aiUsed = true;
        const allowed = new Map(open.map((f) => [f.fieldId, f]));
        for (const a of answers) {
          const field = a && typeof a === "object" ? allowed.get(a.fieldId) : undefined;
          const answer = typeof a?.answer === "string" ? a.answer.trim().slice(0, 1000) : "";
          const confidence = Math.max(0, Math.min(1, Number(a?.confidence) || 0));
          if (!field || !answer || confidence < MIN_CONFIDENCE) continue;
          const value = fitToOptions(field, answer);
          if (value === null) continue;
          // Capped below the "safe" threshold so the user always ticks these by hand.
          results.set(field.fieldId, {
            fieldId: field.fieldId,
            profileKey: "extraInfo",
            value,
            confidence: Math.min(NOTES_MAX_CONFIDENCE, Math.round(confidence * 100) / 100),
            reason: "Written from your extra info. Check it before filling.",
            source: "notes",
          });
        }
      } catch {
        aiError = true;
      }
    } else {
      for (const field of open) {
        const value = keywordAnswer(field, notes);
        if (value) {
          results.set(field.fieldId, {
            fieldId: field.fieldId,
            profileKey: "extraInfo",
            value,
            confidence: 0.65,
            reason: "Found in your extra info by keyword (AI not used). Check it before filling.",
            source: "notes",
          });
        }
      }
    }
  }

  const mappings = fields.map((f) => {
    const m = results.get(f.fieldId)!;
    return m.profileKey && m.confidence < MIN_CONFIDENCE ? unmatched(f.fieldId, "Low confidence, so it was left for you.") : m;
  });
  return { mappings, aiUsed, aiError };
}

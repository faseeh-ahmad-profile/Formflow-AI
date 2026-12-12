export interface Profile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  university: string;
  degree: string;
  studyYear: string;
  skills: string[];
  extraInfo: string;
}

export const PROFILE_KEYS = [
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
  "extraInfo",
] as const;

export type ProfileKey = (typeof PROFILE_KEYS)[number];

export interface FieldMeta {
  fieldId: string;
  label: string;
  name: string;
  id: string;
  placeholder: string;
  type: string;
  options: string[];
}

export interface Mapping {
  fieldId: string;
  profileKey: ProfileKey | null;
  value: string;
  confidence: number;
  reason: string;
}

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function sanitizeProfile(input: unknown): Profile {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const seen = new Set<string>();
  const skills: string[] = [];
  for (const s of Array.isArray(raw.skills) ? raw.skills : []) {
    const t = str(s, 60);
    if (t && !seen.has(t.toLowerCase())) {
      seen.add(t.toLowerCase());
      skills.push(t);
    }
    if (skills.length >= 30) break;
  }
  return {
    firstName: str(raw.firstName, 80),
    lastName: str(raw.lastName, 80),
    email: str(raw.email, 254),
    phone: str(raw.phone, 40),
    city: str(raw.city, 100),
    country: str(raw.country, 100),
    university: str(raw.university, 150),
    degree: str(raw.degree, 150),
    studyYear: str(raw.studyYear, 40),
    skills,
    extraInfo: str(raw.extraInfo, 2000),
  };
}

/** Drops any value the model returned that does not literally appear in the user's text. */
export function keepGroundedValues(profile: Profile, source: string): Profile {
  const haystack = source.toLowerCase().replace(/\s+/g, " ");
  const digits = source.replace(/\D/g, "");
  const grounded = (v: string) => !v || haystack.includes(v.toLowerCase().replace(/\s+/g, " "));
  const out = { ...profile };
  for (const key of PROFILE_KEYS) {
    if (key === "skills" || key === "phone" || key === "studyYear" || key === "extraInfo") continue;
    if (!grounded(out[key])) out[key] = "";
  }
  // Phone may be reformatted; require the same digits to appear in the text.
  const phoneDigits = out.phone.replace(/\D/g, "");
  if (out.phone && (phoneDigits.length < 7 || !digits.includes(phoneDigits))) out.phone = "";
  // Study year may be normalised ("3rd" -> "Third year"); require a year mention.
  if (out.studyYear && !/year|freshman|sophomore|junior|senior/i.test(source)) out.studyYear = "";
  out.skills = out.skills.filter(grounded);
  return out;
}

export function sanitizeFields(input: unknown): FieldMeta[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 100).flatMap((f): FieldMeta[] => {
    if (!f || typeof f !== "object") return [];
    const r = f as Record<string, unknown>;
    const fieldId = str(r.fieldId, 64);
    if (!fieldId) return [];
    return [
      {
        fieldId,
        label: str(r.label, 200),
        name: str(r.name, 100),
        id: str(r.id, 100),
        placeholder: str(r.placeholder, 200),
        type: str(r.type, 30).toLowerCase(),
        options: Array.isArray(r.options) ? r.options.slice(0, 300).map((o) => str(o, 100)).filter(Boolean) : [],
      },
    ];
  });
}

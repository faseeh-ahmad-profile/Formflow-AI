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
  /** Free-form notes: hobbies, goals, what they're applying for, etc. */
  extraInfo: string;
}

export const emptyProfile: Profile = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  city: "",
  country: "",
  university: "",
  degree: "",
  studyYear: "",
  skills: [],
  extraInfo: "",
};

export function fullName(p: Profile): string {
  return [p.firstName, p.lastName].filter(Boolean).join(" ");
}

export function initials(p: Profile): string {
  const letters = [p.firstName, p.lastName]
    .filter(Boolean)
    .map((part) => part.trim().charAt(0).toUpperCase())
    .join("");
  return letters || "?";
}

export function hasAnyValue(p: Profile): boolean {
  return (
    p.skills.length > 0 ||
    Object.entries(p).some(([k, v]) => k !== "skills" && typeof v === "string" && v.trim() !== "")
  );
}

/** Keeps only known keys and coerces them to the expected types. Used for AI output, API input and localStorage. */
export function sanitizeProfile(input: unknown): Profile {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

  const skills = Array.isArray(raw.skills)
    ? raw.skills.filter((s): s is string => typeof s === "string")
    : [];
  const seen = new Set<string>();
  const cleanSkills: string[] = [];
  for (const s of skills) {
    const t = s.trim().slice(0, 60);
    const key = t.toLowerCase();
    if (t && !seen.has(key)) {
      seen.add(key);
      cleanSkills.push(t);
    }
    if (cleanSkills.length >= 30) break;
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
    skills: cleanSkills,
    extraInfo: str(raw.extraInfo, 2000),
  };
}

/** New non-empty values win; empty values never erase saved data. Skills are merged. */
export function mergeProfiles(current: Profile, incoming: Profile): Profile {
  const merged = { ...current };
  for (const key of Object.keys(emptyProfile) as (keyof Profile)[]) {
    if (key === "skills") continue;
    const value = incoming[key] as string;
    if (value) (merged[key] as string) = value;
  }
  merged.skills = sanitizeProfile({ skills: [...current.skills, ...incoming.skills] }).skills;
  return merged;
}

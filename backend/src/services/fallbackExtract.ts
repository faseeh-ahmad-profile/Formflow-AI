import { sanitizeProfile, type Profile } from "../utils/validation.js";

const emptyProfile: Profile = sanitizeProfile({});

/**
 * Deterministic, rule-based extraction. It only returns text that appears in the
 * paragraph. Anything it cannot find stays empty, nothing is guessed.
 */

const NAME_WORD = "[A-Z][\\p{L}'’-]*";
const NAME_RE = new RegExp(`^(${NAME_WORD}(?:\\s+${NAME_WORD}){0,3})`, "u");
const NOT_A_NAME = /\b(university|college|institute|school|engineer|developer|designer|student|manager|analyst)\b/i;

const countries = (() => {
  const set = new Set<string>(["USA", "UK", "UAE"]);
  try {
    const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
    for (let a = 65; a <= 90; a++) {
      for (let b = 65; b <= 90; b++) {
        const n = names.of(String.fromCharCode(a, b));
        if (n) set.add(n);
      }
    }
  } catch {
    /* Intl.DisplayNames unavailable: only the aliases above are recognised */
  }
  return set;
})();

function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function extractName(text: string): { firstName: string; lastName: string } {
  const triggers = [
    /\b(?:my (?:full )?name is|full name\s*[:\-]|name\s*[:\-]|call me)\s+/gi,
    /\b(?:i am|i'm|i’m|this is)\s+/gi,
  ];
  for (const trigger of triggers) {
    for (const m of text.matchAll(trigger)) {
      const rest = text.slice(m.index + m[0].length);
      const nm = NAME_RE.exec(rest);
      if (!nm || NOT_A_NAME.test(nm[1])) continue;
      const parts = nm[1].trim().split(/\s+/);
      return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
    }
  }
  return { firstName: "", lastName: "" };
}

function extractEmail(text: string): string {
  return /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.exec(text)?.[0] ?? "";
}

function extractPhone(text: string): string {
  const withoutEmail = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, " ");
  for (const m of withoutEmail.matchAll(/\+?\d[\d\s().-]{5,}\d/g)) {
    const digits = m[0].replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) return m[0].trim();
  }
  return "";
}

function extractUniversity(text: string): string {
  const before = new RegExp(
    `(${NAME_WORD}(?:\\s+(?:of|and|the|&)\\s+${NAME_WORD}|\\s+${NAME_WORD})*\\s+(?:University|College|Institute|Academy|Polytechnic))`,
    "u",
  );
  const after = new RegExp(`((?:University|Institute|College) of ${NAME_WORD}(?:\\s+${NAME_WORD}){0,3})`, "u");
  return (after.exec(text)?.[1] ?? before.exec(text)?.[1] ?? "").trim();
}

function extractStudyYear(text: string): string {
  const m =
    /\b(first|second|third|fourth|fifth|final|1st|2nd|3rd|4th|5th|\d)[\s-]year\b/i.exec(text) ??
    /\byear\s+(\d)\b/i.exec(text);
  if (!m) return "";
  return /year\s+\d/i.test(m[0]) ? `Year ${m[1]}` : `${titleCase(m[1])} year`;
}

function extractDegree(text: string): string {
  const study =
    /\b(?:i (?:study|am studying|'m studying|’m studying)|studying|majoring in|major in|degree in|(?:bachelor|master)(?:'s|’s)? (?:of|in)|bsc in|msc in|pursuing (?:a )?(?:degree|(?:bachelor|master)(?:'s|’s)?) in)\s+([A-Za-z&-]+(?:\s+[A-Za-z&-]+){0,4}?)(?=\s+(?:at|from|in|with|and|who)\b|[.,;!\n]|$)/i.exec(
      text,
    );
  if (study && !/^(at|in|the|a|an)\b/i.test(study[1])) return study[1].trim();

  const job =
    /\b(?:work(?:ing)? as|i am|i'm|i’m)\s+(?:a|an)\s+([a-z][a-z -]{2,40}?)(?=\s+(?:at|with|from|in|based|and|who)\b|[.,;!\n]|$)/i.exec(
      text,
    );
  if (job && !/\bstudent$/i.test(job[1].trim())) return titleCase(job[1].trim());
  return "";
}

function extractLocation(text: string): { city: string; country: string } {
  const place = "[A-Z][\\p{L}'’-]+(?:\\s+[A-Z][\\p{L}'’-]+){0,2}";
  const m = new RegExp(
    `\\b(?:live|living|lives|based|located|reside|residing)\\s+in\\s+(${place})(?:,\\s*(${place}))?`,
    "u",
  ).exec(text);
  if (!m) return { city: "", country: "" };
  const first = m[1].trim();
  const second = m[2]?.trim() ?? "";
  if (second) return { city: first, country: second };
  return countries.has(first) ? { city: "", country: first } : { city: first, country: "" };
}

function extractSkills(text: string): string[] {
  const patterns = [
    /\b(?:my\s+)?skills?\s*(?:include|are|:|-)\s*([^.\n]+)/i,
    /\b(?:proficient in|experienced (?:in|with)|skilled in|familiar with|i know)\s+([^.\n]+)/i,
  ];
  for (const p of patterns) {
    const m = p.exec(text);
    if (!m) continue;
    return m[1]
      .split(/,|;|&|\band\b/i)
      .map((s) => s.trim().replace(/^(and|or)\s+/i, ""))
      .filter((s) => s.length > 0 && s.length <= 40);
  }
  return [];
}

export function extractProfile(paragraph: string): Profile {
  const text = paragraph.replace(/\s+/g, " ").trim();
  return sanitizeProfile({
    ...emptyProfile,
    ...extractName(text),
    email: extractEmail(text),
    phone: extractPhone(text),
    ...extractLocation(text),
    university: extractUniversity(text),
    degree: extractDegree(text),
    studyYear: extractStudyYear(text),
    skills: extractSkills(text),
  });
}

/** Rule-based extra info: sentences that weren't used for any standard field, appended verbatim to the existing notes. */
export function fallbackExtraInfo(paragraph: string, profile: Profile, existing: string): string {
  const used = [
    profile.firstName,
    profile.email,
    profile.phone,
    profile.university,
    profile.degree,
    profile.city,
    profile.country,
    ...profile.skills,
  ]
    .filter(Boolean)
    .map((v) => v.toLowerCase());
  const sensitive = /\b(password|card|cvv|iban|passport|ssn|social security|national id|licen[cs]e)\b/i;
  const sentences = paragraph
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3 && !sensitive.test(s))
    .filter((s) => !used.some((v) => s.toLowerCase().includes(v)));

  const lines = existing ? existing.split("\n").map((l) => l.trim()).filter(Boolean) : [];
  const seen = new Set(lines.map((l) => l.toLowerCase()));
  for (const s of sentences) {
    if (!seen.has(s.toLowerCase())) {
      lines.push(s);
      seen.add(s.toLowerCase());
    }
  }
  return lines.join("\n").slice(0, 2000);
}

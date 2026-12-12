import { useState, type FormEvent } from "react";
import { sanitizeProfile, type Profile } from "@/types/profile";

interface ProfileFormProps {
  profile: Profile;
  onSave: (profile: Profile) => void;
  onCancel: () => void;
  title?: string;
  subtitle?: string;
}

type TextKey = Exclude<keyof Profile, "skills">;

const FIELDS: { key: TextKey; label: string; type?: string; autoComplete?: string; half?: boolean }[] = [
  { key: "firstName", label: "First name", autoComplete: "given-name", half: true },
  { key: "lastName", label: "Last name", autoComplete: "family-name", half: true },
  { key: "email", label: "Email", type: "email", autoComplete: "email", half: true },
  { key: "phone", label: "Phone", type: "tel", autoComplete: "tel", half: true },
  { key: "university", label: "University or organization", half: true },
  { key: "degree", label: "Degree or profession", half: true },
  { key: "studyYear", label: "Year of study", half: true },
  { key: "city", label: "City", autoComplete: "address-level2", half: true },
  { key: "country", label: "Country", autoComplete: "country-name", half: true },
];

const inputClass =
  "mt-1.5 h-12 w-full rounded-sm bg-chip px-4 text-[15px] text-ink outline-offset-2 placeholder:text-ink-quiet";

function validate(p: Profile): Partial<Record<TextKey, string>> {
  const errors: Partial<Record<TextKey, string>> = {};
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(p.email)) errors.email = "Enter a valid email address.";
  const digits = p.phone.replace(/\D/g, "");
  if (p.phone && (digits.length < 7 || digits.length > 15 || !/^[\d\s+().-]+$/.test(p.phone))) {
    errors.phone = "Enter a valid phone number.";
  }
  return errors;
}

export default function ProfileForm({
  profile,
  onSave,
  onCancel,
  title = "Edit your profile",
  subtitle = "Changes are saved to this browser when you press Save.",
}: ProfileFormProps) {
  const [values, setValues] = useState<Record<TextKey, string>>({
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    phone: profile.phone,
    city: profile.city,
    country: profile.country,
    university: profile.university,
    degree: profile.degree,
    studyYear: profile.studyYear,
    extraInfo: profile.extraInfo,
  });
  const [skillsText, setSkillsText] = useState(profile.skills.join(", "));
  const [errors, setErrors] = useState<Partial<Record<TextKey, string>>>({});

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = sanitizeProfile({ ...values, skills: skillsText.split(",") });
    const found = validate(next);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(next);
  }

  return (
    <section aria-labelledby="edit-heading" className="mx-auto w-full max-w-2xl">
      <h1 id="edit-heading" className="text-[28px] leading-9 font-heading">
        {title}
      </h1>
      <p className="mt-1 text-[17px] leading-6 text-ink-muted">{subtitle}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 rounded-md bg-surface p-6 shadow-card sm:p-8">
        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
          {FIELDS.map(({ key, label, type, autoComplete }) => (
            <div key={key}>
              <label htmlFor={`f-${key}`} className="text-[13px] leading-[17px] text-ink-muted">
                {label}
              </label>
              <input
                id={`f-${key}`}
                type={type ?? "text"}
                autoComplete={autoComplete}
                value={values[key]}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                aria-invalid={errors[key] ? true : undefined}
                aria-describedby={errors[key] ? `e-${key}` : undefined}
                className={inputClass}
              />
              {errors[key] && (
                <p id={`e-${key}`} role="alert" className="mt-1.5 text-[13px] leading-[17px] text-danger">
                  {errors[key]}
                </p>
              )}
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="f-skills" className="text-[13px] leading-[17px] text-ink-muted">
              Skills
            </label>
            <input
              id="f-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Python, React, public speaking"
              aria-describedby="skills-hint"
              className={inputClass}
            />
            <p id="skills-hint" className="mt-1.5 text-[13px] leading-[17px] text-ink-quiet">
              Separate skills with commas.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="f-extraInfo" className="text-[13px] leading-[17px] text-ink-muted">
              Extra info
            </label>
            <textarea
              id="f-extraInfo"
              value={values.extraInfo}
              maxLength={2000}
              onChange={(e) => setValues((v) => ({ ...v, extraInfo: e.target.value }))}
              placeholder="Hobbies, what you're applying for, goals, experience…"
              aria-describedby="extra-hint"
              className="mt-1.5 block min-h-28 w-full resize-y rounded-sm bg-chip px-4 py-3 text-[15px] leading-5 text-ink placeholder:text-ink-quiet"
            />
            <p id="extra-hint" className="mt-1.5 text-[13px] leading-[17px] text-ink-quiet">
              Used to answer form questions like “Hobbies”. You always review those answers before filling.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-full bg-chip px-5 text-sm font-medium text-black transition-colors hover:bg-[#e8e5e5]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 rounded-full bg-sky px-5 text-sm font-medium text-black transition-colors hover:bg-sky-hover"
          >
            Save Profile
          </button>
        </div>
      </form>
    </section>
  );
}

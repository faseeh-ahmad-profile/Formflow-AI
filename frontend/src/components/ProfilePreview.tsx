import { useState, type ReactNode } from "react";
import { Briefcase, ChevronDown, GraduationCap, Mail, MapPin, Phone, CalendarDays, Wrench, PencilLine, NotebookText } from "lucide-react";
import { fullName, initials, type Profile } from "@/types/profile";

interface ProfilePreviewProps {
  profile: Profile;
  onEdit: () => void;
}

function Field({ icon, label, value, wide }: { icon: ReactNode; label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="flex items-center gap-1.5 text-[13px] leading-[17px] text-ink-quiet">
        <span aria-hidden className="[&>svg]:size-3.5">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="mt-1.5 text-[15px] leading-5 break-words">{value}</dd>
    </div>
  );
}

const notAdded = <span className="text-ink-quiet">Not added</span>;

export default function ProfilePreview({ profile, onEdit }: ProfilePreviewProps) {
  const [showAll, setShowAll] = useState(false);
  const name = fullName(profile);
  const location = [profile.city, profile.country].filter(Boolean).join(", ");

  return (
    <section aria-labelledby="profile-heading" className="rounded-md bg-surface p-6 shadow-card sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div
            aria-hidden
            className="grid size-16 shrink-0 place-items-center rounded-full bg-chip text-[22px] font-title"
          >
            {initials(profile)}
          </div>
          <div className="min-w-0">
            <p className="text-[13px] leading-[17px] text-ink-quiet">My Profile</p>
            <h2 id="profile-heading" className="mt-0.5 text-[28px] leading-9 font-heading break-words">
              {name || "Unnamed profile"}
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-sky px-4 text-sm font-medium text-black transition-colors hover:bg-sky-hover"
          >
            <PencilLine className="size-4" aria-hidden />
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
            aria-controls="profile-extra"
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-link transition-colors hover:bg-chip"
          >
            {showAll ? "Hide Details" : "View All Details"}
            <ChevronDown className={`size-4 transition-transform ${showAll ? "rotate-180" : ""}`} aria-hidden />
          </button>
        </div>
      </div>

      <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <Field icon={<Mail />} label="Email" value={profile.email || notAdded} />
        <Field icon={<Phone />} label="Phone" value={profile.phone || notAdded} />
        <Field icon={<GraduationCap />} label="University or organization" value={profile.university || notAdded} />
        <Field icon={<Briefcase />} label="Degree or profession" value={profile.degree || notAdded} />
        <Field
          wide
          icon={<Wrench />}
          label="Skills"
          value={
            profile.skills.length ? (
              <ul className="flex flex-wrap gap-2">
                {profile.skills.map((skill) => (
                  <li key={skill} className="rounded-full bg-chip px-3 py-1 text-[13px] leading-[17px]">
                    {skill}
                  </li>
                ))}
              </ul>
            ) : (
              notAdded
            )
          }
        />
        <Field
          wide
          icon={<NotebookText />}
          label="Extra info"
          value={
            profile.extraInfo ? (
              <span className="line-clamp-3 whitespace-pre-line">{profile.extraInfo}</span>
            ) : (
              <span className="text-ink-quiet">Not added. Use “Create Profile” to add hobbies, goals and more.</span>
            )
          }
        />
      </dl>

      <div id="profile-extra" hidden={!showAll}>
        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <Field icon={<MapPin />} label="Location" value={location || notAdded} />
          <Field icon={<CalendarDays />} label="Year of study" value={profile.studyYear || notAdded} />
        </dl>
      </div>
    </section>
  );
}

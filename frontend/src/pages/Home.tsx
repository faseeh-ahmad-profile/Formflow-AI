import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, PencilLine, Trash2, UserRoundPlus, X } from "lucide-react";
import ExtensionCard from "@/components/ExtensionCard";
import FeatureCard from "@/components/FeatureCard";
import Header from "@/components/Header";
import Modal from "@/components/Modal";
import Onboarding from "@/components/Onboarding";
import ProfileForm from "@/components/ProfileForm";
import ProfilePreview from "@/components/ProfilePreview";
import {
  clearProfile,
  getExtensionSnapshot,
  getProfileSnapshot,
  getServerExtensionSnapshot,
  getServerProfileSnapshot,
  parseProfile,
  saveProfile,
  subscribeExtension,
  subscribeProfile,
} from "@/services/storage";
import { hasAnyValue, mergeProfiles, type Profile } from "@/types/profile";

type View = "dashboard" | "create" | "edit" | "review";
type Notice = { kind: "success" | "error"; text: string } | null;

export default function Home() {
  const raw = useSyncExternalStore(subscribeProfile, getProfileSnapshot, getServerProfileSnapshot);
  const extensionConnected = useSyncExternalStore(subscribeExtension, getExtensionSnapshot, getServerExtensionSnapshot);

  const loaded = raw !== undefined;
  const profile = useMemo(() => {
    const parsed = raw ? parseProfile(raw) : null;
    return parsed && hasAnyValue(parsed) ? parsed : null;
  }, [raw]);

  const [view, setView] = useState<View>("dashboard");
  const [notice, setNotice] = useState<Notice>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draft, setDraft] = useState<Profile | null>(null);
  const [draftSource, setDraftSource] = useState<"ai" | "rules">("rules");

  useEffect(() => {
    if (notice?.kind !== "success") return;
    const id = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [notice]);

  function persist(next: Profile, successText: string) {
    if (saveProfile(next)) {
      setView("dashboard");
      setNotice({ kind: "success", text: successText });
    } else {
      setNotice({ kind: "error", text: "Couldn't save to this browser. Check that storage isn't blocked and try again." });
    }
  }

  function closeSettings() {
    setSettingsOpen(false);
    setConfirmDelete(false);
  }

  function handleDelete() {
    clearProfile();
    closeSettings();
    setView("dashboard");
    setNotice({ kind: "success", text: "Saved profile deleted from this browser." });
  }

  const showReview = loaded && view === "review";
  const showOnboarding = loaded && !showReview && (!profile || view === "create");
  const showEdit = loaded && profile && view === "edit";
  const showDashboard = loaded && profile && view === "dashboard";

  return (
    <div className="relative flex flex-1 flex-col overflow-x-clip">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-130 bg-[radial-gradient(ellipse_55%_75%_at_50%_-10%,var(--color-glow),transparent_70%)] opacity-70"
      />

      <Header onOpenSettings={() => setSettingsOpen(true)} />

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-5 pt-6 pb-16 sm:px-8">
        {!loaded && <Skeleton />}

        {showOnboarding && (
          <Onboarding
            key={view}
            hasProfile={!!profile}
            existingExtraInfo={profile?.extraInfo ?? ""}
            onCancel={() => setView("dashboard")}
            onExtracted={(result) => {
              setDraft(profile ? mergeProfiles(profile, result.profile) : result.profile);
              setDraftSource(result.source);
              setView("review");
            }}
          />
        )}

        {showReview && draft && (
          <ProfileForm
            key="review"
            title="Review your profile"
            subtitle={
              draftSource === "ai"
                ? "Gemini organized your details. Check them, fix anything, then save."
                : "AI isn't configured, so a rule-based demo extractor found these details. Check them, fix anything, then save."
            }
            profile={draft}
            onCancel={() => {
              setDraft(null);
              setView(profile ? "dashboard" : "create");
            }}
            onSave={(next) => {
              setDraft(null);
              persist(next, "Profile saved. FormFlow is ready for your next form.");
            }}
          />
        )}

        {showEdit && (
          <ProfileForm
            profile={profile}
            onCancel={() => setView("dashboard")}
            onSave={(next) => persist(next, "Profile saved.")}
          />
        )}

        {showDashboard && (
          <>
            <section aria-labelledby="welcome-heading" className="mb-8 sm:mb-10">
              <h1 id="welcome-heading" className="text-[32px] leading-10 font-display sm:text-4xl sm:leading-11">
                Your information, one place.
              </h1>
              <p className="mt-2 text-[17px] leading-6 text-ink-muted">Save your details once. Fill forms faster everywhere.</p>
              <p
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[13px] leading-[17px] text-ink-muted shadow-card"
                role="status"
              >
                <span aria-hidden className="size-2 rounded-full bg-ok" />
                Profile saved on this device
              </p>
            </section>

            <div className="grid gap-5 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <ProfilePreview profile={profile} onEdit={() => setView("edit")} />
              </div>
              <ExtensionCard connected={extensionConnected} />

              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-3">
                <FeatureCard
                  icon={UserRoundPlus}
                  title="Create Profile"
                  description="Add personal information using AI."
                  onClick={() => setView("create")}
                />
                <FeatureCard
                  icon={PencilLine}
                  title="Update Profile"
                  description="Edit existing saved information."
                  onClick={() => setView("edit")}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="relative mx-auto w-full max-w-5xl px-5 pb-6 text-[13px] leading-[17px] text-ink-muted sm:px-8">
        FormFlow never submits forms for you. This prototype keeps your profile in this browser only.
      </footer>

      {notice && (
        <div
          role={notice.kind === "error" ? "alert" : "status"}
          className={`fixed inset-x-4 bottom-6 z-10 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full py-2.5 pr-2.5 pl-4 text-[14px] leading-5 shadow-lift ${
            notice.kind === "error" ? "bg-surface text-danger" : "bg-ink text-white"
          }`}
        >
          {notice.kind === "error" ? (
            <CircleAlert className="size-4 shrink-0" aria-hidden />
          ) : (
            <CircleCheck className="size-4 shrink-0" aria-hidden />
          )}
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="grid size-7 shrink-0 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <Modal open={settingsOpen} onClose={closeSettings} title="Settings">
        <div className="space-y-4 text-[15px] leading-6 text-ink-muted">
          <p>
            Your profile is stored in this browser&apos;s local storage. This prototype is not a secure place for personal
            data, so use fictional details for demos.
          </p>
          <p>FormFlow doesn&apos;t collect passwords or payment details, and it never submits a form for you.</p>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {profile &&
            (confirmDelete ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-4 text-sm font-medium text-white"
              >
                <Trash2 className="size-4" aria-hidden />
                Yes, delete my profile
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-danger transition-colors hover:bg-chip"
              >
                <Trash2 className="size-4" aria-hidden />
                Delete saved profile
              </button>
            ))}
          <button
            type="button"
            onClick={closeSettings}
            className="h-10 rounded-full bg-chip px-5 text-sm font-medium text-black transition-colors hover:bg-[#e8e5e5]"
          >
            Close
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="h-10 w-3/4 max-w-md rounded-full bg-chip" />
      <div className="mt-4 h-6 w-1/2 max-w-sm rounded-full bg-chip" />
      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <div className="h-72 rounded-md bg-surface lg:col-span-2" />
        <div className="h-72 rounded-md bg-surface" />
      </div>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import { CircleAlert, LoaderCircle, ShieldCheck, WandSparkles } from "lucide-react";
import { extractProfile, type ExtractResult } from "@/services/api";
import { hasAnyValue } from "@/types/profile";

const MAX_LENGTH = 5000;

const PLACEHOLDER =
  "Hi, I'm Jordan Lee. I study Software Engineering at Northbridge University and I'm in my third year. My email is jlee@example.test and my phone is +1 555 010 0199. I live in Austin, USA. My skills include Python, React and public speaking.";

interface OnboardingProps {
  /** Present when a profile already exists, so the user can add to it or go back. */
  hasProfile: boolean;
  onExtracted: (result: ExtractResult) => void;
  onCancel: () => void;
  /** Notes already saved in the profile. */
  existingExtraInfo?: string;
}

export default function Onboarding({ hasProfile, onExtracted, onCancel, existingExtraInfo = "" }: OnboardingProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!text.trim()) {
      setError("Write a few sentences about yourself first.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await extractProfile(text, existingExtraInfo);
      // Valid if it found any standard field, or added/changed extra info.
      const { extraInfo, ...standard } = result.profile;
      const notesChanged = extraInfo.trim() !== "" && extraInfo.trim() !== existingExtraInfo.trim();
      if (!hasAnyValue({ ...standard, extraInfo: "" }) && !notesChanged) {
        setError(
          "We couldn't find any details in that text. Try adding your name, email, school or skills, for example “My name is…”.",
        );
        return;
      }
      onExtracted(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="onboarding-heading" className="mx-auto w-full max-w-165 pt-6 text-center sm:pt-12">
      <h1 id="onboarding-heading" className="text-[32px] leading-10 font-display sm:text-4xl sm:leading-11">
        {hasProfile ? "Add more about yourself." : "Let's set up your profile."}
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-[17px] leading-6 text-ink-muted">
        {hasProfile
          ? "Write anything new in your own words, like your hobbies or what you're applying for. We'll add it to your profile and keep what's already there."
          : "Tell us about yourself in your own words. Our AI will organize your information."}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 text-left" aria-busy={loading}>
        <label htmlFor="about-you" className="sr-only">
          About you
        </label>
        <textarea
          id="about-you"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError("");
          }}
          maxLength={MAX_LENGTH}
          readOnly={loading}
          placeholder={PLACEHOLDER}
          aria-describedby={error ? "about-error" : "about-privacy"}
          aria-invalid={error ? true : undefined}
          className="block min-h-52 w-full resize-y rounded-lg bg-surface p-5 text-[17px] leading-6 text-ink shadow-lift placeholder:text-ink-quiet/80 sm:min-h-56 sm:p-6"
        />

        <div aria-live="polite">
          {error && (
            <p
              id="about-error"
              role="alert"
              className="mt-3 flex items-start gap-2 px-2 text-[14px] leading-5 text-danger"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sky px-6 text-[15px] font-medium text-black transition-colors hover:bg-sky-hover disabled:cursor-wait disabled:opacity-80 sm:w-auto"
          >
            {loading ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                Extracting…
              </>
            ) : (
              <>
                <WandSparkles className="size-4" aria-hidden />
                Extract My Information
              </>
            )}
          </button>
          {hasProfile && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="h-12 w-full rounded-full px-5 text-[15px] font-medium text-link transition-colors hover:bg-chip disabled:opacity-50 sm:w-auto"
            >
              Cancel
            </button>
          )}
        </div>

        <p
          id="about-privacy"
          className="mx-auto mt-6 flex max-w-md items-start justify-center gap-2 text-center text-[13px] leading-[17px] text-ink-quiet"
        >
          <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden />
          <span>
            Your text is used only to pull out these details, and the result is saved in this browser. FormFlow
            never asks for passwords or payment info.
          </span>
        </p>
      </form>
    </section>
  );
}

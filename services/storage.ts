import { sanitizeProfile, type Profile } from "@/types/profile";

/**
 * Demo storage. localStorage is not a secure vault; the UI says so.
 *
 * Extension contract (the extension's content script owns its side):
 *  - Connected: the extension sets `data-formflow-extension` on <html>, and/or posts
 *    `{ source: "formflow-extension", type: "ready" }` to the page.
 *  - Profile sync: on save/clear this page posts `{ source: "formflow-web", type: "profile-saved" | "profile-cleared", profile? }`
 *    to its own origin, so the content script can copy it into chrome.storage.local.
 */

const PROFILE_KEY = "formflow.profile.v1";
const PROFILE_EVENT = "formflow:profile-changed";
const EXTENSION_EVENT = "formflow:extension-recheck";
export const EXTENSION_ATTRIBUTE = "data-formflow-extension";

/* ---------- profile ---------- */

export function subscribeProfile(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(PROFILE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(PROFILE_EVENT, onChange);
  };
}

/** Raw string (stable between calls), `null` when nothing is saved. */
export function getProfileSnapshot(): string | null {
  try {
    return window.localStorage.getItem(PROFILE_KEY);
  } catch {
    return null;
  }
}

/** `undefined` means "not read yet" (server render / hydration). */
export function getServerProfileSnapshot(): string | null | undefined {
  return undefined;
}

export function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null;
  try {
    return sanitizeProfile(JSON.parse(raw));
  } catch {
    return null;
  }
}

function notifyExtension(message: Record<string, unknown>) {
  window.postMessage({ source: "formflow-web", ...message }, window.location.origin);
}

/** Returns false if the browser refused to store the data (private mode, quota). */
export function saveProfile(profile: Profile): boolean {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(PROFILE_EVENT));
  notifyExtension({ type: "profile-saved", profile });
  return true;
}

export function clearProfile() {
  try {
    window.localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* nothing to clear */
  }
  window.dispatchEvent(new Event(PROFILE_EVENT));
  notifyExtension({ type: "profile-cleared" });
}

/* ---------- extension ---------- */

export function subscribeExtension(onChange: () => void) {
  const onMessage = (e: MessageEvent) => {
    if (e.source === window && e.data?.source === "formflow-extension") onChange();
  };
  window.addEventListener("message", onMessage);
  window.addEventListener(EXTENSION_EVENT, onChange);
  return () => {
    window.removeEventListener("message", onMessage);
    window.removeEventListener(EXTENSION_EVENT, onChange);
  };
}

export function getExtensionSnapshot(): boolean {
  return document.documentElement.hasAttribute(EXTENSION_ATTRIBUTE);
}

/** `null` means "not checked yet". */
export function getServerExtensionSnapshot(): boolean | null {
  return null;
}

/** Re-reads the page and returns whether the extension is now detected. */
export function recheckExtension(): boolean {
  window.dispatchEvent(new Event(EXTENSION_EVENT));
  return getExtensionSnapshot();
}

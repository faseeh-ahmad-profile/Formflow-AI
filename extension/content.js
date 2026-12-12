// FormFlow content script.
// 1. On the FormFlow dashboard it copies the saved profile into chrome.storage.local (bridge).
// 2. On any page, when injected by the popup, it scans supported fields and fills approved ones.
// It only reads form-field metadata, never other page content, and never submits forms.

(() => {
  if (globalThis.__formflowLoaded) return;
  globalThis.__formflowLoaded = true;

  const PROFILE_KEY = "formflow.profile.v1";
  const DASHBOARD_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];

  /* ---------------- dashboard bridge ---------------- */

  function syncProfileFromDashboard() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(PROFILE_KEY);
    } catch {
      /* storage blocked */
    }
    if (!raw) {
      chrome.storage.local.remove("profile");
      return;
    }
    try {
      chrome.storage.local.set({ profile: JSON.parse(raw), profileSavedAt: Date.now() });
    } catch {
      /* invalid JSON: ignore */
    }
  }

  if (DASHBOARD_ORIGINS.includes(location.origin)) {
    document.documentElement.setAttribute("data-formflow-extension", "1");
    syncProfileFromDashboard();
    window.addEventListener("message", (e) => {
      if (e.source !== window || e.data?.source !== "formflow-web") return;
      syncProfileFromDashboard();
    });
    window.postMessage({ source: "formflow-extension", type: "ready" }, location.origin);
  }

  /* ---------------- field detection ---------------- */

  const SUPPORTED_INPUT_TYPES = new Set(["text", "email", "tel", ""]);
  const SENSITIVE =
    /\b(pass(word)?|pwd|otp|pin|card|cc|cvv|cvc|csc|expir\w*|iban|swift|bic|routing|account ?number|acct|bank|ssn|social security|national ?id|tax|tin|passport|licen[cs]e|date of birth|dob|birth ?date|aadhaar|nric|captcha)\b/i;
  let nextId = 1;

  function isVisible(el) {
    if (!el.getClientRects().length) return false;
    const style = getComputedStyle(el);
    return style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity) !== 0;
  }

  function text(el) {
    return (el?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 200);
  }

  function labelFor(el) {
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl) return text(lbl);
    }
    const wrapping = el.closest("label");
    if (wrapping) {
      const clone = wrapping.cloneNode(true);
      clone.querySelectorAll("input,select,textarea,option").forEach((n) => n.remove());
      const t = text(clone);
      if (t) return t;
    }
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      const t = labelledBy
        .split(/\s+/)
        .map((id) => text(document.getElementById(id)))
        .join(" ")
        .trim();
      if (t) return t;
    }
    return (el.getAttribute("aria-label") || el.getAttribute("title") || "").trim().slice(0, 200);
  }

  function isSupported(el) {
    if (el.disabled || el.readOnly) return false;
    if (el instanceof HTMLInputElement) {
      const type = (el.getAttribute("type") || "").toLowerCase();
      if (!SUPPORTED_INPUT_TYPES.has(type)) return false; // skips password, hidden, file, submit, reset, etc.
    }
    const autocomplete = (el.getAttribute("autocomplete") || "").toLowerCase();
    if (autocomplete.startsWith("cc-") || autocomplete.includes("password") || autocomplete === "one-time-code") return false;
    return isVisible(el);
  }

  function scan() {
    const fields = [];
    let skipped = 0;
    for (const el of document.querySelectorAll("input, select, textarea")) {
      if (!isSupported(el)) {
        if (el instanceof HTMLInputElement && el.type === "password" && isVisible(el)) skipped++;
        continue;
      }
      const meta = {
        label: labelFor(el),
        name: (el.getAttribute("name") || "").slice(0, 100),
        id: (el.id || "").slice(0, 100),
        placeholder: (el.getAttribute("placeholder") || "").slice(0, 200),
        type: el instanceof HTMLSelectElement ? "select" : el instanceof HTMLTextAreaElement ? "textarea" : (el.getAttribute("type") || "text").toLowerCase(),
        options: el instanceof HTMLSelectElement ? [...el.options].map((o) => o.text.trim()).filter(Boolean).slice(0, 300) : [],
      };
      if ([meta.label, meta.name, meta.id, meta.placeholder].some((s) => SENSITIVE.test(s))) {
        skipped++;
        continue;
      }
      if (!el.dataset.formflowId) el.dataset.formflowId = `ff-${nextId++}`;
      fields.push({ fieldId: el.dataset.formflowId, ...meta });
    }
    return { fields, skipped };
  }

  /* ---------------- filling ---------------- */

  function setNativeValue(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
  }

  function fillOne(el, value) {
    if (!isSupported(el)) return false;
    if (el instanceof HTMLSelectElement) {
      const v = value.toLowerCase();
      const option = [...el.options].find((o) => o.text.trim().toLowerCase() === v || o.value.toLowerCase() === v);
      if (!option) return false;
      value = option.value;
    }
    el.focus({ preventScroll: true });
    setNativeValue(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.blur();
    const previous = el.style.boxShadow;
    el.style.transition = "box-shadow 0.3s";
    el.style.boxShadow = "0 0 0 3px #9dd2ff";
    setTimeout(() => (el.style.boxShadow = previous), 1600);
    return true;
  }

  function fill(items) {
    let filled = 0;
    const failed = [];
    for (const { fieldId, value } of items) {
      if (typeof fieldId !== "string" || typeof value !== "string" || !value) continue;
      const el = document.querySelector(`[data-formflow-id="${CSS.escape(fieldId)}"]`);
      if (el && fillOne(el, value)) filled++;
      else failed.push(fieldId);
    }
    return { filled, failed };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "formflow:scan") sendResponse(scan());
    else if (msg?.type === "formflow:fill") sendResponse(fill(Array.isArray(msg.items) ? msg.items : []));
  });
})();

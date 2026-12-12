// FormFlow popup: show profile status, scan the active tab, preview suggestions, fill approved fields.
const API_BASE = "http://localhost:3001";
const DASHBOARD_URL = "http://localhost:5173/";
const SAFE_CONFIDENCE = 0.85;

const $ = (id) => document.getElementById(id);
const statusEl = $("profile-status");
const scanBtn = $("scan");
const messageEl = $("message");
const resultsEl = $("results");
const listEl = $("list");
const fillBtn = $("fill");
const selectSafeBtn = $("select-safe");

let profile = null;
let suggestions = []; // { field, mapping }

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c) node.append(c);
  return node;
}

function showMessage(kind, text) {
  messageEl.hidden = !text;
  messageEl.className = `message ${kind}`;
  messageEl.textContent = text || "";
}

function hasValues(p) {
  return p && Object.entries(p).some(([k, v]) => (k === "skills" ? Array.isArray(v) && v.length : typeof v === "string" && v.trim()));
}

/* ---------- profile status ---------- */

function renderStatus() {
  statusEl.replaceChildren();
  if (hasValues(profile)) {
    const name = [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "Your profile";
    const initials = [profile.firstName, profile.lastName].filter(Boolean).map((s) => s[0].toUpperCase()).join("") || "?";
    statusEl.append(
      el("div", { class: "avatar", "aria-hidden": "true", text: initials }),
      el(
        "div",
        {},
        el("div", { class: "title", text: name }),
        el("div", { class: "sub" }, el("span", { class: "dot ok", "aria-hidden": "true" }), "Profile ready to use"),
      ),
    );
    scanBtn.disabled = false;
  } else {
    const link = el("a", { href: DASHBOARD_URL, target: "_blank", text: "Open the FormFlow dashboard" });
    statusEl.append(
      el(
        "div",
        {},
        el("div", { class: "title" }, el("span", { class: "dot off", "aria-hidden": "true" }), "No profile saved"),
        el("div", { class: "sub" }, link, " and save your profile first."),
      ),
    );
    scanBtn.disabled = true;
  }
}

/* ---------- scanning ---------- */

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendToTab(tabId, message) {
  await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
  return chrome.tabs.sendMessage(tabId, message);
}

function confidenceBadge(m) {
  if (!m.profileKey) return el("span", { class: "badge none", text: "No match" });
  const pct = `${Math.round(m.confidence * 100)}%`;
  if (m.confidence >= 0.9) return el("span", { class: "badge high", text: `High · ${pct}` });
  if (m.confidence >= 0.75) return el("span", { class: "badge medium", text: `Medium · ${pct}` });
  return el("span", { class: "badge", text: `Low · ${pct}` });
}

function fieldTitle(f) {
  return f.label || f.placeholder || f.name || f.id || "Unlabelled field";
}

function updateFillButton() {
  const n = listEl.querySelectorAll("input[type=checkbox]:checked").length;
  fillBtn.disabled = n === 0;
  fillBtn.textContent = n ? `Fill ${n} selected field${n === 1 ? "" : "s"}` : "Fill selected fields";
}

function renderResults(skipped) {
  listEl.replaceChildren();
  const matched = suggestions.filter((s) => s.mapping.profileKey && s.mapping.value);
  const unmatched = suggestions.filter((s) => !(s.mapping.profileKey && s.mapping.value));

  for (const { field, mapping } of matched) {
    const id = `cb-${field.fieldId}`;
    const checkbox = el("input", { type: "checkbox", id });
    checkbox.dataset.fieldId = field.fieldId;
    checkbox.addEventListener("change", updateFillButton);
    listEl.append(
      el(
        "li",
        { class: "item" },
        checkbox,
        el(
          "label",
          { class: "body", for: id },
          el("div", { class: "label" }, el("span", { text: fieldTitle(field) }), confidenceBadge(mapping)),
          el("div", { class: "value", text: mapping.value }),
          el("div", {
            class: "reason",
            text: mapping.source === "ai" ? `AI: ${mapping.reason}` : mapping.source === "notes" ? `From your extra info · ${mapping.reason}` : mapping.reason,
          }),
        ),
      ),
    );
  }
  for (const { field, mapping } of unmatched) {
    listEl.append(
      el(
        "li",
        { class: "item unmatched" },
        el(
          "div",
          { class: "body" },
          el("div", { class: "label" }, el("span", { text: fieldTitle(field) }), confidenceBadge({ profileKey: null })),
          el("div", { class: "reason", text: mapping.reason }),
        ),
      ),
    );
  }

  $("results-title").textContent = `${matched.length} of ${suggestions.length} fields matched`;
  selectSafeBtn.hidden = !matched.some((s) => s.mapping.confidence >= SAFE_CONFIDENCE);
  resultsEl.hidden = false;
  updateFillButton();
  if (skipped) showMessage("info", `Skipped ${skipped} sensitive field${skipped === 1 ? "" : "s"} (passwords, payment or ID). FormFlow never fills those.`);
}

async function scan() {
  showMessage("", "");
  resultsEl.hidden = true;
  scanBtn.disabled = true;
  scanBtn.textContent = "Scanning…";
  try {
    const tab = await activeTab();
    if (!tab?.id || !/^https?:|^file:/.test(tab.url || "")) {
      throw new Error("FormFlow can't scan this page. Open a website form and try again.");
    }
    let scanResult;
    try {
      scanResult = await sendToTab(tab.id, { type: "formflow:scan" });
    } catch {
      throw new Error("FormFlow can't access this page. Reload the page and try again.");
    }
    const fields = scanResult?.fields ?? [];
    if (!fields.length) {
      showMessage("info", scanResult?.skipped ? "Only sensitive fields were found, so there's nothing FormFlow can fill." : "No supported form fields found on this page.");
      return;
    }

    scanBtn.textContent = "Matching fields…";
    let res;
    try {
      res = await fetch(`${API_BASE}/api/form/map`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, fields }),
      });
    } catch {
      throw new Error("Couldn't reach the FormFlow server. Make sure the backend is running on localhost:3001.");
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(data?.mappings)) throw new Error(data?.error || "The server couldn't match these fields.");

    const byId = new Map(data.mappings.map((m) => [m.fieldId, m]));
    suggestions = fields.map((field) => ({
      field,
      mapping: byId.get(field.fieldId) ?? { fieldId: field.fieldId, profileKey: null, value: "", confidence: 0, reason: "No matching profile field." },
    }));
    renderResults(scanResult.skipped);
    if (data.warning) showMessage("info", data.warning);
  } catch (err) {
    showMessage("error", err.message || "Something went wrong.");
  } finally {
    scanBtn.textContent = "Scan Form";
    scanBtn.disabled = !hasValues(profile);
  }
}

/* ---------- filling ---------- */

async function fill() {
  const ids = new Set([...listEl.querySelectorAll("input[type=checkbox]:checked")].map((c) => c.dataset.fieldId));
  const items = suggestions.filter((s) => ids.has(s.field.fieldId)).map((s) => ({ fieldId: s.field.fieldId, value: s.mapping.value }));
  if (!items.length) return;
  fillBtn.disabled = true;
  try {
    const tab = await activeTab();
    const result = await sendToTab(tab.id, { type: "formflow:fill", items });
    const filled = result?.filled ?? 0;
    const failed = result?.failed?.length ?? 0;
    if (filled) {
      showMessage(
        "success",
        `Filled ${filled} field${filled === 1 ? "" : "s"}.${failed ? ` ${failed} couldn't be filled.` : ""} Review the form and submit it yourself.`,
      );
    } else {
      showMessage("error", "No fields were filled. The page may have changed, so scan again.");
    }
  } catch {
    showMessage("error", "Couldn't fill the form. Reload the page and scan again.");
  } finally {
    updateFillButton();
  }
}

selectSafeBtn.addEventListener("click", () => {
  for (const cb of listEl.querySelectorAll("input[type=checkbox]")) {
    const s = suggestions.find((x) => x.field.fieldId === cb.dataset.fieldId);
    if (s && s.mapping.confidence >= SAFE_CONFIDENCE) cb.checked = true;
  }
  updateFillButton();
});
scanBtn.addEventListener("click", scan);
fillBtn.addEventListener("click", fill);

chrome.storage.local.get("profile").then(({ profile: p }) => {
  profile = p ?? null;
  renderStatus();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && "profile" in changes) {
    profile = changes.profile.newValue ?? null;
    renderStatus();
  }
});

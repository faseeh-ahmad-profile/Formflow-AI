"use client";

import { useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import Modal from "@/components/Modal";
import { recheckExtension } from "@/services/storage";

function ChromeMark() {
  return (
    <span
      aria-hidden
      className="relative grid size-11 shrink-0 place-items-center rounded-full"
      style={{ background: "conic-gradient(from -60deg, #ea4335 0 120deg, #fbbc04 120deg 240deg, #34a853 240deg 360deg)" }}
    >
      <span className="grid size-5.5 place-items-center rounded-full bg-white">
        <span className="size-3.5 rounded-full bg-[#4285f4]" />
      </span>
    </span>
  );
}

/** `connected`: true = detected, false = not detected, null = still checking. */
export default function ExtensionCard({ connected }: { connected: boolean | null }) {
  const [open, setOpen] = useState(false);
  const [checkResult, setCheckResult] = useState<"idle" | "found" | "missing">("idle");

  const checking = connected === null;

  function handleCheck() {
    setCheckResult(recheckExtension() ? "found" : "missing");
  }

  function close() {
    setOpen(false);
    setCheckResult("idle");
  }

  return (
    <section aria-labelledby="extension-heading" className="flex h-full flex-col rounded-md bg-surface p-6 shadow-card">
      <div className="flex items-center gap-3">
        <ChromeMark />
        <div className="min-w-0">
          <h2 id="extension-heading" className="text-[15px] leading-5 font-title">
            FormFlow for Chrome
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] leading-[17px] text-ink-muted" role="status">
            {checking ? (
              <LoaderCircle className="size-3 animate-spin text-ink-quiet" aria-hidden />
            ) : (
              <span
                aria-hidden
                className={`size-2 rounded-full ${connected ? "bg-ok" : "bg-ink-quiet/60"}`}
              />
            )}
            {checking ? "Checking…" : connected ? "Connected" : "Not connected"}
          </p>
        </div>
      </div>

      <p className="mt-4 flex-1 text-[15px] leading-5 text-ink-muted">
        {connected
          ? "Your profile is ready to use on supported forms. You approve every field before it's filled."
          : "Your profile is saved and ready. Install the extension to use it on supported forms."}
      </p>

      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={checking}
        className={`mt-5 inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium text-black transition-colors disabled:opacity-60 ${
          connected ? "bg-chip hover:bg-[#e8e5e5]" : "bg-sky hover:bg-sky-hover"
        }`}
      >
        {connected ? "Open Extension Setup" : "Install Extension"}
      </button>

      <Modal open={open} onClose={close} title={connected ? "FormFlow for Chrome" : "Install FormFlow for Chrome"}>
        {connected ? (
          <div className="space-y-4 text-[15px] leading-6 text-ink-muted">
            <p>The extension is connected to this page.</p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Open a supported form in another tab.</li>
              <li>Click the FormFlow icon in the Chrome toolbar.</li>
              <li>Review the suggested values and approve the fields you want filled.</li>
              <li>Submit the form yourself. FormFlow never submits for you.</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-4 text-[15px] leading-6 text-ink-muted">
            <p>
              FormFlow for Chrome isn&apos;t on the Chrome Web Store yet. For this prototype, load it as an unpacked
              extension:
            </p>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                Open <code className="rounded-full bg-chip px-2 py-0.5 text-[13px] text-ink">chrome://extensions</code>{" "}
                in a new tab.
              </li>
              <li>Turn on Developer mode.</li>
              <li>Choose Load unpacked and select the FormFlow extension folder.</li>
              <li>Come back here and check the connection.</li>
            </ol>
            <div aria-live="polite" className="min-h-5 text-[14px] leading-5">
              {checkResult === "missing" && <p className="text-danger">Extension not detected yet. Finish the steps above and try again.</p>}
              {checkResult === "found" && <p className="text-ok">Extension detected.</p>}
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {!connected && (
            <button
              type="button"
              onClick={handleCheck}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-sky px-4 text-sm font-medium text-black transition-colors hover:bg-sky-hover"
            >
              <RefreshCw className="size-4" aria-hidden />
              Check connection
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="h-10 rounded-full bg-chip px-5 text-sm font-medium text-black transition-colors hover:bg-[#e8e5e5]"
          >
            Close
          </button>
        </div>
      </Modal>
    </section>
  );
}

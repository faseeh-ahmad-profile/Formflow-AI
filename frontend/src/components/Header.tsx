import { Settings, Sparkles } from "lucide-react";

export default function Header({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <header className="relative mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5 sm:px-8">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-sky text-black" aria-hidden>
          <Sparkles className="size-4" />
        </span>
        <span className="text-[17px] font-title tracking-tight">FormFlow AI</span>
      </div>
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Settings"
        className="grid size-10 place-items-center rounded-full text-ink-muted transition-colors hover:bg-chip"
      >
        <Settings className="size-5" />
      </button>
    </header>
  );
}

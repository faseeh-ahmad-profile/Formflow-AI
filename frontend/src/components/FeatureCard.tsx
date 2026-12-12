import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  onClick: () => void;
}

export default function FeatureCard({ icon: Icon, title, description, onClick }: FeatureCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-4 rounded-md bg-surface p-5 text-left shadow-card transition-shadow hover:shadow-lift"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-chip text-ink" aria-hidden>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-title">{title}</span>
        <span className="mt-0.5 block text-[15px] leading-5 text-ink-muted">{description}</span>
      </span>
      <ArrowRight
        className="size-5 shrink-0 text-ink-icon transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </button>
  );
}

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GlassCardProps {
  testId: string;
  label: string;
  title: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function GlassCard({ testId, label, title, icon, actions, className, children }: GlassCardProps) {
  return (
    <section data-testid={testId} className={cn("kira-glass kira-rise rounded-2xl p-5", className)}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {icon && (
            <span className="grid size-9 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
              {icon}
            </span>
          )}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-400/80">{label}</p>
            <h2 className="font-heading text-[17px] font-semibold leading-tight text-white">{title}</h2>
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2.5" data-testid="card-skeleton">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded bg-sky-400/10" style={{ width: `${90 - i * 15}%` }} />
      ))}
      <p className="pt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">Veri bekleniyor</p>
    </div>
  );
}

export function HudButton({
  children,
  onClick,
  testId,
  variant = "ghost",
  disabled,
  className,
  title,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  testId: string;
  variant?: "ghost" | "primary" | "danger" | "outline";
  disabled?: boolean;
  className?: string;
  title?: string;
  type?: "button" | "submit";
}) {
  const styles = {
    ghost: "text-sky-200/90 hover:bg-sky-400/10 hover:text-white",
    outline: "border border-sky-400/25 text-sky-100 hover:border-sky-300/60 hover:bg-sky-400/10",
    primary:
      "bg-sky-400 text-[#070B14] font-semibold hover:bg-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.25)] hover:shadow-[0_0_28px_rgba(56,189,248,0.45)]",
    danger: "border border-rose-400/25 text-rose-200 hover:bg-rose-400/10 hover:border-rose-300/50",
  }[variant];
  return (
    <button
      type={type}
      data-testid={testId}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs transition-[background-color,color,border-color,box-shadow,transform] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
        styles,
        className,
      )}
    >
      {children}
    </button>
  );
}

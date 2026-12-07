import type { CoreState } from "@/lib/kira-types";
import { CORE_LABELS, CORE_STATUS_TEXT } from "@/lib/kira-types";
import { kiraApi, useKiraMutation } from "@/lib/kira-store";
import { cn } from "@/lib/utils";
import { ReactorCore } from "./ReactorCore";

const STATES: CoreState[] = ["idle", "listening", "speaking", "focus"];

export function CoreStage({ core, compact }: { core: CoreState; compact?: boolean }) {
  const setCore = useKiraMutation((c: CoreState) => kiraApi.core(c));
  return (
    <section data-testid="core-stage" className="flex flex-col items-center">
      <ReactorCore state={core} className={compact ? "w-[190px]" : "w-[min(340px,100%)]"} />
      <h1
        data-testid="kira-logo"
        className={cn("kira-logo font-heading font-bold tracking-[0.45em] pl-[0.45em]", compact ? "-mt-1 text-3xl" : "-mt-3 text-5xl")}
      >
        KIRA
      </h1>
      <div className="mt-1 h-px w-24 bg-gradient-to-r from-transparent via-sky-400 to-transparent" />
      <p data-testid="core-status-text" className="mt-3 text-center text-sm text-sky-100/80">
        {CORE_STATUS_TEXT[core]}
      </p>
      <div data-testid="core-state-switcher" className="mt-4 flex flex-wrap justify-center gap-1.5">
        {STATES.map((s) => (
          <button
            key={s}
            type="button"
            data-testid={`core-state-${s}`}
            data-active={core === s}
            onClick={() => core !== s && setCore.mutate(s)}
            className={cn(
              "h-7 rounded-full border px-3 font-mono text-[10px] uppercase tracking-[0.14em] transition-[background-color,border-color,color] duration-300",
              core === s
                ? s === "focus"
                  ? "border-rose-400/50 bg-rose-500/15 text-rose-100"
                  : s === "listening"
                    ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-100"
                    : "border-sky-400/50 bg-sky-400/15 text-sky-50"
                : "border-sky-400/10 text-slate-500 hover:border-sky-400/30 hover:text-sky-100",
            )}
          >
            {CORE_LABELS[s]}
          </button>
        ))}
      </div>
    </section>
  );
}

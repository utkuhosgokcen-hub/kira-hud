import { useEffect, useState } from "react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { Briefcase, Circle, Gamepad2, Lock, LockOpen, Mic, MicOff, Monitor, Moon, ShieldCheck, ShieldOff, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import type { ContextMode, Indicators, KiraState } from "@/lib/kira-types";
import { CONTEXT_LABELS } from "@/lib/kira-types";
import { kiraApi, useKiraMutation, useLinkStatus } from "@/lib/kira-store";
import { cn } from "@/lib/utils";

const MODE_ICONS: Record<ContextMode, ReactNode> = {
  normal: <Circle className="size-3.5" />,
  game: <Gamepad2 className="size-3.5" />,
  work: <Briefcase className="size-3.5" />,
  night: <Moon className="size-3.5" />,
};
const MODES: ContextMode[] = ["normal", "game", "work", "night"];

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function Indicator({
  testId,
  on,
  label,
  iconOn,
  iconOff,
  tone = "sky",
  onToggle,
  compact,
}: {
  testId: string;
  on: boolean;
  label: string;
  iconOn: ReactNode;
  iconOff: ReactNode;
  tone?: "sky" | "emerald" | "amber";
  onToggle: () => void;
  compact?: boolean;
}) {
  const toneOn = {
    sky: "border-sky-400/40 bg-sky-400/10 text-sky-200",
    emerald: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
    amber: "border-amber-400/40 bg-amber-400/10 text-amber-200",
  }[tone];
  return (
    <button
      type="button"
      data-testid={testId}
      data-on={on}
      onClick={onToggle}
      title={`${label}: ${on ? "açık" : "kapalı"}`}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-[background-color,border-color,color] duration-300",
        on ? toneOn : "border-slate-700/60 bg-transparent text-slate-500 hover:text-slate-300",
      )}
    >
      {on ? iconOn : iconOff}
      {!compact && <span>{label}</span>}
    </button>
  );
}

export function TopBar({ state, compact }: { state: KiraState | undefined; compact?: boolean }) {
  const now = useClock();
  const link = useLinkStatus();
  const setMode = useKiraMutation((m: ContextMode) => kiraApi.context(m));
  const toggle = useKiraMutation((key: keyof Indicators) =>
    kiraApi.patch({ indicators: { [key]: !(state?.indicators[key] ?? false) } }),
  );
  const ind = state?.indicators;
  const mode = state?.context_mode ?? "normal";

  return (
    <header data-testid="hud-top-bar" className="kira-glass relative z-30 shrink-0 rounded-none border-x-0 border-t-0 px-4 py-2.5 lg:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <span className="font-heading text-lg font-bold tracking-[0.3em] kira-logo">KIRA</span>
          <span
            data-testid="hud-link-status"
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                link === "live" ? "kira-blink bg-emerald-400" : link === "connecting" ? "bg-amber-400" : "bg-slate-600",
              )}
            />
            {link === "live" ? "Canlı" : link === "connecting" ? "Bağlanıyor" : "Çevrimdışı"}
          </span>
        </div>

        <div
          data-testid="context-mode-switcher"
          className={cn("flex items-center gap-1 rounded-full border border-sky-400/15 bg-[#070B14]/60 p-1", compact ? "order-3 w-full justify-between" : "")}
        >
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              data-testid={`context-mode-${m}`}
              data-active={mode === m}
              onClick={() => mode !== m && setMode.mutate(m)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs transition-[background-color,color,box-shadow] duration-300",
                compact && "flex-1 justify-center",
                mode === m
                  ? m === "game"
                    ? "bg-rose-500/20 text-rose-100 shadow-[0_0_14px_rgba(244,63,94,0.25)]"
                    : "bg-sky-400/20 text-sky-50 shadow-[0_0_14px_rgba(56,189,248,0.25)]"
                  : "text-slate-400 hover:text-sky-100",
              )}
            >
              {MODE_ICONS[m]}
              {CONTEXT_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Indicator
            testId="indicator-pc"
            compact={compact}
            on={!!ind?.pc_connected}
            label="PC Bağlı"
            iconOn={<Monitor className="size-3.5" />}
            iconOff={<Monitor className="size-3.5" />}
            tone="emerald"
            onToggle={() => toggle.mutate("pc_connected")}
          />
          <Indicator
            testId="indicator-mobile-bridge"
            compact={compact}
            on={!!ind?.mobile_bridge}
            label="Mobil Köprü"
            iconOn={<Smartphone className="size-3.5" />}
            iconOff={<Smartphone className="size-3.5" />}
            tone="emerald"
            onToggle={() => toggle.mutate("mobile_bridge")}
          />
          <Indicator
            testId="indicator-voice-lock"
            compact={compact}
            on={!!ind?.voice_lock}
            label="Ses Kilidi"
            iconOn={<MicOff className="size-3.5" />}
            iconOff={<Mic className="size-3.5" />}
            tone="amber"
            onToggle={() => toggle.mutate("voice_lock")}
          />
          <Indicator
            testId="indicator-security-lock"
            compact={compact}
            on={!!ind?.security_lock}
            label="Güvenlik"
            iconOn={ind?.security_lock ? <ShieldCheck className="size-3.5" /> : <Lock className="size-3.5" />}
            iconOff={compact ? <LockOpen className="size-3.5" /> : <ShieldOff className="size-3.5" />}
            onToggle={() => toggle.mutate("security_lock")}
          />
          {!compact && (
            <span data-testid="hud-clock" className="ml-2 hidden font-mono text-xs tabular-nums text-sky-200/80 xl:inline">
              {format(now, "d MMM EEE · HH:mm", { locale: tr })}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}

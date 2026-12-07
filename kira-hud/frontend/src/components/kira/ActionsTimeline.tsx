import { Activity, Layers, MessageSquare, Monitor, Smartphone, Terminal } from "lucide-react";
import type { ReactNode } from "react";
import type { SystemAction } from "@/lib/kira-types";
import { ago, clock } from "@/lib/time";
import { cn } from "@/lib/utils";
import { CardSkeleton, GlassCard } from "./GlassCard";

const SOURCE_ICON: Record<SystemAction["source"], ReactNode> = {
  pc: <Monitor className="size-3" />,
  context: <Layers className="size-3" />,
  phone: <Smartphone className="size-3" />,
  command: <Terminal className="size-3" />,
  message: <MessageSquare className="size-3" />,
};
const STATUS_DOT: Record<SystemAction["status"], string> = {
  success: "bg-emerald-400 shadow-[0_0_8px_#34D399]",
  warning: "bg-amber-400 shadow-[0_0_8px_#FBBF24]",
  info: "bg-sky-400 shadow-[0_0_8px_#38BDF8]",
};

export function ActionsTimeline({ actions, className }: { actions: SystemAction[] | undefined; className?: string }) {
  return (
    <GlassCard
      testId="system-actions-timeline"
      label="Arka plan"
      title="Son Sistem Aksiyonları"
      icon={<Activity className="size-4" />}
      className={className}
    >
      {!actions ? (
        <CardSkeleton lines={4} />
      ) : actions.length === 0 ? (
        <p data-testid="actions-empty" className="text-sm text-slate-400">Henüz aksiyon yok.</p>
      ) : (
        <ol className="kira-scroll relative max-h-[320px] space-y-3.5 overflow-y-auto pr-1">
          <span className="absolute bottom-2 left-[5px] top-2 w-px bg-gradient-to-b from-sky-400/40 via-sky-400/15 to-transparent" aria-hidden />
          {actions.slice(0, 12).map((a) => (
            <li key={a.id} data-testid={`action-item-${a.id}`} className="kira-rise relative flex gap-3 pl-0">
              <span className={cn("relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-[#0D162B]", STATUS_DOT[a.status])} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">{SOURCE_ICON[a.source]}</span>
                  <p className="truncate text-sm text-white">{a.title}</p>
                  <span className="ml-auto shrink-0 font-mono text-[10px] tabular-nums text-slate-500" title={ago(a.time)}>
                    {clock(a.time)}
                  </span>
                </div>
                {a.detail && <p className="mt-0.5 truncate text-xs text-slate-400">{a.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </GlassCard>
  );
}

import { useState } from "react";
import { Headphones, Newspaper, Square } from "lucide-react";
import { toast } from "sonner";
import type { News } from "@/lib/kira-types";
import { speak, stopSpeaking, useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";
import { CardSkeleton, GlassCard, HudButton } from "./GlassCard";

type Scope = "general" | "city";

export function NewsCard({ news }: { news: News | undefined }) {
  const [scope, setScope] = useState<Scope>("general");
  const voice = useVoiceStatus();
  const items = news ? news[scope].slice(0, 4) : [];

  const listen = () => {
    if (!news) return;
    const intro = scope === "general" ? "Günün genel özeti." : `${news.city_name} için günün özeti.`;
    const text = items.map((n) => `${n.title}. ${n.summary}`).join(" ");
    if (!speak(`${intro} ${text}`)) toast.error("Tarayıcın sesli okumayı desteklemiyor");
  };

  return (
    <GlassCard
      testId="news-summary-card"
      label="Gündem"
      title="Günlük Haber Özeti"
      icon={<Newspaper className="size-4" />}
      actions={
        voice === "speaking" ? (
          <HudButton testId="news-stop-button" variant="outline" onClick={stopSpeaking}>
            <Square className="size-3" /> Durdur
          </HudButton>
        ) : (
          <HudButton testId="news-listen-button" variant="outline" onClick={listen} disabled={!news}>
            <Headphones className="size-3.5" /> Sesli Dinle
          </HudButton>
        )
      }
    >
      <div className="mb-3 inline-flex rounded-full border border-sky-400/15 bg-[#070B14]/60 p-1" role="tablist">
        {(["general", "city"] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={scope === s}
            data-testid={`news-scope-${s}`}
            onClick={() => setScope(s)}
            className={cn(
              "h-7 rounded-full px-3 text-xs transition-[background-color,color] duration-300",
              scope === s ? "bg-sky-400/20 text-sky-50" : "text-slate-400 hover:text-sky-100",
            )}
          >
            {s === "general" ? "Genel" : news?.city_name ?? "Şehir"}
          </button>
        ))}
      </div>
      {!news ? (
        <CardSkeleton lines={4} />
      ) : items.length === 0 ? (
        <p data-testid="news-empty" className="text-sm text-slate-400">Bu seçim için özet yok.</p>
      ) : (
        <ol className="space-y-3" data-testid="news-list">
          {items.map((n, i) => (
            <li key={n.id} data-testid={`news-item-${n.id}`} className="kira-rise flex gap-3" style={{ animationDelay: `${i * 60}ms` }}>
              <span className="mt-0.5 font-mono text-xs tabular-nums text-sky-400/70">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <p className="text-sm font-medium leading-snug text-white">
                  {n.title}
                  <span className="ml-2 rounded border border-sky-400/20 px-1.5 py-px align-middle font-mono text-[9px] uppercase tracking-[0.12em] text-sky-300/80">
                    {n.tag}
                  </span>
                </p>
                <p className="mt-0.5 text-[13px] leading-snug text-slate-400">{n.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </GlassCard>
  );
}

import { Mail as MailIcon, PenLine, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import type { Mail } from "@/lib/kira-types";
import { kiraApi, useKiraMutation } from "@/lib/kira-store";
import { speak, stopSpeaking, useVoiceStatus } from "@/lib/speech";
import { ago } from "@/lib/time";
import { cn } from "@/lib/utils";
import { CardSkeleton, GlassCard, HudButton } from "./GlassCard";

export function MailCard({ mails }: { mails: Mail[] | undefined }) {
  const voice = useVoiceStatus();
  const markRead = useKiraMutation((id: string) => kiraApi.mailRead(id));
  const draft = useKiraMutation(
    (id: string) => kiraApi.mailDraft(id),
    () => toast.success("Yanıt taslağı hazırlandı — onay kartında bekliyor"),
  );
  const unread = mails?.filter((m) => !m.read).length ?? 0;

  const readAll = () => {
    if (!mails?.length) return;
    const text = mails
      .map((m, i) => `${i + 1}. ${m.sender.split("·")[0]} — ${m.subject}. ${m.summary}`)
      .join(" ");
    if (!speak(`Bugün ${mails.length} önemli mailin var. ${text}`)) toast.error("Tarayıcın sesli okumayı desteklemiyor");
  };

  const readOne = (m: Mail) => {
    speak(`${m.sender.split("·")[0]} yazıyor: ${m.subject}. ${m.summary}`);
    if (!m.read) markRead.mutate(m.id);
  };

  return (
    <GlassCard
      testId="mail-summary-card"
      label={mails ? `${unread} okunmamış` : "Gelen kutusu"}
      title="Günlük Mail Özeti"
      icon={<MailIcon className="size-4" />}
      actions={
        voice === "speaking" ? (
          <HudButton testId="mail-stop-speaking-button" variant="outline" onClick={stopSpeaking}>
            <Square className="size-3" /> Durdur
          </HudButton>
        ) : (
          <HudButton testId="mail-read-all-button" variant="outline" onClick={readAll} disabled={!mails?.length}>
            <Volume2 className="size-3.5" /> Sesli Oku
          </HudButton>
        )
      }
    >
      {!mails ? (
        <CardSkeleton lines={4} />
      ) : mails.length === 0 ? (
        <p data-testid="mail-empty" className="text-sm text-slate-400">Önemli yeni mail yok. Sakin bir gün.</p>
      ) : (
        <ul className="space-y-2">
          {mails.map((m) => (
            <li
              key={m.id}
              data-testid={`mail-item-${m.id}`}
              className={cn(
                "group rounded-xl border px-3 py-2.5 transition-[border-color,background-color] duration-300",
                m.read ? "border-transparent bg-[#070B14]/30" : "border-sky-400/15 bg-sky-400/[0.04] hover:border-sky-400/30",
              )}
            >
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    m.priority === "high" ? "bg-amber-400 shadow-[0_0_8px_#FBBF24]" : m.read ? "bg-slate-600" : "bg-sky-400",
                  )}
                />
                <p className={cn("truncate text-sm", m.read ? "text-slate-400" : "font-medium text-white")}>{m.sender}</p>
                <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-500">{ago(m.time)}</span>
              </div>
              <p className="mt-1 text-[13px] font-medium text-sky-100/90">{m.subject}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-slate-400">{m.summary}</p>
              <div className="mt-2 flex gap-1.5">
                <HudButton testId={`mail-speak-${m.id}`} onClick={() => readOne(m)} className="h-7 px-2">
                  <Volume2 className="size-3" /> Oku
                </HudButton>
                <HudButton
                  testId={`mail-draft-${m.id}`}
                  onClick={() => draft.mutate(m.id)}
                  disabled={draft.isPending}
                  className="h-7 px-2"
                >
                  <PenLine className="size-3" /> Taslak Hazırla
                </HudButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}

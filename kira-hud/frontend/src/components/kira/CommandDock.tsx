import { useState, type FormEvent } from "react";
import { CornerDownLeft, Mic, MicOff, Square } from "lucide-react";
import { toast } from "sonner";
import { kiraApi, useKiraMutation } from "@/lib/kira-store";
import { canListen, listen, stopListening, stopSpeaking, useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";

const CHIPS = ["Oyun profilini başlat", "PC'yi 1 saat sonra uyut", "Yarın 9'da hatırlat", "Müziği kıs"];

export function CommandDock({ voiceLocked, mobile }: { voiceLocked: boolean; mobile?: boolean }) {
  const [text, setText] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const voice = useVoiceStatus();
  const send = useKiraMutation(
    (v: { text: string; source: "text" | "voice" }) => kiraApi.command(v.text, v.source),
    (v) => {
      setText("");
      setLast(v.text);
    },
  );

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (text.trim()) send.mutate({ text: text.trim(), source: "text" });
  };

  const toggleMic = () => {
    if (voice === "listening") return stopListening();
    if (voice === "speaking") return stopSpeaking();
    if (voiceLocked) return toast.warning("Ses kilidi açık — mikrofon devre dışı");
    if (!canListen()) return toast.error("Bu tarayıcı Türkçe ses tanımayı desteklemiyor");
    listen(
      (heard) => send.mutate({ text: heard, source: "voice" }),
      (msg) => toast.error(msg),
    );
  };

  return (
    <div
      data-testid="command-dock"
      className={cn("pointer-events-auto mx-auto w-full", mobile ? "px-3 pb-[max(12px,env(safe-area-inset-bottom))]" : "max-w-3xl px-4 pb-2")}
    >
      {!mobile && (
        <div className="mb-2 flex flex-wrap justify-center gap-1.5">
          {CHIPS.map((c, i) => (
            <button
              key={c}
              type="button"
              data-testid={`command-chip-${i}`}
              onClick={() => send.mutate({ text: c, source: "text" })}
              className="kira-glass h-7 rounded-full px-3 text-xs text-sky-100/80 transition-[color,border-color] duration-200 hover:text-white"
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} className="kira-glass flex items-center gap-2 rounded-2xl p-2 pl-4 shadow-[0_0_40px_rgba(56,189,248,0.08)]">
        <span className="font-mono text-sm text-sky-400">›</span>
        <input
          data-testid="command-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={voice === "listening" ? "Dinliyorum…" : "Kira'ya bir komut ver…"}
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-slate-500"
        />
        <button
          type="submit"
          data-testid="command-send-button"
          disabled={!text.trim() || send.isPending}
          className="grid size-10 place-items-center rounded-xl text-sky-300 transition-[background-color,color,opacity] duration-200 hover:bg-sky-400/10 disabled:opacity-30"
          title="Gönder"
        >
          <CornerDownLeft className="size-4" />
        </button>
        <button
          type="button"
          data-testid="command-mic-button"
          data-voice={voice}
          onClick={toggleMic}
          title={voiceLocked ? "Ses kilidi açık" : "Sesli komut"}
          className={cn(
            "relative grid place-items-center rounded-xl transition-[background-color,box-shadow,transform] duration-300 active:scale-95",
            mobile ? "size-14" : "size-11",
            voice === "listening"
              ? "bg-emerald-400 text-[#070B14] shadow-[0_0_30px_rgba(52,211,153,0.6)]"
              : voice === "speaking"
                ? "bg-sky-300 text-[#070B14] shadow-[0_0_30px_rgba(125,211,252,0.5)]"
                : voiceLocked
                  ? "bg-slate-700/60 text-slate-400"
                  : "bg-sky-400 text-[#070B14] shadow-[0_0_22px_rgba(56,189,248,0.4)] hover:shadow-[0_0_32px_rgba(56,189,248,0.6)]",
          )}
        >
          {voice === "listening" && <span className="absolute inset-0 animate-ping rounded-xl bg-emerald-400/40" />}
          {voice === "speaking" ? <Square className="size-4" /> : voiceLocked ? <MicOff className="size-5" /> : <Mic className="size-5" />}
        </button>
      </form>
      <p data-testid="command-last" className="mt-1.5 h-4 truncate px-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
        {last ? `Kayda alındı · ${last}` : voice === "listening" ? "Dinleniyor — konuşabilirsin" : ""}
      </p>
    </div>
  );
}

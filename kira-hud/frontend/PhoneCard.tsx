import { useState, type FormEvent, type ReactNode } from "react";
import { BatteryMedium, Bell, Send, Signal, Smartphone, StickyNote, Terminal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { apiDelete } from "@/lib/api";
import type { FeedItem, KiraState, Phone } from "@/lib/kira-types";
import { kiraApi, useKiraMutation } from "@/lib/kira-store";
import { ago } from "@/lib/time";
import { cn } from "@/lib/utils";
import { CardSkeleton, GlassCard, HudButton } from "./GlassCard";

const KIND: Record<FeedItem["kind"], { icon: ReactNode; label: string; cls: string }> = {
  note: { icon: <StickyNote className="size-3" />, label: "Not", cls: "text-sky-300" },
  command: { icon: <Terminal className="size-3" />, label: "Komut", cls: "text-cyan-200" },
  notification: { icon: <Bell className="size-3" />, label: "Bildirim", cls: "text-emerald-300" },
};

type Tab = "note" | "notify";
const apiDeleteFeed = (id: string) => apiDelete<KiraState>(`/feed/${id}`);

export function PhoneCard({
  phone,
  feed,
  bridge,
  className,
}: {
  phone: Phone | undefined;
  feed: FeedItem[] | undefined;
  bridge: boolean;
  className?: string;
}) {
  const [tab, setTab] = useState<Tab>("note");
  const [note, setNote] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const addNote = useKiraMutation((t: string) => kiraApi.note(t), () => setNote(""));
  const notify = useKiraMutation(
    (v: { title: string; body: string }) => kiraApi.notify(v.title, v.body),
    () => {
      setTitle("");
      setBody("");
      toast.success("Telefona bildirim iletildi");
    },
  );
  const remove = useKiraMutation((id: string) => apiDeleteFeed(id));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (tab === "note" && note.trim()) addNote.mutate(note.trim());
    if (tab === "notify" && title.trim()) notify.mutate({ title: title.trim(), body: body.trim() });
  };

  return (
    <GlassCard
      testId="phone-sync-card"
      label={phone ? phone.device_name : "Telefon"}
      title="Telefon Bildirim & Hızlı Not"
      icon={<Smartphone className="size-4" />}
      className={className}
      actions={
        phone && (
          <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-slate-400">
            <span data-testid="phone-battery" className="inline-flex items-center gap-1">
              <BatteryMedium className="size-3.5 text-emerald-300" />%{phone.battery_pct}
            </span>
            <span data-testid="phone-ping" className="inline-flex items-center gap-1">
              <Signal className={cn("size-3.5", bridge ? "text-sky-300" : "text-slate-600")} />
              {bridge ? `${phone.ping_ms}ms` : "—"}
            </span>
          </div>
        )
      }
    >
      <div className="mb-3 inline-flex rounded-full border border-sky-400/15 bg-[#070B14]/60 p-1">
        {(["note", "notify"] as const).map((t) => (
          <button
            key={t}
            type="button"
            data-testid={`phone-tab-${t}`}
            onClick={() => setTab(t)}
            className={cn(
              "h-7 rounded-full px-3 text-xs transition-[background-color,color] duration-300",
              tab === t ? "bg-sky-400/20 text-sky-50" : "text-slate-400 hover:text-sky-100",
            )}
          >
            {t === "note" ? "Hızlı Not" : "Bildirim Gönder"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-2" data-testid={`phone-form-${tab}`}>
        {tab === "note" ? (
          <div className="flex gap-2">
            <Input
              data-testid="quick-note-input"
              placeholder="Aklına geleni yaz…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-9 border-sky-400/20 bg-[#070B14]/70 text-sm"
            />
            <HudButton testId="quick-note-submit" type="submit" variant="primary" className="h-9" disabled={!note.trim() || addNote.isPending}>
              Ekle
            </HudButton>
          </div>
        ) : (
          <>
            <Input
              data-testid="notify-title-input"
              placeholder="Bildirim başlığı"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 border-sky-400/20 bg-[#070B14]/70 text-sm"
            />
            <div className="flex gap-2">
              <Input
                data-testid="notify-body-input"
                placeholder="Mesaj (isteğe bağlı)"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="h-9 border-sky-400/20 bg-[#070B14]/70 text-sm"
              />
              <HudButton
                testId="notify-send-button"
                type="submit"
                variant="primary"
                className="h-9"
                disabled={!title.trim() || notify.isPending || !bridge}
                title={bridge ? "Telefona gönder" : "Mobil köprü kapalı"}
              >
                <Send className="size-3.5" /> Gönder
              </HudButton>
            </div>
            {!bridge && <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300/90">Mobil köprü kapalı</p>}
          </>
        )}
      </form>

      <div className="mt-4">
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">Not & komut akışı</p>
        {!feed ? (
          <CardSkeleton lines={2} />
        ) : feed.length === 0 ? (
          <p data-testid="feed-empty" className="text-sm text-slate-400">Akış boş.</p>
        ) : (
          <ul data-testid="feed-list" className="kira-scroll max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
            {feed.slice(0, 15).map((f) => (
              <li
                key={f.id}
                data-testid={`feed-item-${f.id}`}
                className="kira-rise group flex items-start gap-2.5 rounded-lg px-2 py-1.5 transition-colors duration-200 hover:bg-sky-400/[0.05]"
              >
                <span className={cn("mt-0.5", KIND[f.kind].cls)}>{KIND[f.kind].icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] leading-snug text-slate-200">
                    {f.title && <span className="font-medium text-white">{f.title}</span>}
                    {f.title && f.text && " — "}
                    {f.text}
                  </p>
                  <p className="font-mono text-[10px] text-slate-500">
                    {KIND[f.kind].label}
                    {f.source === "voice" ? " · sesli" : f.source === "external" ? " · dış kaynak" : ""} · {ago(f.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid={`feed-delete-${f.id}`}
                  onClick={() => remove.mutate(f.id)}
                  className="opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus:opacity-100 max-lg:opacity-60"
                  title="Sil"
                >
                  <Trash2 className="size-3.5 text-slate-500 hover:text-rose-300" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </GlassCard>
  );
}

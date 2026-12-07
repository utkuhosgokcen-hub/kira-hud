import { useState } from "react";
import { SiInstagram, SiWhatsapp } from "@icons-pack/react-simple-icons";
import { Check, Mail, MessageSquareDashed, Pencil, ShieldCheck, X } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import type { Draft } from "@/lib/kira-types";
import { kiraApi, useKiraMutation } from "@/lib/kira-store";
import { ago } from "@/lib/time";
import { CardSkeleton, GlassCard, HudButton } from "./GlassCard";

const PLATFORM: Record<Draft["platform"], { label: string; icon: ReactNode; cls: string }> = {
  whatsapp: { label: "WhatsApp", icon: <SiWhatsapp size={12} />, cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" },
  instagram: { label: "Instagram", icon: <SiInstagram size={12} />, cls: "border-pink-400/30 bg-pink-400/10 text-pink-200" },
  email: { label: "E-posta", icon: <Mail className="size-3" />, cls: "border-sky-400/30 bg-sky-400/10 text-sky-200" },
};

export function DraftCard({
  draft,
  securityLock,
  loaded,
}: {
  draft: Draft | null | undefined;
  securityLock: boolean;
  loaded: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [confirming, setConfirming] = useState(false);

  const save = useKiraMutation(
    (body: string) => kiraApi.draftEdit(body),
    () => {
      setEditing(false);
      toast.success("Taslak güncellendi");
    },
  );
  const decide = useKiraMutation(
    (d: "approve" | "cancel") => kiraApi.draftDecide(d),
    (d) => {
      setConfirming(false);
      if (d === "approve") toast.success(`Mesaj ${draft ? PLATFORM[draft.platform].label : ""} üzerinden gönderildi`);
      else toast("Taslak iptal edildi");
    },
  );

  const pending = draft?.status === "pending";

  const approve = () => {
    if (securityLock && !confirming) {
      setConfirming(true);
      return;
    }
    decide.mutate("approve");
  };

  return (
    <GlassCard
      testId="pending-message-draft-card"
      label={pending ? "Onay bekliyor" : "Mesajlar"}
      title="Onay Bekleyen Mesaj Taslağı"
      icon={<MessageSquareDashed className="size-4" />}
      actions={
        pending && (
          <span className="kira-blink inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-amber-200">
            Bekliyor
          </span>
        )
      }
    >
      {!loaded ? (
        <CardSkeleton />
      ) : !draft || !pending ? (
        <div data-testid="draft-empty" className="flex items-center gap-3 rounded-xl border border-dashed border-sky-400/15 px-4 py-5">
          <Check className="size-4 text-emerald-300" />
          <p className="text-sm text-slate-400">
            {draft?.status === "sent"
              ? `Son taslak ${draft.recipient} kişisine gönderildi.`
              : draft?.status === "cancelled"
                ? "Son taslak iptal edildi. Onay bekleyen mesaj yok."
                : "Onay bekleyen mesaj yok."}
          </p>
        </div>
      ) : (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span
              data-testid="draft-platform-badge"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] ${PLATFORM[draft.platform].cls}`}
            >
              {PLATFORM[draft.platform].icon}
              {PLATFORM[draft.platform].label}
            </span>
            <span className="text-xs text-slate-400">Kime:</span>
            <span data-testid="draft-recipient" className="truncate text-sm font-medium text-white">
              {draft.recipient}
            </span>
            <span className="ml-auto font-mono text-[10px] text-slate-500">{ago(draft.created_at)}</span>
          </div>

          {editing ? (
            <div className="space-y-2">
              <Textarea
                data-testid="draft-edit-textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                className="border-sky-400/25 bg-[#070B14]/70 text-sm text-white"
              />
              <div className="flex justify-end gap-1.5">
                <HudButton testId="draft-edit-cancel-button" onClick={() => setEditing(false)}>
                  Vazgeç
                </HudButton>
                <HudButton
                  testId="draft-edit-save-button"
                  variant="primary"
                  disabled={!text.trim() || save.isPending}
                  onClick={() => save.mutate(text)}
                >
                  Kaydet
                </HudButton>
              </div>
            </div>
          ) : (
            <p
              data-testid="draft-body"
              className="whitespace-pre-line rounded-xl rounded-tl-sm border border-sky-400/15 bg-sky-400/[0.06] px-4 py-3 text-sm leading-relaxed text-slate-100"
            >
              {draft.body}
            </p>
          )}

          {!editing && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <HudButton
                testId="draft-approve-button"
                variant="primary"
                onClick={approve}
                disabled={decide.isPending}
                className="h-9 px-4"
              >
                {confirming ? <ShieldCheck className="size-3.5" /> : <Check className="size-3.5" />}
                {confirming ? "Eminim, Gönder" : "Onayla ve Gönder"}
              </HudButton>
              <HudButton
                testId="draft-edit-button"
                variant="outline"
                className="h-9"
                onClick={() => {
                  setText(draft.body);
                  setConfirming(false);
                  setEditing(true);
                }}
              >
                <Pencil className="size-3.5" /> Düzenle
              </HudButton>
              <HudButton
                testId="draft-cancel-button"
                variant="danger"
                className="h-9"
                disabled={decide.isPending}
                onClick={() => decide.mutate("cancel")}
              >
                <X className="size-3.5" /> İptal
              </HudButton>
              {confirming && (
                <p data-testid="draft-security-hint" className="w-full font-mono text-[10px] uppercase tracking-[0.14em] text-amber-300/90">
                  Güvenlik kilidi açık — göndermek için tekrar onayla
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </GlassCard>
  );
}

import { useState, useSyncExternalStore } from "react";
import { Activity, LayoutGrid, MessageSquareDashed, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ActionsTimeline } from "@/components/kira/ActionsTimeline";
import { CommandDock } from "@/components/kira/CommandDock";
import { CoreStage } from "@/components/kira/CoreStage";
import { DraftCard } from "@/components/kira/DraftCard";
import { MailCard } from "@/components/kira/MailCard";
import { NewsCard } from "@/components/kira/NewsCard";
import { PhoneCard } from "@/components/kira/PhoneCard";
import { TopBar } from "@/components/kira/TopBar";
import { WeatherCard } from "@/components/kira/WeatherCard";
import type { CoreState } from "@/lib/kira-types";
import { useKiraBridge, useKiraState } from "@/lib/kira-store";
import { useVoiceStatus } from "@/lib/speech";
import { cn } from "@/lib/utils";

const DESKTOP_QUERY = "(min-width: 1024px)";
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(DESKTOP_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true,
  );
}

type MobileTab = "summary" | "messages" | "system" | "phone";
const MOBILE_TABS: { id: MobileTab; label: string; icon: ReactNode }[] = [
  { id: "summary", label: "Özet", icon: <LayoutGrid className="size-4" /> },
  { id: "messages", label: "Mesaj", icon: <MessageSquareDashed className="size-4" /> },
  { id: "phone", label: "Telefon", icon: <Smartphone className="size-4" /> },
  { id: "system", label: "Sistem", icon: <Activity className="size-4" /> },
];

export default function Hud() {
  useKiraBridge();
  const { data, isError } = useKiraState();
  const state = isError ? undefined : data;
  const voice = useVoiceStatus();
  const isDesktop = useIsDesktop();
  const [tab, setTab] = useState<MobileTab>("summary");

  // Live voice activity overrides the stored core state so the reactor reacts instantly.
  const core: CoreState = voice !== "idle" ? voice : (state?.core ?? "idle");
  const security = state?.indicators.security_lock ?? true;
  const bridge = state?.indicators.mobile_bridge ?? false;
  const voiceLocked = state?.indicators.voice_lock ?? false;
  const pendingDraft = state?.draft?.status === "pending";

  const draftCard = <DraftCard draft={state?.draft} securityLock={security} loaded={!!state} />;

  return (
    <div data-testid="kira-hud" data-context={state?.context_mode ?? "normal"} className="kira-bg relative flex h-dvh flex-col overflow-hidden text-slate-200">
      <div className="kira-grid pointer-events-none fixed inset-0" aria-hidden />
      <div className="kira-dim relative flex min-h-0 flex-1 flex-col">
        <TopBar state={state} compact={!isDesktop} />

        {isDesktop ? (
          <main data-testid="hud-scroll" className="kira-scroll min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto grid max-w-[1560px] grid-cols-[minmax(300px,1fr)_minmax(420px,1.25fr)_minmax(300px,1fr)] gap-5 px-6 pb-6 pt-6">
            <div className="space-y-5">
              <WeatherCard weather={state?.weather} />
              <MailCard mails={state?.mails} />
            </div>
            <div className="space-y-6">
              <div className="pt-2">
                <CoreStage core={core} />
              </div>
              {draftCard}
            </div>
            <div className="space-y-5">
              <NewsCard news={state?.news} />
              <ActionsTimeline actions={state?.actions} />
              <PhoneCard phone={state?.phone} feed={state?.feed} bridge={bridge} />
            </div>
          </div>
          </main>
        ) : (
          <main data-testid="hud-scroll" className="kira-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-6 pt-4">
            <CoreStage core={core} compact />
            <div className="mt-5 space-y-4">
              {tab === "summary" && (
                <>
                  <WeatherCard weather={state?.weather} />
                  <NewsCard news={state?.news} />
                  <MailCard mails={state?.mails} />
                </>
              )}
              {tab === "messages" && draftCard}
              {tab === "phone" && <PhoneCard phone={state?.phone} feed={state?.feed} bridge={bridge} />}
              {tab === "system" && <ActionsTimeline actions={state?.actions} />}
            </div>
          </main>
        )}
      </div>

      <div className="relative z-40 shrink-0 border-t border-sky-400/10 bg-[#070B14]/80 pt-3 backdrop-blur-xl">
        {!isDesktop && (
          <nav data-testid="mobile-tab-bar" className="mx-3 mb-2 grid grid-cols-4 gap-1 kira-glass rounded-2xl p-1">
            {MOBILE_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`mobile-tab-${t.id}`}
                data-active={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  document.querySelector('[data-testid="hud-scroll"]')?.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={cn(
                  "relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] transition-[background-color,color] duration-300",
                  tab === t.id ? "bg-sky-400/15 text-sky-50" : "text-slate-400",
                )}
              >
                {t.icon}
                {t.label}
                {t.id === "messages" && pendingDraft && (
                  <span data-testid="mobile-tab-draft-dot" className="absolute right-[30%] top-2 size-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_#FBBF24]" />
                )}
              </button>
            ))}
          </nav>
        )}
        <CommandDock voiceLocked={voiceLocked} mobile={!isDesktop} />
      </div>
      <Toaster richColors position="bottom-right" />
    </div>
  );
}

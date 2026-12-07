// Central KIRA store: one react-query cache entry (KIRA_KEY) holds the whole state JSON.
// It is fed by REST (initial + mutations), the /api/ws WebSocket, and window.postMessage.
import { useEffect, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiGet, apiPatch, apiPost, apiPut } from "@/lib/api";
import type { CoreState, KiraPatch, KiraState } from "@/lib/kira-types";
import { isObj, normalizeState } from "@/lib/kira-normalize";

export const KIRA_KEY = ["kira-state"] as const;

export function useKiraState() {
  return useQuery({
    queryKey: KIRA_KEY,
    // Normalized so partial/null fields from any backend can never crash a render.
    queryFn: async () => normalizeState(await apiGet<unknown>("/state")),
    refetchInterval: 30_000,
  });
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
    return `İstek başarısız (${err.status})`;
  }
  return "Bağlantı kurulamadı";
}

/** Every mutation returns the full state; we write it straight into the central cache. */
export function useKiraMutation<V>(fn: (vars: V) => Promise<KiraState>, success?: (vars: V) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (state, vars) => {
      if (isObj(state)) qc.setQueryData(KIRA_KEY, normalizeState(state));
      success?.(vars);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}

export const kiraApi = {
  patch: (p: KiraPatch) => apiPatch<KiraState>("/state", p),
  reset: () => apiPost<KiraState>("/state/reset"),
  core: (core: CoreState) => apiPut<KiraState>("/state/core", { core }),
  context: (context_mode: KiraState["context_mode"]) => apiPut<KiraState>("/state/context", { context_mode }),
  command: (text: string, source: "text" | "voice" | "external" = "text") =>
    apiPost<KiraState>("/commands", { text, source }),
  note: (text: string) => apiPost<KiraState>("/notes", { text }),
  notify: (title: string, body: string) => apiPost<KiraState>("/notify", { title, body }),
  mailRead: (id: string) => apiPost<KiraState>(`/mails/${id}/read`),
  mailDraft: (id: string) => apiPost<KiraState>(`/mails/${id}/draft`),
  draftEdit: (body: string) => apiPut<KiraState>("/draft", { body }),
  draftDecide: (decision: "approve" | "cancel") => apiPost<KiraState>(`/draft/${decision}`),
};

// ---- live link status (WebSocket) ----
/** VITE_WS_URL (full URL, e.g. wss://api.example.com/api/ws) wins; unset/empty → same-origin /api/ws. */
function wsUrl(): string {
  const override = (import.meta.env.VITE_WS_URL ?? "").trim();
  if (override) return override;
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}/api/ws`;
}
type LinkStatus = "connecting" | "live" | "offline";
let linkStatus: LinkStatus = "connecting";
const linkListeners = new Set<() => void>();
function setLink(s: LinkStatus) {
  linkStatus = s;
  linkListeners.forEach((l) => l());
}
export function useLinkStatus(): LinkStatus {
  return useSyncExternalStore(
    (cb) => {
      linkListeners.add(cb);
      return () => linkListeners.delete(cb);
    },
    () => linkStatus,
    () => linkStatus,
  );
}

type InboundMessage =
  | { type: "kira:patch"; patch: KiraPatch }
  | { type: "kira:state"; state: KiraState }
  | { type: "kira:command"; text: string }
  | { type: "kira:core"; core: CoreState }
  | { type: "kira:reset" };

async function handleInbound(qc: QueryClient, msg: InboundMessage) {
  let next: KiraState | undefined;
  switch (msg.type) {
    case "kira:patch":
      next = await kiraApi.patch(msg.patch);
      break;
    case "kira:state":
      next = await kiraApi.patch(msg.state);
      break;
    case "kira:command":
      next = await kiraApi.command(msg.text, "external");
      break;
    case "kira:core":
      next = await kiraApi.core(msg.core);
      break;
    case "kira:reset":
      next = await kiraApi.reset();
      break;
  }
  if (isObj(next)) qc.setQueryData(KIRA_KEY, normalizeState(next));
}

declare global {
  interface Window {
    KIRA?: {
      getState: () => KiraState | undefined;
      update: (patch: KiraPatch) => Promise<void>;
      command: (text: string) => Promise<void>;
      setCore: (core: CoreState) => Promise<void>;
      reset: () => Promise<void>;
    };
  }
}

/** Mount once: wires WebSocket + postMessage + window.KIRA into the central cache. */
export function useKiraBridge() {
  const qc = useQueryClient();

  useEffect(() => {
    const run = async (msg: InboundMessage): Promise<void> => {
      try {
        await handleInbound(qc, msg);
      } catch (err) {
        toast.error(`Dış güncelleme reddedildi: ${errorMessage(err)}`);
      }
    };

    const onMessage = (ev: MessageEvent) => {
      const data = ev.data as { type?: unknown } | null;
      if (!data || typeof data.type !== "string" || !data.type.startsWith("kira:")) return;
      void run(data as InboundMessage);
    };
    window.addEventListener("message", onMessage);

    window.KIRA = {
      getState: () => qc.getQueryData<KiraState>(KIRA_KEY),
      update: (patch) => run({ type: "kira:patch", patch }),
      command: (text) => run({ type: "kira:command", text }),
      setCore: (core) => run({ type: "kira:core", core }),
      reset: () => run({ type: "kira:reset" }),
    };

    let ws: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let closed = false;
    let attempts = 0;
    const connect = () => {
      setLink("connecting");
      ws = new WebSocket(wsUrl());
      ws.onopen = () => {
        attempts = 0;
        setLink("live");
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as { type?: unknown; state?: unknown } | null;
          if (msg?.type === "state" && isObj(msg.state)) qc.setQueryData(KIRA_KEY, normalizeState(msg.state));
        } catch {
          /* ignore malformed frames */
        }
      };
      ws.onclose = () => {
        setLink("offline");
        if (closed) return;
        attempts += 1;
        retry = setTimeout(connect, Math.min(30_000, 2_000 * attempts));
      };
    };
    connect();

    return () => {
      closed = true;
      clearTimeout(retry);
      ws?.close();
      window.removeEventListener("message", onMessage);
      delete window.KIRA;
    };
  }, [qc]);
}

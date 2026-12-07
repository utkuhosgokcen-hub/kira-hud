// Defensive normalizer for KiraState coming from REST, WebSocket or postMessage.
// Every missing / null / wrong-typed field falls back to a safe default so the HUD
// never crashes on partial data from an external backend. Mirrors kira-types.ts.
import type {
  ContextMode,
  CoreState,
  Draft,
  FeedItem,
  Indicators,
  KiraState,
  Mail,
  News,
  NewsItem,
  Phone,
  SystemAction,
  Weather,
} from "@/lib/kira-types";

type Rec = Record<string, unknown>;

const isObj = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const obj = (v: unknown): Rec => (isObj(v) ? v : {});
const str = (v: unknown, d = ""): string =>
  typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : d;
const num = (v: unknown, d = 0): number => {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : d;
};
const bool = (v: unknown, d = false): boolean => (typeof v === "boolean" ? v : d);
function oneOf<T extends string>(v: unknown, allowed: readonly T[], d: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : d;
}
/** Keeps only object items, normalizes each, and guarantees a unique non-empty id. */
function list<T extends { id: string }>(v: unknown, prefix: string, item: (r: Rec) => T): T[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  return v.filter(isObj).map((r, i) => {
    const out = item(r);
    if (!out.id || seen.has(out.id)) out.id = `${prefix}-${i}`;
    seen.add(out.id);
    return out;
  });
}

const CORES = ["idle", "listening", "speaking", "focus"] as const satisfies readonly CoreState[];
const CONTEXTS = ["normal", "game", "work", "night"] as const satisfies readonly ContextMode[];
const WEATHER_KEYS = ["sunny", "partly", "cloudy", "rain", "storm", "snow", "night"] as const;

function indicators(v: unknown): Indicators {
  const r = obj(v);
  return {
    pc_connected: bool(r.pc_connected),
    mobile_bridge: bool(r.mobile_bridge),
    voice_lock: bool(r.voice_lock),
    security_lock: bool(r.security_lock, true),
  };
}

function weather(v: unknown): Weather {
  const r = obj(v);
  return {
    city: str(r.city, "—"),
    temp_c: num(r.temp_c),
    feels_like_c: num(r.feels_like_c, num(r.temp_c)),
    high_c: num(r.high_c, num(r.temp_c)),
    low_c: num(r.low_c, num(r.temp_c)),
    condition: str(r.condition, "Bilinmiyor"),
    condition_key: oneOf(r.condition_key, WEATHER_KEYS, "cloudy"),
    precipitation_pct: num(r.precipitation_pct),
    wind_kmh: num(r.wind_kmh),
    humidity_pct: num(r.humidity_pct),
    advice: str(r.advice),
  };
}

const mail = (r: Rec): Mail => ({
  id: str(r.id),
  sender: str(r.sender, "Bilinmeyen gönderen"),
  subject: str(r.subject, "(Konu yok)"),
  summary: str(r.summary),
  priority: oneOf(r.priority, ["high", "normal"] as const, "normal"),
  time: str(r.time),
  read: bool(r.read),
});

const newsItem = (r: Rec): NewsItem => ({
  id: str(r.id),
  title: str(r.title, "(Başlık yok)"),
  summary: str(r.summary),
  tag: str(r.tag, "Gündem"),
});

function news(v: unknown): News {
  const r = obj(v);
  return {
    city_name: str(r.city_name, "Şehir"),
    general: list(r.general, "news-g", newsItem),
    city: list(r.city, "news-c", newsItem),
  };
}

const action = (r: Rec): SystemAction => ({
  id: str(r.id),
  title: str(r.title, "Aksiyon"),
  detail: str(r.detail),
  status: oneOf(r.status, ["success", "warning", "info"] as const, "info"),
  source: oneOf(r.source, ["pc", "context", "phone", "command", "message"] as const, "pc"),
  time: str(r.time),
});

function draft(v: unknown): Draft | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, "draft"),
    platform: oneOf(v.platform, ["whatsapp", "instagram", "email"] as const, "whatsapp"),
    recipient: str(v.recipient, "—"),
    body: str(v.body),
    status: oneOf(v.status, ["pending", "sent", "cancelled"] as const, "pending"),
    created_at: str(v.created_at),
  };
}

const feedItem = (r: Rec): FeedItem => ({
  id: str(r.id),
  kind: oneOf(r.kind, ["note", "command", "notification"] as const, "note"),
  text: str(r.text),
  title: typeof r.title === "string" ? r.title : null,
  source: oneOf(r.source, ["text", "voice", "external"] as const, "external"),
  created_at: str(r.created_at),
});

function phone(v: unknown): Phone {
  const r = obj(v);
  return {
    device_name: str(r.device_name, "Telefon"),
    battery_pct: Math.min(100, Math.max(0, num(r.battery_pct))),
    ping_ms: num(r.ping_ms),
  };
}

/** Always returns a complete, render-safe KiraState (all defaults when raw is not an object). */
export function normalizeState(raw: unknown): KiraState {
  const r = obj(raw);
  return {
    core: oneOf(r.core, CORES, "idle"),
    context_mode: oneOf(r.context_mode, CONTEXTS, "normal"),
    indicators: indicators(r.indicators),
    weather: weather(r.weather),
    mails: list(r.mails, "mail", mail),
    news: news(r.news),
    actions: list(r.actions, "action", action),
    draft: draft(r.draft),
    feed: list(r.feed, "feed", feedItem),
    phone: phone(r.phone),
    updated_at: str(r.updated_at),
  };
}

export { isObj };

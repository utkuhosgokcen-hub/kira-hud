// Mirrors backend/models/kira.py — keep both in sync in the same edit.
export type CoreState = "idle" | "listening" | "speaking" | "focus";
export type ContextMode = "normal" | "game" | "work" | "night";

export interface Indicators {
  pc_connected: boolean;
  mobile_bridge: boolean;
  voice_lock: boolean;
  security_lock: boolean;
}

export interface Weather {
  city: string;
  temp_c: number;
  feels_like_c: number;
  high_c: number;
  low_c: number;
  condition: string;
  condition_key: "sunny" | "partly" | "cloudy" | "rain" | "storm" | "snow" | "night";
  precipitation_pct: number;
  wind_kmh: number;
  humidity_pct: number;
  advice: string;
}

export interface Mail {
  id: string;
  sender: string;
  subject: string;
  summary: string;
  priority: "high" | "normal";
  time: string;
  read: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  tag: string;
}

export interface News {
  city_name: string;
  general: NewsItem[];
  city: NewsItem[];
}

export interface SystemAction {
  id: string;
  title: string;
  detail: string;
  status: "success" | "warning" | "info";
  source: "pc" | "context" | "phone" | "command" | "message";
  time: string;
}

export interface Draft {
  id: string;
  platform: "whatsapp" | "instagram" | "email";
  recipient: string;
  body: string;
  status: "pending" | "sent" | "cancelled";
  created_at: string;
}

export interface FeedItem {
  id: string;
  kind: "note" | "command" | "notification";
  text: string;
  title: string | null;
  source: "text" | "voice" | "external";
  created_at: string;
}

export interface Phone {
  device_name: string;
  battery_pct: number;
  ping_ms: number;
}

export interface KiraState {
  core: CoreState;
  context_mode: ContextMode;
  indicators: Indicators;
  weather: Weather;
  mails: Mail[];
  news: News;
  actions: SystemAction[];
  draft: Draft | null;
  feed: FeedItem[];
  phone: Phone;
  updated_at: string;
}

/** Any top-level key; object keys merge one level deep on the server. */
export type KiraPatch = Partial<Omit<KiraState, "indicators" | "weather" | "phone" | "news">> & {
  indicators?: Partial<Indicators>;
  weather?: Partial<Weather>;
  phone?: Partial<Phone>;
  news?: Partial<News>;
};

export const CORE_LABELS: Record<CoreState, string> = {
  idle: "Beklemede",
  listening: "Dinliyor",
  speaking: "Konuşuyor",
  focus: "Odak / Oyun",
};

export const CORE_STATUS_TEXT: Record<CoreState, string> = {
  idle: "Hazırım. Sistemler sakin ve dengede.",
  listening: "Seni dinliyorum…",
  speaking: "Yanıt aktarılıyor…",
  focus: "Odak modu — düşük gecikme, sessiz bildirimler.",
};

export const CONTEXT_LABELS: Record<ContextMode, string> = {
  normal: "Normal",
  game: "Oyun",
  work: "Çalışma",
  night: "Gece",
};

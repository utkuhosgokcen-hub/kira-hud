/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Full REST base incl. /api prefix, e.g. https://api.example.com/api. Empty → relative "/api". */
  readonly VITE_API_URL?: string;
  /** Full WebSocket URL, e.g. wss://api.example.com/api/ws. Empty → wss://<host>/api/ws. */
  readonly VITE_WS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

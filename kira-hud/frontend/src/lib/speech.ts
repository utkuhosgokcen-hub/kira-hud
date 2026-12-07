// Browser-native voice (tr-TR): speechSynthesis for reading, SpeechRecognition for the mic.
import { useSyncExternalStore } from "react";

export type VoiceStatus = "idle" | "speaking" | "listening";

let status: VoiceStatus = "idle";
const listeners = new Set<() => void>();
function setStatus(s: VoiceStatus) {
  status = s;
  listeners.forEach((l) => l());
}

export function useVoiceStatus(): VoiceStatus {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => status,
    () => status,
  );
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string): boolean {
  if (!canSpeak()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "tr-TR";
  u.rate = 1;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("tr"));
  if (voice) u.voice = voice;
  u.onend = () => setStatus("idle");
  u.onerror = () => setStatus("idle");
  setStatus("speaking");
  synth.speak(u);
  return true;
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
  if (status === "speaking") setStatus("idle");
}

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function canListen(): boolean {
  return typeof window !== "undefined" && !!getRecognitionCtor();
}

let active: Recognition | null = null;

export function listen(onText: (text: string) => void, onError: (msg: string) => void): boolean {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return false;
  stopSpeaking();
  active?.stop();
  const rec = new Ctor();
  rec.lang = "tr-TR";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    const text = e.results[0]?.[0]?.transcript?.trim();
    if (text) onText(text);
  };
  rec.onerror = (e) => {
    onError(e.error === "not-allowed" ? "Mikrofon izni verilmedi" : "Ses algılanamadı");
  };
  rec.onend = () => {
    active = null;
    setStatus("idle");
  };
  active = rec;
  setStatus("listening");
  try {
    rec.start();
  } catch {
    setStatus("idle");
    return false;
  }
  return true;
}

export function stopListening() {
  active?.stop();
  active = null;
  if (status === "listening") setStatus("idle");
}

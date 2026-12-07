import { formatDistanceToNowStrict, format } from "date-fns";
import { tr } from "date-fns/locale";

export function ago(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (Date.now() - d.getTime() < 45_000) return "şimdi";
  return `${formatDistanceToNowStrict(d, { locale: tr })} önce`;
}

export function clock(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : format(d, "HH:mm");
}

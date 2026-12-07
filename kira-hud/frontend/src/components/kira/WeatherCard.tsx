import { Cloud, CloudLightning, CloudRain, CloudSun, Droplets, Moon, Snowflake, Sun, Thermometer, Umbrella, Volume2, Wind } from "lucide-react";
import type { ReactNode } from "react";
import type { Weather } from "@/lib/kira-types";
import { speak } from "@/lib/speech";
import { CardSkeleton, GlassCard, HudButton } from "./GlassCard";

const ICONS: Record<Weather["condition_key"], ReactNode> = {
  sunny: <Sun className="size-12 text-amber-300" />,
  partly: <CloudSun className="size-12 text-sky-200" />,
  cloudy: <Cloud className="size-12 text-slate-300" />,
  rain: <CloudRain className="size-12 text-sky-300" />,
  storm: <CloudLightning className="size-12 text-amber-200" />,
  snow: <Snowflake className="size-12 text-sky-100" />,
  night: <Moon className="size-12 text-sky-200" />,
};

function Metric({ icon, label, value, testId }: { icon: ReactNode; label: string; value: string; testId: string }) {
  return (
    <div className="rounded-xl border border-sky-400/10 bg-[#070B14]/50 px-3 py-2">
      <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
        {icon}
        {label}
      </p>
      <p data-testid={testId} className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
        {value}
      </p>
    </div>
  );
}

export function WeatherCard({ weather }: { weather: Weather | undefined }) {
  return (
    <GlassCard
      testId="weather-summary-card"
      label={weather ? `Hava · ${weather.city}` : "Hava"}
      title="Günlük Hava Raporu"
      icon={<Thermometer className="size-4" />}
      actions={
        weather && (
          <HudButton
            testId="weather-speak-button"
            title="Sesli oku"
            onClick={() =>
              speak(`${weather.city} için bugün hava ${weather.condition}, ${Math.round(weather.temp_c)} derece. ${weather.advice}`)
            }
          >
            <Volume2 className="size-3.5" />
          </HudButton>
        )
      }
    >
      {!weather ? (
        <CardSkeleton />
      ) : (
        <>
          <div className="flex items-center gap-4">
            <div className="drop-shadow-[0_0_14px_rgba(125,211,252,0.35)]">{ICONS[weather.condition_key]}</div>
            <div>
              <p data-testid="weather-temp" className="font-heading text-5xl font-semibold tabular-nums leading-none text-white">
                {Math.round(weather.temp_c)}°
              </p>
              <p data-testid="weather-condition" className="mt-1 text-sm text-sky-100/90">
                {weather.condition}
              </p>
            </div>
            <div className="ml-auto text-right font-mono text-xs tabular-nums text-slate-400">
              <p>Y {Math.round(weather.high_c)}°</p>
              <p>D {Math.round(weather.low_c)}°</p>
              <p className="text-slate-500">His {Math.round(weather.feels_like_c)}°</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Metric testId="weather-precip" icon={<Umbrella className="size-3" />} label="Yağış" value={`%${weather.precipitation_pct}`} />
            <Metric testId="weather-wind" icon={<Wind className="size-3" />} label="Rüzgâr" value={`${weather.wind_kmh} km/s`} />
            <Metric testId="weather-humidity" icon={<Droplets className="size-3" />} label="Nem" value={`%${weather.humidity_pct}`} />
          </div>
          <div className="mt-4 border-l-2 border-sky-400/60 pl-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-sky-400">Kira'nın notu</p>
            <p data-testid="weather-advice" className="mt-1 text-sm leading-relaxed text-slate-200">
              {weather.advice}
            </p>
          </div>
        </>
      )}
    </GlassCard>
  );
}

import type { CoreState } from "@/lib/kira-types";
import { cn } from "@/lib/utils";

const C = 200;
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const BARS = Array.from({ length: 48 }, (_, i) => i * 7.5);
const BRACKETS = [0, 90, 180, 270];

/** Concentric energy-ring reactor. All colour/speed comes from CSS vars keyed on data-state. */
export function ReactorCore({ state, className }: { state: CoreState; className?: string }) {
  const stroke = { stroke: "var(--core)" } as const;
  return (
    <div data-testid="reactor-core" data-state={state} className={cn("kira-core relative aspect-square", className)}>
      <div className="kira-halo absolute inset-[6%] rounded-full blur-2xl" aria-hidden />
      <svg viewBox="0 0 400 400" className="relative h-full w-full" aria-label={`KIRA çekirdeği: ${state}`}>
        <defs>
          <radialGradient id="kira-orb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: "#F0F9FF", stopOpacity: 0.95 }} />
            <stop offset="35%" style={{ stopColor: "var(--core)", stopOpacity: 0.85 }} />
            <stop offset="100%" style={{ stopColor: "var(--core)", stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id="kira-inner" cx="50%" cy="50%" r="50%">
            <stop offset="0%" style={{ stopColor: "var(--core)", stopOpacity: 0.22 }} />
            <stop offset="100%" style={{ stopColor: "var(--core)", stopOpacity: 0 }} />
          </radialGradient>
        </defs>

        {/* outer tick ring */}
        <g className="kira-spin-rev" opacity={0.55}>
          {TICKS.map((a) => (
            <line
              key={a}
              x1={C}
              y1={10}
              x2={C}
              y2={a % 30 === 0 ? 24 : 17}
              strokeWidth={a % 30 === 0 ? 2 : 1}
              style={stroke}
              transform={`rotate(${a} ${C} ${C})`}
            />
          ))}
        </g>
        <circle cx={C} cy={C} r={170} fill="none" strokeWidth={1} opacity={0.22} style={stroke} />

        {/* segmented energy ring */}
        <g className="kira-spin">
          <circle cx={C} cy={C} r={150} fill="none" strokeWidth={5} strokeDasharray="38 14" opacity={0.5} style={stroke} />
        </g>

        {/* gap arcs */}
        <g className="kira-spin-rev">
          <circle
            cx={C}
            cy={C}
            r={128}
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray="140 50 40 70 90 60"
            opacity={0.85}
            style={stroke}
          />
        </g>

        {/* focus: tactical brackets */}
        {state === "focus" && (
          <g className="kira-spin">
            {BRACKETS.map((a) => (
              <path
                key={a}
                d={`M ${C - 22} 52 L ${C} 40 L ${C + 22} 52`}
                fill="none"
                strokeWidth={2.5}
                style={stroke}
                transform={`rotate(${a + 45} ${C} ${C})`}
              />
            ))}
          </g>
        )}

        {/* listening: outward ripples */}
        {state === "listening" &&
          [0, 0.6, 1.2].map((d) => (
            <circle
              key={d}
              cx={C}
              cy={C}
              r={118}
              fill="none"
              strokeWidth={1.5}
              className="kira-ripple"
              style={{ ...stroke, animationDelay: `${d}s` }}
            />
          ))}

        {/* speaking: radial voice wave */}
        {state === "speaking" && (
          <g data-testid="reactor-wave">
            {BARS.map((a, i) => (
              <g key={a} transform={`rotate(${a} ${C} ${C})`}>
                <rect
                  x={C - 1.25}
                  y={84}
                  width={2.5}
                  height={18}
                  rx={1.25}
                  className="kira-wave"
                  style={{ fill: "var(--core)", animationDelay: `${(i % 8) * 0.09}s` }}
                />
              </g>
            ))}
          </g>
        )}

        <circle cx={C} cy={C} r={104} fill="url(#kira-inner)" strokeWidth={1} opacity={0.9} style={stroke} />

        {/* breathing orb */}
        <g className="kira-breathe">
          <circle cx={C} cy={C} r={76} fill="url(#kira-orb)" opacity={0.35} />
          <circle cx={C} cy={C} r={48} fill="none" strokeWidth={1.5} opacity={0.75} style={stroke} />
          <image
            href="/kira_logo.svg"
            x={C - 42}
            y={C - 42}
            width={84}
            height={84}
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      </svg>
    </div>
  );
}

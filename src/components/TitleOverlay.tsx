import { Eye, LockOpen } from 'lucide-react';
import type { CampusFact } from '../data/campusFacts';

interface TitleOverlayProps {
  highScore: number;
  beforeFacts: CampusFact[];
  discoveredIds: Set<string>;
  onStart: () => void;
  onInspectFact: (fact: CampusFact) => void;
}

export function TitleOverlay({
  highScore,
  beforeFacts,
  discoveredIds,
  onStart,
  onInspectFact,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
      {/* Top quiet high score line */}
      <div className="flex items-center justify-between text-xs font-mono-tabular text-[#f4f1ea]/55">
        <span>Iowa State University · Central Campus</span>
        {highScore > 0 ? <span>Best Run {highScore.toLocaleString()}</span> : <span>Asteroids Arcade</span>}
      </div>

      {/* Center hero lockup with generous negative space */}
      <div className="my-auto flex flex-col items-center text-center max-w-2xl mx-auto">
        <div className="mb-4">
          <svg
            width="480"
            height="92"
            viewBox="0 0 480 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[320px] sm:w-[460px] h-auto"
            aria-label="ISU Scooter Dash"
          >
            {/* Vector student + scooter emblem */}
            <g transform="translate(18, 16)">
              <circle cx="28" cy="28" r="25" stroke="#F1BE48" strokeOpacity="0.32" strokeWidth="1.5" strokeDasharray="4 4" />
              <path d="M40 28L19 17L22 28L19 39L40 28Z" fill="#C8102E" stroke="#F4F1EA" strokeWidth="1.7" />
              <rect x="13" y="21" width="7" height="14" rx="2" fill="#F1BE48" stroke="#F4F1EA" strokeWidth="1.3" />
              <circle cx="28" cy="28" r="3.2" fill="#F4F1EA" />
            </g>
            {/* Title lettering */}
            <text
              x="86"
              y="50"
              fill="#F4F1EA"
              fontFamily="Barlow Condensed, sans-serif"
              fontWeight="800"
              fontSize="46"
              letterSpacing="1.6"
            >
              ISU SCOOTER DASH
            </text>
            <text
              x="88"
              y="72"
              fill="#F1BE48"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="500"
              fontSize="11.5"
              letterSpacing="1.2"
            >
              ISU CENTRAL CAMPUS SCOOTER DODGE
            </text>
          </svg>
        </div>

        <p className="text-sm sm:text-[15px] text-[#f4f1ea]/75 max-w-md leading-relaxed mb-7">
          Navigate Central Campus between classes as an ISU student. Dodge incoming electric scooters, clear walkways with Yield bolts, and uncover real campus facts hidden around the quad.
        </p>

        <div className="pointer-events-auto flex flex-col items-center gap-3.5">
          <button
            type="button"
            onClick={onStart}
            className="px-8 py-3.5 rounded-lg bg-[#f1be48] text-[#111317] font-display text-xl font-bold tracking-wider hover:bg-[#f6cc68] active:scale-[0.98] transition-all shadow-lg shadow-[#f1be48]/15 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Start Run
          </button>

          <p className="text-xs font-mono-tabular text-[#f4f1ea]/55 tracking-tight">
            A / D Rotate · W Thrust · Space Fire · Shift Blink · Esc Pause
          </p>
        </div>
      </div>

      {/* Bottom "Before You Walk to Class" hidden campus clues */}
      <div className="pointer-events-auto mx-auto w-full max-w-3xl">
        <div className="text-[11px] font-mono-tabular text-[#f4f1ea]/45 text-center mb-2">
          Hidden Before Class · Inspect campus survey chalk marks
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {beforeFacts.map((fact) => {
            const found = discoveredIds.has(fact.id);
            return (
              <button
                key={fact.id}
                type="button"
                onClick={() => onInspectFact(fact)}
                className={`group text-left rounded-lg border px-3.5 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1be48] ${
                  found
                    ? 'border-[#f1be48]/35 bg-[#1a1d24]/85 text-[#f4f1ea]'
                    : 'border-white/10 bg-[#161920]/70 text-[#f4f1ea]/65 hover:border-white/25 hover:text-[#f4f1ea]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                  <span className={found ? 'text-[#f1be48]' : 'text-[#f4f1ea]/50'}>{fact.locationLabel}</span>
                  {found ? (
                    <LockOpen className="h-3 w-3 text-[#f1be48] shrink-0" />
                  ) : (
                    <Eye className="h-3 w-3 opacity-55 group-hover:opacity-100 shrink-0" />
                  )}
                </div>
                <div className="mt-1 text-xs font-medium leading-snug">
                  {found ? fact.headline : `Reveal: ${fact.redactedHint}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

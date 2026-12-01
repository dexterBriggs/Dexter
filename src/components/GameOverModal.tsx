import { BookOpen, RotateCcw } from 'lucide-react';
import { getFactsForHazard, type CampusFact } from '../data/campusFacts';
import type { HudSnapshot } from '../game/types';

interface GameOverModalProps {
  hud: HudSnapshot;
  totalFactsCount: number;
  discoveredCount: number;
  onPlayAgain: () => void;
  onOpenAllIntel: (initialFact?: CampusFact) => void;
}

export function GameOverModal({
  hud,
  totalFactsCount,
  discoveredCount,
  onPlayAgain,
  onOpenAllIntel,
}: GameOverModalProps) {
  const matchedFacts = getFactsForHazard(hud.lastHazardType);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Run Ended — Post-Collision Campus Briefing"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-white/12 bg-[#161920] text-[#f4f1ea] shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Header & Incident Summary */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="text-xs font-mono-tabular text-[#c8102e] font-semibold">
              Collision Incident · {hud.lastHazardLabel}
            </div>
            <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#f4f1ea] mt-1">
              Run Ended on Central Campus
            </h2>
          </div>

          <div className="flex items-center gap-5 shrink-0 font-mono-tabular">
            <div>
              <div className="text-[11px] text-[#f4f1ea]/50">Score</div>
              <div className="text-2xl font-bold text-[#f1be48]">{hud.score.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#f4f1ea]/50">Best</div>
              <div className="text-2xl font-bold text-[#f4f1ea]">{hud.highScore.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Clean unboxed run metrics */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono-tabular text-[#f4f1ea]/70">
          <span>Wave {String(hud.wave).padStart(2, '0')} Reached</span>
          <span aria-hidden="true">·</span>
          <span>{hud.scootersCleared} Scooters Cleared</span>
          <span aria-hidden="true">·</span>
          <span>{hud.sprintersCleared} Sprinters Stopped</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#f1be48]">
            {discoveredCount} / {totalFactsCount} Campus Facts Unlocked
          </span>
        </div>

        {/* Post-Loss Real Campus Briefing */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#f1be48]">
            Real Campus Intel Unlocked From This Collision
          </div>

          <div className="space-y-3">
            {matchedFacts.map((fact) => (
              <div
                key={fact.id}
                className="rounded-lg border border-white/10 bg-[#1b1f27] p-4 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#f4f1ea]/55">
                  <span className="text-[#f1be48]">{fact.locationLabel}</span>
                  <span>{fact.statHighlight}</span>
                </div>
                <h3 className="text-base font-semibold text-[#f4f1ea]">{fact.headline}</h3>
                <p className="text-sm text-[#f4f1ea]/80 leading-relaxed">{fact.detail}</p>
                <div className="pt-1 text-[11px] text-[#f4f1ea]/50">Source: {fact.source}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => onOpenAllIntel(matchedFacts[0])}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f1be48]" />
            <span>
              Inspect All Campus Facts ({discoveredCount}/{totalFactsCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-lg bg-[#f1be48] px-6 py-2.5 font-display text-lg font-bold tracking-wider text-[#111317] hover:bg-[#f6cc68] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
        </div>
      </div>
    </div>
  );
}

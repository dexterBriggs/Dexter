import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Copy, ExternalLink, Mail, Megaphone, RotateCcw } from 'lucide-react';
import { getFactsForHazard, type CampusFact } from '../data/campusFacts';
import type { HudSnapshot } from '../game/types';

interface GameOverModalProps {
  hud: HudSnapshot;
  totalFactsCount: number;
  discoveredCount: number;
  onPlayAgain: () => void;
  onOpenAllIntel: (initialFact?: CampusFact) => void;
}

const SAMPLE_LETTER = `Subject: Pedestrian Safety & E-Scooter Restrictions on ISU Central Campus

Dear Dean of Students & ISU Student Government,

As an Iowa State student, I am writing to urge stronger restrictions and a ban on riding electric scooters along high-traffic Central Campus pedestrian walkways (especially around Parks Library, the Campanile, and the Memorial Union during class changes).

National and campus safety data shows that a majority of e-scooter injuries occur on sidewalks, over 50% of ER scooter injuries involve bone fractures, and silent 15-20 mph approaches leave walking students little time to react. Enforcing a clear pedestrian-only ban on Central Campus quads and strengthening rack/dorm enforcement will protect students every day.

Thank you for prioritizing pedestrian safety at Iowa State.`;

export function GameOverModal({
  hud,
  totalFactsCount,
  discoveredCount,
  onPlayAgain,
  onOpenAllIntel,
}: GameOverModalProps) {
  const [view, setView] = useState<'briefing' | 'action'>('briefing');
  const [copied, setCopied] = useState(false);
  const matchedFacts = getFactsForHazard(hud.lastHazardType);

  const mailSubject = encodeURIComponent('Request to Ban E-Scooters on ISU Central Campus Walkways');
  const mailBody = encodeURIComponent(
    `Dear Iowa State University Leadership,\n\nAs an ISU student, I am writing to ask for a campus ban on electric scooters along high-density Central Campus walkways and sidewalks (including Parks Library, the Campanile plaza, and Memorial Union approaches).\n\nStudies show most e-scooter injuries occur on sidewalks, over 50% of ER visits involve fractures, and silent 15-20 mph speeds endanger walking students during class changes. Please prioritize pedestrian safety by banning e-scooters on Central Campus paths and enforcing outdoor-only parking.\n\nSincerely,\nAn ISU Student`
  );

  const handleCopyLetter = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_LETTER);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={view === 'briefing' ? 'Run Ended — Post-Collision Campus Briefing' : 'Take Action to Ban Campus E-Scooters'}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-white/12 bg-[#161920] text-[#f4f1ea] shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Segmented screen switcher at the end */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#111317] p-1 border border-white/8">
            <button
              type="button"
              onClick={() => setView('briefing')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'briefing' ? 'bg-[#1f242e] text-[#f4f1ea]' : 'text-[#f4f1ea]/55 hover:text-[#f4f1ea]'
              }`}
            >
              01. Crash Briefing
            </button>
            <button
              type="button"
              onClick={() => setView('action')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'action' ? 'bg-[#c8102e] text-white' : 'text-[#f1be48] hover:text-[#f6cc68]'
              }`}
            >
              02. Take Action
            </button>
          </div>

          <div className="flex items-center gap-4 font-mono-tabular text-xs">
            <span className="text-[#f4f1ea]/60">
              Score <strong className="text-[#f1be48]">{hud.score.toLocaleString()}</strong>
            </span>
            <span className="text-[#f4f1ea]/60">
              Best <strong className="text-[#f4f1ea]">{hud.highScore.toLocaleString()}</strong>
            </span>
          </div>
        </div>

        {view === 'briefing' ? (
          <>
            {/* Incident Summary */}
            <div>
              <div className="text-xs font-mono-tabular text-[#c8102e] font-semibold">
                Collision Incident · {hud.lastHazardLabel}
              </div>
              <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#f4f1ea] mt-1">
                Run Ended on Central Campus
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono-tabular text-[#f4f1ea]/70">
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
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAllIntel(matchedFacts[0])}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#f1be48]" />
                  <span>
                    All Facts ({discoveredCount}/{totalFactsCount})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('action')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#c8102e]/60 bg-[#c8102e] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#dc1939] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>Help Ban Campus Scooters</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex items-center gap-2 rounded-lg bg-[#f1be48] px-6 py-2.5 font-display text-lg font-bold tracking-wider text-[#111317] hover:bg-[#f6cc68] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Dedicated End Action Screen */}
            <div>
              <div className="text-xs font-mono-tabular text-[#f1be48] font-semibold">
                Student Advocacy · Iowa State University
              </div>
              <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#f4f1ea] mt-1">
                Push to Ban E-Scooters on Campus Paths
              </h2>
              <p className="mt-2 text-sm text-[#f4f1ea]/80 leading-relaxed">
                Dodging scooters shouldn&apos;t be part of walking to class. Contact ISU leadership below to support banning electric scooters from crowded Central Campus sidewalks, quads, and pedestrian plazas.
              </p>
            </div>

            {/* Real ISU Contact Channels */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono-tabular text-[#f1be48]">Dean of Students Office</div>
                  <div className="text-sm font-semibold text-[#f4f1ea]">1010 Student Services Building</div>
                  <div className="text-xs text-[#f4f1ea]/65">dso@iastate.edu · 515-294-1020</div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:dso@iastate.edu?subject=${mailSubject}&body=${mailBody}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#f1be48] px-3 py-1.5 text-xs font-semibold text-[#111317] hover:bg-[#f6cc68] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email the Dean</span>
                  </a>
                  <a
                    href="https://www.dso.iastate.edu/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/12 px-2.5 py-1.5 text-xs text-[#f4f1ea]/80 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Site</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1b1f27] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono-tabular text-[#f1be48]">ISU Student Government</div>
                  <div className="text-sm font-semibold text-[#f4f1ea]">Student Body President &amp; VP</div>
                  <div className="text-xs text-[#f4f1ea]/65">stugovpresident@iastate.edu</div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`mailto:stugovpresident@iastate.edu,stugovvp@iastate.edu?subject=${mailSubject}&body=${mailBody}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#c8102e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#dc1939] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>Email Student Gov</span>
                  </a>
                  <a
                    href="https://www.stugov.iastate.edu/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-white/12 px-2.5 py-1.5 text-xs text-[#f4f1ea]/80 hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Site</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            {/* Additional Action & Copyable Letter */}
            <div className="rounded-lg border border-white/10 bg-[#111317] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#f4f1ea]">Ready-to-Send Campus Letter</div>
                  <div className="text-[11px] text-[#f4f1ea]/55">
                    Send to the Dean, Student Government, or{' '}
                    <a
                      href="https://www.transportation.iastate.edu/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#f1be48] underline underline-offset-2"
                    >
                      ISU Transportation Services
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyLetter}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#f1be48]" />}
                  <span>{copied ? 'Copied' : 'Copy Letter'}</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-[#f4f1ea]/75 leading-relaxed max-h-36 overflow-y-auto border-t border-white/8 pt-3">
                {SAMPLE_LETTER}
              </pre>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setView('briefing')}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Crash Briefing</span>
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
          </>
        )}
      </div>
    </div>
  );
}

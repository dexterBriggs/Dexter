import { Eye, LockOpen, X } from 'lucide-react';
import type { CampusFact } from '../data/campusFacts';

interface PerimeterMarkerProps {
  fact: CampusFact;
  discovered: boolean;
  onInspect: (fact: CampusFact) => void;
  align?: 'left' | 'right' | 'center';
}

export function PerimeterMarker({ fact, discovered, onInspect, align = 'left' }: PerimeterMarkerProps) {
  return (
    <button
      type="button"
      onClick={() => onInspect(fact)}
      title={`Uncover hidden campus fact: ${fact.locationLabel}`}
      className={`group inline-flex items-center gap-2 px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1be48] ${
        discovered
          ? 'text-[#f1be48] hover:bg-white/5'
          : 'text-[#f4f1ea]/45 hover:text-[#f4f1ea]/90 hover:bg-white/5'
      } ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : 'justify-start'}`}
    >
      <span
        className={`inline-block transition-opacity ${
          discovered ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
        }`}
      >
        {discovered ? <LockOpen className="h-3 w-3 text-[#f1be48]" /> : <Eye className="h-3 w-3 opacity-70" />}
      </span>
      {discovered ? (
        <span>{fact.statHighlight}</span>
      ) : (
        <span className="tracking-tight">
          {fact.locationLabel} <span className="text-[#f4f1ea]/25 group-hover:text-[#f1be48]/80">[Hidden]</span>
        </span>
      )}
    </button>
  );
}

interface IntelDrawerProps {
  open: boolean;
  facts: CampusFact[];
  discoveredIds: Set<string>;
  activeFact: CampusFact | null;
  onSelectFact: (fact: CampusFact) => void;
  onClose: () => void;
}

export function IntelModal({
  open,
  facts,
  discoveredIds,
  activeFact,
  onSelectFact,
  onClose,
}: IntelDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Hidden Campus Facts Dossier"
    >
      <div className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-xl border border-white/12 bg-[#161920] text-[#f4f1ea] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f4f1ea]">
              Campus E-Scooter Field Notes
            </h2>
            <p className="text-xs text-[#f4f1ea]/65 mt-0.5 font-mono-tabular">
              {discoveredIds.size} of {facts.length} real ISU policies &amp; safety findings uncovered
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Left index list */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto p-3 space-y-1">
            {facts.map((fact, idx) => {
              const isFound = discoveredIds.has(fact.id);
              const isSelected = activeFact?.id === fact.id;
              return (
                <button
                  key={fact.id}
                  type="button"
                  onClick={() => onSelectFact(fact)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#f1be48]/14 border border-[#f1be48]/40'
                      : 'border border-transparent hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#f4f1ea]/55">
                    <span>
                      {String(idx + 1).padStart(2, '0')}. {fact.locationLabel}
                    </span>
                    <span className={isFound ? 'text-[#f1be48]' : 'text-[#f4f1ea]/35'}>
                      {isFound ? 'Found' : 'Inspect'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#f4f1ea] leading-snug">
                    {isFound ? fact.headline : fact.redactedHint}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right detail pane */}
          <div className="md:col-span-7 overflow-y-auto p-6 flex flex-col justify-between gap-6">
            {activeFact ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#f1be48]">
                  <span>{activeFact.locationLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeFact.statHighlight}</span>
                </div>
                <h3 className="font-display text-3xl font-bold tracking-wide text-[#f4f1ea] leading-tight">
                  {activeFact.headline}
                </h3>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#f4f1ea]/85">
                  {activeFact.detail}
                </p>
                <div className="pt-3 border-t border-white/10 text-xs text-[#f4f1ea]/55">
                  Source: <span className="text-[#f4f1ea]/80">{activeFact.source}</span>
                </div>
              </div>
            ) : (
              <div className="text-sm text-[#f4f1ea]/60 my-auto text-center">
                Select any campus note on the left to inspect its real ISU policy or safety data.
              </div>
            )}

            <div className="rounded-lg border border-white/8 bg-white/[0.03] px-4 py-3 text-xs text-[#f4f1ea]/65 leading-relaxed">
              Tip: You can uncover facts by clicking hidden survey markers around the campus border, defeating 20 MPH Sprinter scooters in Wave 2+, or checking your post-run collision report.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

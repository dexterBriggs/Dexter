import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { sound } from './audio/synth';
import { GameCanvas } from './components/GameCanvas';
import { GameOverModal } from './components/GameOverModal';
import { IntelModal, PerimeterMarker } from './components/PerimeterIntel';
import { TitleOverlay } from './components/TitleOverlay';
import { CAMPUS_FACTS, getFactsForHazard, type CampusFact } from './data/campusFacts';
import type { GamePhase, HudSnapshot } from './game/types';

const DISCOVERED_KEY = 'quad_vector_discovered_facts_v1';

function loadDiscoveredIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISCOVERED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveDiscoveredIds(ids: Set<string>): void {
  try {
    localStorage.setItem(DISCOVERED_KEY, JSON.stringify([...ids]));
  } catch {
    // ignore storage failures
  }
}

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  highScore: 0,
  lives: 3,
  wave: 1,
  scootersCleared: 0,
  sprintersCleared: 0,
  blinkReady: true,
  sprinterWarning: false,
  lastHazardType: 'large',
  lastHazardLabel: 'Tandem Campus Scooter',
};

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [runNonce, setRunNonce] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);

  const [discoveredIds, setDiscoveredIds] = useState<Set<string>>(() => loadDiscoveredIds());
  const [intelOpen, setIntelOpen] = useState(false);
  const [activeFact, setActiveFact] = useState<CampusFact | null>(CAMPUS_FACTS[0]);
  const [pausedByIntel, setPausedByIntel] = useState(false);
  const [toastFact, setToastFact] = useState<CampusFact | null>(null);

  const beforeFacts = useMemo(() => CAMPUS_FACTS.filter((f) => f.placement === 'before'), []);
  const aroundFacts = useMemo(() => CAMPUS_FACTS.filter((f) => f.placement === 'around'), []);

  const unlockFacts = useCallback((ids: string[]) => {
    setDiscoveredIds((prev) => {
      let changed = false;
      const next = new Set(prev);
      for (const id of ids) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      if (changed) {
        saveDiscoveredIds(next);
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    if (!toastFact) return;
    const t = window.setTimeout(() => setToastFact(null), 3600);
    return () => window.clearTimeout(t);
  }, [toastFact]);

  useEffect(() => {
    if (!intelOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIntelOpen(false);
        if (pausedByIntel) {
          setPausedByIntel(false);
          setPhase('PLAYING');
        }
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [intelOpen, pausedByIntel]);

  const handleStartGame = useCallback(() => {
    sound.unlock();
    setIntelOpen(false);
    setPausedByIntel(false);
    setRunNonce((n) => n + 1);
    setPhase('PLAYING');
  }, []);

  const handleTogglePause = useCallback(() => {
    if (intelOpen) {
      setIntelOpen(false);
      if (pausedByIntel) {
        setPausedByIntel(false);
        setPhase('PLAYING');
      }
      return;
    }
    setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : p === 'PAUSED' ? 'PLAYING' : p));
  }, [intelOpen, pausedByIntel]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const handleInspectFact = useCallback(
    (fact: CampusFact) => {
      sound.unlock();
      if (!discoveredIds.has(fact.id)) {
        sound.playFactFound();
      }
      unlockFacts([fact.id]);
      setActiveFact(fact);
      if (phase === 'PLAYING') {
        setPhase('PAUSED');
        setPausedByIntel(true);
      }
      setIntelOpen(true);
    },
    [discoveredIds, phase, unlockFacts]
  );

  const handleOpenIntelDrawer = useCallback(
    (initialFact?: CampusFact) => {
      if (initialFact) {
        setActiveFact(initialFact);
        unlockFacts([initialFact.id]);
      } else {
        setActiveFact((prev) => prev ?? CAMPUS_FACTS[0]);
      }
      if (phase === 'PLAYING') {
        setPhase('PAUSED');
        setPausedByIntel(true);
      }
      setIntelOpen(true);
    },
    [phase, unlockFacts]
  );

  const handleCloseIntel = useCallback(() => {
    setIntelOpen(false);
    if (pausedByIntel) {
      setPausedByIntel(false);
      setPhase('PLAYING');
    }
  }, [pausedByIntel]);

  const handleGameOver = useCallback(
    (finalHud: HudSnapshot) => {
      setHud(finalHud);
      setPhase('GAME_OVER');
      const matched = getFactsForHazard(finalHud.lastHazardType);
      unlockFacts(matched.map((f) => f.id));
    },
    [unlockFacts]
  );

  const handleSprinterDefeated = useCallback(() => {
    const locked = CAMPUS_FACTS.filter((f) => !discoveredIds.has(f.id));
    const target = locked[0] ?? CAMPUS_FACTS[4];
    if (target) {
      unlockFacts([target.id]);
      setToastFact(target);
      sound.playFactFound();
    }
  }, [discoveredIds, unlockFacts]);

  // Distribute the 6 perimeter facts cleanly around the game frame
  const topLeftFact = aroundFacts[0];
  const topRightFact = aroundFacts[5];
  const leftFact = aroundFacts[3];
  const rightFact = aroundFacts[1];
  const bottomLeftFact = aroundFacts[2];
  const bottomRightFact = aroundFacts[4];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0d0f13] text-[#f4f1ea] overflow-hidden select-none">
      {/* Top Architectural Margin (Outside the active game canvas) */}
      <div className="h-9 px-3 sm:px-5 border-b border-white/8 bg-[#12151b] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0 overflow-hidden">
          {topLeftFact && (
            <PerimeterMarker
              fact={topLeftFact}
              discovered={discoveredIds.has(topLeftFact.id)}
              onInspect={handleInspectFact}
            />
          )}
          <div className="hidden lg:block h-3 w-px bg-white/10" aria-hidden="true" />
          {topRightFact && (
            <div className="hidden lg:block">
              <PerimeterMarker
                fact={topRightFact}
                discovered={discoveredIds.has(topRightFact.id)}
                onInspect={handleInspectFact}
              />
            </div>
          )}
        </div>

        {/* Right utility controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenIntelDrawer()}
            className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-mono-tabular text-[#f1be48] hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1be48]"
            title="Inspect hidden ISU campus policies and e-scooter safety facts"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>
              Campus Intel {discoveredIds.size}/{CAMPUS_FACTS.length}
            </span>
          </button>

          {(phase === 'PLAYING' || phase === 'PAUSED') && (
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={phase === 'PAUSED' ? 'Resume Game' : 'Pause Game'}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-mono-tabular text-[#f4f1ea]/75 hover:text-[#f4f1ea] hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {phase === 'PAUSED' ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{phase === 'PAUSED' ? 'Resume' : 'Pause'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
            title={muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
            className="inline-flex items-center justify-center rounded p-1.5 text-[#f4f1ea]/70 hover:text-[#f4f1ea] hover:bg-white/6 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-[#c8102e]" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Middle Row: Side Architectural Margins + Main Playfield */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Hidden Margin Strip (Desktop) */}
        <aside className="hidden lg:flex w-8 border-r border-white/8 bg-[#12151b] items-center justify-center shrink-0 overflow-hidden">
          {leftFact && (
            <div className="-rotate-90 origin-center">
              <PerimeterMarker
                fact={leftFact}
                discovered={discoveredIds.has(leftFact.id)}
                onInspect={handleInspectFact}
                align="center"
              />
            </div>
          )}
        </aside>

        {/* Active 60fps Asteroids Playfield */}
        <main className="relative flex-1 min-w-0 min-h-0">
          <GameCanvas
            phase={phase}
            runNonce={runNonce}
            onHudUpdate={setHud}
            onGameOver={handleGameOver}
            onTogglePause={handleTogglePause}
            onStartFromKey={handleStartGame}
            onToggleMute={handleToggleMute}
            onSprinterDefeated={handleSprinterDefeated}
          />

          {/* World-matched Low-Occlusion Active HUD (no backdrop-filter, pointer-events-none) */}
          {(phase === 'PLAYING' || phase === 'PAUSED') && (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4 sm:p-5">
              {/* Top-left Score, Wave, Lives */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-bold tracking-tight text-[#f4f1ea]">
                    {hud.score.toLocaleString()}
                  </span>
                  <span className="font-mono-tabular text-xs font-medium text-[#f1be48]">
                    WAVE {String(hud.wave).padStart(2, '0')}
                  </span>
                </div>

                {/* ISU Student ID Lives */}
                <div className="flex items-center gap-1.5" aria-label={`${hud.lives} Student IDs remaining`}>
                  {Array.from({ length: hud.lives }).map((_, idx) => (
                    <svg
                      key={idx}
                      width="18"
                      height="13"
                      viewBox="0 0 18 13"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <rect
                        x="0.75"
                        y="0.75"
                        width="16.5"
                        height="11.5"
                        rx="2"
                        fill="#C8102E"
                        stroke="#F4F1EA"
                        strokeOpacity="0.8"
                        strokeWidth="1.2"
                      />
                      <rect x="2.5" y="3" width="4" height="4" rx="0.8" fill="#F1BE48" />
                      <line x1="8" y1="4" x2="15" y2="4" stroke="#F4F1EA" strokeWidth="1.2" />
                      <line x1="8" y1="7" x2="13.5" y2="7" stroke="#F4F1EA" strokeOpacity="0.6" strokeWidth="1.2" />
                    </svg>
                  ))}
                </div>
              </div>

              {/* Top-right Blink & Sprinter Cue */}
              <div className="flex flex-col items-end gap-1 font-mono-tabular text-xs">
                <div className={hud.blinkReady ? 'text-[#f1be48]' : 'text-[#f4f1ea]/40'}>
                  {hud.blinkReady ? 'Shift Blink · Ready' : 'Shift Blink · Recharging'}
                </div>
                {hud.sprinterWarning && (
                  <div className="text-[#c8102e] font-bold">! 20 MPH Sprinter Approaching</div>
                )}
              </div>
            </div>
          )}

          {/* Subtle unlocked fact toast when defeating a Sprinter */}
          {toastFact && phase === 'PLAYING' && (
            <div className="pointer-events-none absolute bottom-4 right-4 z-10 max-w-xs rounded-lg border border-[#f1be48]/40 bg-[#161920]/95 px-3.5 py-2.5 text-xs shadow-lg">
              <div className="font-mono-tabular text-[10px] text-[#f1be48]">
                Campus Fact Unlocked · {toastFact.locationLabel}
              </div>
              <div className="mt-0.5 font-semibold text-[#f4f1ea] leading-snug">{toastFact.headline}</div>
            </div>
          )}

          {/* Title Screen Overlay */}
          {phase === 'TITLE_MENU' && (
            <TitleOverlay
              highScore={hud.highScore}
              beforeFacts={beforeFacts}
              discoveredIds={discoveredIds}
              onStart={handleStartGame}
              onInspectFact={handleInspectFact}
            />
          )}

          {/* Pause Overlay */}
          {phase === 'PAUSED' && !intelOpen && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Game Paused"
            >
              <div className="w-full max-w-sm rounded-xl border border-white/12 bg-[#161920] p-6 text-center space-y-5 shadow-2xl">
                <div>
                  <div className="text-xs font-mono-tabular text-[#f1be48]">
                    Wave {String(hud.wave).padStart(2, '0')} · {hud.score.toLocaleString()} pts
                  </div>
                  <h2 className="font-display text-3xl font-bold tracking-wide text-[#f4f1ea] mt-1">
                    Run Paused
                  </h2>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="w-full rounded-lg bg-[#f1be48] py-2.5 font-display text-lg font-bold tracking-wider text-[#111317] hover:bg-[#f6cc68] transition-colors cursor-pointer"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenIntelDrawer()}
                    className="w-full rounded-lg border border-white/12 bg-white/5 py-2.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Campus Intel ({discoveredIds.size}/{CAMPUS_FACTS.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleStartGame}
                    className="w-full rounded-lg border border-white/12 bg-white/5 py-2.5 text-xs font-medium text-[#f4f1ea] hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Restart Run
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('TITLE_MENU')}
                    className="w-full py-1.5 text-xs text-[#f4f1ea]/55 hover:text-[#f4f1ea] transition-colors cursor-pointer"
                  >
                    Back to Title
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Game Over Briefing Modal */}
          {phase === 'GAME_OVER' && (
            <GameOverModal
              hud={hud}
              totalFactsCount={CAMPUS_FACTS.length}
              discoveredCount={discoveredIds.size}
              onPlayAgain={handleStartGame}
              onOpenAllIntel={handleOpenIntelDrawer}
            />
          )}
        </main>

        {/* Right Hidden Margin Strip (Desktop) */}
        <aside className="hidden lg:flex w-8 border-l border-white/8 bg-[#12151b] items-center justify-center shrink-0 overflow-hidden">
          {rightFact && (
            <div className="rotate-90 origin-center">
              <PerimeterMarker
                fact={rightFact}
                discovered={discoveredIds.has(rightFact.id)}
                onInspect={handleInspectFact}
                align="center"
              />
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Architectural Margin (Outside the active game canvas) */}
      <div className="h-9 px-3 sm:px-5 border-t border-white/8 bg-[#12151b] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0 overflow-hidden">
          {bottomLeftFact && (
            <PerimeterMarker
              fact={bottomLeftFact}
              discovered={discoveredIds.has(bottomLeftFact.id)}
              onInspect={handleInspectFact}
            />
          )}
        </div>

        <span className="hidden md:inline text-[11px] font-mono-tabular text-[#f4f1ea]/35 whitespace-nowrap shrink-0">
          Inspect margin survey notes around the quad to uncover real ISU data
        </span>

        <div className="flex items-center gap-3 shrink-0">
          {bottomRightFact && (
            <PerimeterMarker
              fact={bottomRightFact}
              discovered={discoveredIds.has(bottomRightFact.id)}
              onInspect={handleInspectFact}
              align="right"
            />
          )}
        </div>
      </div>

      {/* Full Campus Intel Dossier Modal */}
      <IntelModal
        open={intelOpen}
        facts={CAMPUS_FACTS}
        discoveredIds={discoveredIds}
        activeFact={activeFact}
        onSelectFact={(fact) => {
          unlockFacts([fact.id]);
          setActiveFact(fact);
        }}
        onClose={handleCloseIntel}
      />
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { AsteroidsScooterEngine, type InputState } from '../game/engine';
import type { GamePhase, HudSnapshot } from '../game/types';

interface GameCanvasProps {
  phase: GamePhase;
  runNonce: number;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onTogglePause: () => void;
  onStartFromKey: () => void;
  onToggleMute: () => void;
  onSprinterDefeated: () => void;
}

export function GameCanvas({
  phase,
  runNonce,
  onHudUpdate,
  onGameOver,
  onTogglePause,
  onStartFromKey,
  onToggleMute,
  onSprinterDefeated,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<AsteroidsScooterEngine | null>(null);
  const phaseRef = useRef<GamePhase>(phase);

  const callbacksRef = useRef({
    onHudUpdate,
    onGameOver,
    onTogglePause,
    onStartFromKey,
    onToggleMute,
    onSprinterDefeated,
  });

  useEffect(() => {
    callbacksRef.current = {
      onHudUpdate,
      onGameOver,
      onTogglePause,
      onStartFromKey,
      onToggleMute,
      onSprinterDefeated,
    };
  }, [onHudUpdate, onGameOver, onTogglePause, onStartFromKey, onToggleMute, onSprinterDefeated]);

  useEffect(() => {
    phaseRef.current = phase;
    engineRef.current?.setPhase(phase);
  }, [phase]);

  // Input state stored strictly in refs for 60fps zero-rerender loop
  const heldRef = useRef({
    left: false,
    right: false,
    thrust: false,
    fire: false,
  });
  const justPressedRef = useRef({
    fire: false,
    blink: false,
  });

  // Start / restart run when runNonce increments
  useEffect(() => {
    if (runNonce > 0 && engineRef.current) {
      engineRef.current.startNewGame();
    }
  }, [runNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const engine = new AsteroidsScooterEngine({
      onHudUpdate: (snap) => callbacksRef.current.onHudUpdate(snap),
      onGameOver: (snap) => callbacksRef.current.onGameOver(snap),
      onSprinterDefeated: () => callbacksRef.current.onSprinterDefeated(),
    });
    engineRef.current = engine;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      engine.setViewport(w, h);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const clearHeld = () => {
      heldRef.current.left = false;
      heldRef.current.right = false;
      heldRef.current.thrust = false;
      heldRef.current.fire = false;
      justPressedRef.current.fire = false;
      justPressedRef.current.blink = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();

      if (key === 'm') {
        callbacksRef.current.onToggleMute();
        return;
      }

      if (key === 'escape' || key === 'p') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          e.preventDefault();
          callbacksRef.current.onTogglePause();
        }
        return;
      }

      if (key === 'enter' || (e.code === 'Space' && phaseRef.current === 'TITLE_MENU')) {
        if (phaseRef.current === 'TITLE_MENU' || phaseRef.current === 'GAME_OVER') {
          e.preventDefault();
          callbacksRef.current.onStartFromKey();
          return;
        }
      }

      if (phaseRef.current !== 'PLAYING') return;

      if (key === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        heldRef.current.left = true;
      } else if (key === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        heldRef.current.right = true;
      } else if (key === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        heldRef.current.thrust = true;
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) justPressedRef.current.fire = true;
        heldRef.current.fire = true;
      } else if (key === 'shift' || e.key === 'ArrowDown' || key === 's') {
        e.preventDefault();
        if (!e.repeat) justPressedRef.current.blink = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'a' || e.key === 'ArrowLeft') heldRef.current.left = false;
      else if (key === 'd' || e.key === 'ArrowRight') heldRef.current.right = false;
      else if (key === 'w' || e.key === 'ArrowUp') heldRef.current.thrust = false;
      else if (e.code === 'Space') heldRef.current.fire = false;
    };

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      const input: InputState = {
        left: heldRef.current.left,
        right: heldRef.current.right,
        thrust: heldRef.current.thrust,
        fireHeld: heldRef.current.fire,
        fireJustPressed: justPressedRef.current.fire,
        blinkJustPressed: justPressedRef.current.blink,
      };
      justPressedRef.current.fire = false;
      justPressedRef.current.blink = false;

      engine.step(rawDt, input);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        engine.render(ctx);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const bindTouch = (action: 'left' | 'right' | 'thrust' | 'fire' | 'blink') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      if (action === 'blink') {
        justPressedRef.current.blink = true;
      } else if (action === 'fire') {
        justPressedRef.current.fire = true;
        heldRef.current.fire = true;
      } else {
        heldRef.current[action] = true;
      }
    },
    onPointerUp: () => {
      if (action !== 'blink') heldRef.current[action] = false;
    },
    onPointerLeave: () => {
      if (action !== 'blink') heldRef.current[action] = false;
    },
    onPointerCancel: () => {
      if (action !== 'blink') heldRef.current[action] = false;
    },
  });

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#111317] select-none">
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Touch Controls for mobile / coarse pointers only during active play */}
      {phase === 'PLAYING' && (
        <div className="md:hidden pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-between px-4">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Rotate Left"
              {...bindTouch('left')}
              className="h-12 w-12 rounded-lg border border-white/15 bg-[#1a1d24]/85 text-sm font-bold text-[#f4f1ea] active:bg-[#f1be48] active:text-[#111317]"
            >
              L
            </button>
            <button
              type="button"
              aria-label="Thrust Forward"
              {...bindTouch('thrust')}
              className="h-12 w-14 rounded-lg border border-white/15 bg-[#1a1d24]/85 text-xs font-semibold text-[#f4f1ea] active:bg-[#f1be48] active:text-[#111317]"
            >
              RUN
            </button>
            <button
              type="button"
              aria-label="Rotate Right"
              {...bindTouch('right')}
              className="h-12 w-12 rounded-lg border border-white/15 bg-[#1a1d24]/85 text-sm font-bold text-[#f4f1ea] active:bg-[#f1be48] active:text-[#111317]"
            >
              R
            </button>
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Blink Dodge"
              {...bindTouch('blink')}
              className="h-12 px-3 rounded-lg border border-white/15 bg-[#1a1d24]/85 text-xs font-semibold text-[#f1be48] active:bg-[#f1be48] active:text-[#111317]"
            >
              BLINK
            </button>
            <button
              type="button"
              aria-label="Fire Yield Bolt"
              {...bindTouch('fire')}
              className="h-12 px-4 rounded-lg border border-[#c8102e]/60 bg-[#c8102e]/90 text-xs font-bold text-white active:bg-[#f1be48] active:text-[#111317]"
            >
              FIRE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

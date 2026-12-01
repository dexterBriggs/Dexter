import type { HazardCategory } from '../data/campusFacts';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type ScooterSize = 'large' | 'medium' | 'small';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerShip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  thrusting: boolean;
  invulnTimer: number;
  blinkCooldown: number;
  fireCooldown: number;
  squash: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  life: number;
  maxLife: number;
  fromEnemy: boolean;
}

export interface ScooterEnemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: ScooterSize;
  radius: number;
  points: number;
  variant: 'fleet' | 'tandem' | 'commuter' | 'dasher';
  hitFlash: number;
  label: string;
}

export interface RogueSprinter {
  active: boolean;
  windupTimer: number;
  entrySide: 'left' | 'right';
  entryY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  fireTimer: number;
  hitFlash: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'ring' | 'skid';
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface HudSnapshot {
  score: number;
  highScore: number;
  lives: number;
  wave: number;
  scootersCleared: number;
  sprintersCleared: number;
  blinkReady: boolean;
  sprinterWarning: boolean;
  lastHazardType: HazardCategory;
  lastHazardLabel: string;
}

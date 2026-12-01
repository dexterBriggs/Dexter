import { sound } from '../audio/synth';
import type { HazardCategory } from '../data/campusFacts';
import type {
  FloatingCallout,
  GamePhase,
  HudSnapshot,
  Particle,
  PlayerShip,
  Projectile,
  RogueSprinter,
  ScooterEnemy,
  ScooterSize,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  thrust: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  blinkJustPressed: boolean;
}

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onWaveMilestone?: (wave: number) => void;
  onSprinterDefeated?: () => void;
}

const HIGH_SCORE_KEY = 'quad_vector_high_score_v1';
const PARTICLE_POOL_SIZE = 240;

export class AsteroidsScooterEngine {
  private width = 1200;
  private height = 760;
  private phase: GamePhase = 'TITLE_MENU';

  private player: PlayerShip;
  private projectiles: Projectile[] = [];
  private scooters: ScooterEnemy[] = [];
  private sprinter: RogueSprinter;
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];

  private nextScooterId = 1;
  private score = 0;
  private highScore = 0;
  private lives = 3;
  private wave = 1;
  private scootersCleared = 0;
  private sprintersCleared = 0;
  private lastHazardType: HazardCategory = 'large';
  private lastHazardLabel = 'Tandem Campus Scooter';

  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private waveTransitionTimer = 0;
  private sprinterSpawnTimer = 14;
  private hudSyncTimer = 0;
  private bgTime = 0;

  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.highScore = this.loadHighScore();
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#f1be48',
      kind: 'spark',
    }));

    this.player = this.createFreshPlayer();
    this.sprinter = this.createEmptySprinter();
    this.seedAmbientTitleScooters();
  }

  private loadHighScore(): number {
    try {
      const raw = localStorage.getItem(HIGH_SCORE_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(val: number): void {
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(val));
    } catch {
      // ignore storage failure
    }
  }

  private createFreshPlayer(): PlayerShip {
    return {
      x: this.width * 0.5,
      y: this.height * 0.5,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 14,
      thrusting: false,
      invulnTimer: 2.2,
      blinkCooldown: 0,
      fireCooldown: 0,
      squash: 1,
    };
  }

  private createEmptySprinter(): RogueSprinter {
    return {
      active: false,
      windupTimer: 0,
      entrySide: 'left',
      entryY: 200,
      x: -50,
      y: 200,
      vx: 0,
      vy: 0,
      angle: 0,
      radius: 19,
      fireTimer: 1.4,
      hitFlash: 0,
    };
  }

  public setViewport(width: number, height: number): void {
    const prevW = this.width || 1;
    const prevH = this.height || 1;
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);

    if (this.phase === 'TITLE_MENU') {
      this.player.x = this.width * 0.5;
      this.player.y = this.height * 0.62;
    } else {
      const rx = this.width / prevW;
      const ry = this.height / prevH;
      this.player.x *= rx;
      this.player.y *= ry;
      for (const s of this.scooters) {
        s.x *= rx;
        s.y *= ry;
      }
    }
  }

  public setPhase(nextPhase: GamePhase): void {
    this.phase = nextPhase;
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public startNewGame(): void {
    sound.unlock();
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.scootersCleared = 0;
    this.sprintersCleared = 0;
    this.lastHazardType = 'large';
    this.lastHazardLabel = 'Tandem Campus Scooter';
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.waveTransitionTimer = 0;
    this.sprinterSpawnTimer = 15;
    this.projectiles = [];
    this.scooters = [];
    this.callouts = [];
    this.sprinter = this.createEmptySprinter();
    for (const p of this.particles) p.active = false;

    this.player = this.createFreshPlayer();
    this.phase = 'PLAYING';
    this.spawnWave(1);
    this.emitHud();
  }

  private seedAmbientTitleScooters(): void {
    this.scooters = [];
    const count = 8;
    for (let i = 0; i < count; i++) {
      const size: ScooterSize = i < 3 ? 'large' : i < 6 ? 'medium' : 'small';
      this.scooters.push(this.makeScooter(size, Math.random() * this.width, Math.random() * this.height));
    }
    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.62;
  }

  private spawnWave(waveNum: number): void {
    const baseCount = Math.min(4 + waveNum, 10);
    const safeRadius = 150;

    for (let i = 0; i < baseCount; i++) {
      let sx = 0;
      let sy = 0;
      for (let attempt = 0; attempt < 20; attempt++) {
        if (Math.random() < 0.5) {
          sx = Math.random() < 0.5 ? Math.random() * 90 : this.width - Math.random() * 90;
          sy = Math.random() * this.height;
        } else {
          sx = Math.random() * this.width;
          sy = Math.random() < 0.5 ? Math.random() * 90 : this.height - Math.random() * 90;
        }
        const dx = sx - this.player.x;
        const dy = sy - this.player.y;
        if (dx * dx + dy * dy > safeRadius * safeRadius) break;
      }

      const speedMult = 1 + (waveNum - 1) * 0.11;
      const scooter = this.makeScooter('large', sx, sy, speedMult);
      this.scooters.push(scooter);
    }

    this.addCallout(
      this.width * 0.5,
      this.height * 0.24,
      waveNum === 1 ? 'WAVE 01 · CENTRAL CAMPUS' : `WAVE ${String(waveNum).padStart(2, '0')} · CLASS CHANGE RUSH`,
      '#f1be48'
    );
  }

  private makeScooter(size: ScooterSize, x: number, y: number, speedMult = 1): ScooterEnemy {
    const angle = Math.random() * Math.PI * 2;
    const baseSpeed =
      size === 'large'
        ? 58 + Math.random() * 34
        : size === 'medium'
          ? 92 + Math.random() * 48
          : 135 + Math.random() * 62;

    const speed = baseSpeed * speedMult;
    const radius = size === 'large' ? 40 : size === 'medium' ? 25 : 15;
    const points = size === 'large' ? 20 : size === 'medium' ? 50 : 100;

    const variant =
      size === 'large'
        ? Math.random() < 0.5
          ? 'tandem'
          : 'fleet'
        : size === 'medium'
          ? 'commuter'
          : 'dasher';

    const label =
      variant === 'tandem'
        ? 'Tandem Double-Rider Scooter'
        : variant === 'fleet'
          ? 'Heavy Dockless E-Scooter'
          : variant === 'commuter'
            ? 'Sidewalk Commuter Scooter'
            : '18 MPH Sidewalk Dasher';

    return {
      id: this.nextScooterId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: Math.atan2(Math.sin(angle), Math.cos(angle)),
      spin: (Math.random() - 0.5) * (size === 'small' ? 2.4 : 0.9),
      size,
      radius,
      points,
      variant,
      hitFlash: 0,
      label,
    };
  }

  public step(rawDt: number, input: InputState): void {
    const dt = Math.min(rawDt, 0.05);
    this.bgTime += dt;

    if (this.phase === 'TITLE_MENU') {
      this.stepAmbientTitle(dt);
      return;
    }

    if (this.phase !== 'PLAYING') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 28);
      this.stepParticles(dt * 0.35);
      return;
    }

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 24);
    this.stepPlayer(dt, input);
    this.stepProjectiles(dt);
    this.stepScooters(dt);
    this.stepSprinter(dt);
    this.stepCollisions();
    this.stepParticles(dt);
    this.stepCallouts(dt);

    // Wave progression
    if (this.scooters.length === 0 && !this.sprinter.active) {
      if (this.waveTransitionTimer <= 0) {
        this.waveTransitionTimer = 1.45;
        sound.playWaveClear();
        this.wave += 1;
        this.callbacks.onWaveMilestone?.(this.wave);
      } else {
        this.waveTransitionTimer -= dt;
        if (this.waveTransitionTimer <= 0) {
          this.spawnWave(this.wave);
        }
      }
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private stepAmbientTitle(dt: number): void {
    for (const s of this.scooters) {
      s.x += s.vx * dt * 0.55;
      s.y += s.vy * dt * 0.55;
      s.angle += s.spin * dt * 0.5;
      this.wrapEntity(s, s.radius);
    }
    this.player.angle = -Math.PI / 2 + Math.sin(this.bgTime * 0.8) * 0.14;
  }

  private stepPlayer(dt: number, input: InputState): void {
    const p = this.player;
    const rotSpeed = 4.4;
    if (input.left) p.angle -= rotSpeed * dt;
    if (input.right) p.angle += rotSpeed * dt;

    p.thrusting = input.thrust;
    if (input.thrust) {
      const accel = 430;
      p.vx += Math.cos(p.angle) * accel * dt;
      p.vy += Math.sin(p.angle) * accel * dt;
      sound.playThrustPulse();

      if (Math.random() < 0.7) {
        const backX = p.x - Math.cos(p.angle) * 14;
        const backY = p.y - Math.sin(p.angle) * 14;
        this.spawnParticle(
          backX + (Math.random() - 0.5) * 6,
          backY + (Math.random() - 0.5) * 6,
          -Math.cos(p.angle) * (60 + Math.random() * 50) + (Math.random() - 0.5) * 30,
          -Math.sin(p.angle) * (60 + Math.random() * 50) + (Math.random() - 0.5) * 30,
          0.26,
          3,
          Math.random() < 0.5 ? '#f1be48' : '#c8102e',
          'skid'
        );
      }
    }

    // Classic Asteroids momentum with tuned campus friction
    const damping = Math.pow(0.46, dt);
    p.vx *= damping;
    p.vy *= damping;

    const maxSpeed = 360;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    this.wrapEntity(p, p.radius);

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.blinkCooldown = Math.max(0, p.blinkCooldown - dt);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.squash += (1 - p.squash) * Math.min(1, dt * 14);

    // Fire Yield / Crosswalk Bolt
    if ((input.fireJustPressed || input.fireHeld) && p.fireCooldown <= 0) {
      const playerBullets = this.projectiles.filter((b) => !b.fromEnemy).length;
      if (playerBullets < 6) {
        p.fireCooldown = 0.145;
        p.squash = 0.84;
        const muzzleX = p.x + Math.cos(p.angle) * 18;
        const muzzleY = p.y + Math.sin(p.angle) * 18;
        const boltSpeed = 590;
        this.projectiles.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(p.angle) * boltSpeed + p.vx * 0.25,
          vy: Math.sin(p.angle) * boltSpeed + p.vy * 0.25,
          angle: p.angle,
          life: 0.92,
          maxLife: 0.92,
          fromEnemy: false,
        });
        sound.playShoot();
      }
    }

    // Classic Asteroids Hyperspace Blink (Shift)
    if (input.blinkJustPressed && p.blinkCooldown <= 0) {
      p.blinkCooldown = 2.4;
      this.spawnRing(p.x, p.y, '#f1be48');
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        this.spawnParticle(p.x, p.y, Math.cos(a) * 140, Math.sin(a) * 140, 0.3, 2.5, '#f1be48', 'spark');
      }

      // Pick a safer campus position
      let bestX = this.width * (0.15 + Math.random() * 0.7);
      let bestY = this.height * (0.15 + Math.random() * 0.7);
      for (let attempt = 0; attempt < 10; attempt++) {
        const tx = this.width * (0.12 + Math.random() * 0.76);
        const ty = this.height * (0.12 + Math.random() * 0.76);
        const clear = this.scooters.every((s) => Math.hypot(s.x - tx, s.y - ty) > s.radius + 75);
        if (clear) {
          bestX = tx;
          bestY = ty;
          break;
        }
      }
      p.x = bestX;
      p.y = bestY;
      p.vx *= 0.25;
      p.vy *= 0.25;
      p.invulnTimer = Math.max(p.invulnTimer, 0.65);
      p.squash = 1.25;
      this.spawnRing(p.x, p.y, '#f4f1ea');
      sound.playBlink();
    }
  }

  private stepProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const b = this.projectiles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      this.wrapEntity(b, 4);
      if (b.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepScooters(dt: number): void {
    for (const s of this.scooters) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      s.hitFlash = Math.max(0, s.hitFlash - dt * 5);
      this.wrapEntity(s, s.radius);
    }
  }

  private stepSprinter(dt: number): void {
    const sp = this.sprinter;
    if (!sp.active) {
      if (this.wave >= 2) {
        this.sprinterSpawnTimer -= dt;
        if (this.sprinterSpawnTimer <= 0) {
          sp.active = true;
          sp.windupTimer = 1.15;
          sp.entrySide = Math.random() < 0.5 ? 'left' : 'right';
          sp.entryY = this.height * (0.18 + Math.random() * 0.64);
          sp.x = sp.entrySide === 'left' ? -24 : this.width + 24;
          sp.y = sp.entryY;
          const speed = 195 + Math.min(this.wave * 12, 90);
          sp.vx = sp.entrySide === 'left' ? speed : -speed;
          sp.vy = (Math.random() - 0.5) * 45;
          sp.angle = sp.entrySide === 'left' ? 0 : Math.PI;
          sp.fireTimer = 1.1;
          sp.hitFlash = 0;
          sound.playBellWarning();
          this.emitHud();
        }
      }
      return;
    }

    if (sp.windupTimer > 0) {
      sp.windupTimer -= dt;
      return;
    }

    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.hitFlash = Math.max(0, sp.hitFlash - dt * 5);
    if (sp.y < 36 || sp.y > this.height - 36) {
      sp.vy *= -1;
    }

    // Fire aimed near-miss pulse toward player
    sp.fireTimer -= dt;
    if (sp.fireTimer <= 0) {
      sp.fireTimer = Math.max(0.85, 1.75 - this.wave * 0.1);
      const aimAngle = Math.atan2(this.player.y - sp.y, this.player.x - sp.x) + (Math.random() - 0.5) * 0.24;
      const speed = 285;
      this.projectiles.push({
        x: sp.x,
        y: sp.y,
        vx: Math.cos(aimAngle) * speed,
        vy: Math.sin(aimAngle) * speed,
        angle: aimAngle,
        life: 1.45,
        maxLife: 1.45,
        fromEnemy: true,
      });
    }

    if ((sp.entrySide === 'left' && sp.x > this.width + 45) || (sp.entrySide === 'right' && sp.x < -45)) {
      sp.active = false;
      this.sprinterSpawnTimer = Math.max(9, 17 - this.wave * 1.1);
    }
  }

  private stepCollisions(): void {
    // 1. Projectiles vs Scooters & Sprinter
    for (let bi = this.projectiles.length - 1; bi >= 0; bi--) {
      const b = this.projectiles[bi];
      if (b.fromEnemy) continue;

      let consumed = false;

      // Hit sprinter?
      if (this.sprinter.active && this.sprinter.windupTimer <= 0) {
        const dist = Math.hypot(b.x - this.sprinter.x, b.y - this.sprinter.y);
        if (dist <= this.sprinter.radius + 5) {
          this.destroySprinter();
          this.projectiles.splice(bi, 1);
          consumed = true;
        }
      }

      if (consumed) continue;

      // Hit scooter?
      for (let si = this.scooters.length - 1; si >= 0; si--) {
        const s = this.scooters[si];
        const dist = Math.hypot(b.x - s.x, b.y - s.y);
        if (dist <= s.radius + 5) {
          this.projectiles.splice(bi, 1);
          this.hitScooter(si);
          break;
        }
      }
    }

    // 2. Player vs Hazards (when not invulnerable)
    if (this.player.invulnTimer > 0) return;

    // Enemy projectile vs player
    for (let bi = this.projectiles.length - 1; bi >= 0; bi--) {
      const b = this.projectiles[bi];
      if (!b.fromEnemy) continue;
      if (Math.hypot(b.x - this.player.x, b.y - this.player.y) < this.player.radius + 4) {
        this.projectiles.splice(bi, 1);
        this.handlePlayerCrash('sprinter', '20 MPH No-Bell Sprinter');
        return;
      }
    }

    // Sprinter body vs player
    if (this.sprinter.active && this.sprinter.windupTimer <= 0) {
      if (Math.hypot(this.sprinter.x - this.player.x, this.sprinter.y - this.player.y) < this.sprinter.radius + this.player.radius - 3) {
        this.handlePlayerCrash('sprinter', '20 MPH No-Bell Sprinter');
        return;
      }
    }

    // Scooter vs player
    for (let si = 0; si < this.scooters.length; si++) {
      const s = this.scooters[si];
      const dist = Math.hypot(s.x - this.player.x, s.y - this.player.y);
      if (dist < s.radius + this.player.radius - 4) {
        this.handlePlayerCrash(s.size, s.label);
        this.hitScooter(si, false);
        return;
      }
    }
  }

  private hitScooter(index: number, awardPoints = true): void {
    const s = this.scooters[index];
    this.scooters.splice(index, 1);

    if (awardPoints) {
      this.addScore(s.points);
      this.scootersCleared += 1;
      this.addCallout(s.x, s.y - 12, `+${s.points}`, '#f1be48');
    }

    sound.playScooterHit(s.size);
    this.spawnRing(s.x, s.y, s.size === 'large' ? '#c8102e' : '#f1be48');

    const burstCount = s.size === 'large' ? 16 : s.size === 'medium' ? 11 : 8;
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 145;
      this.spawnParticle(
        s.x,
        s.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.35 + Math.random() * 0.2,
        s.size === 'large' ? 3.2 : 2.3,
        i % 2 === 0 ? '#f1be48' : '#f4f1ea',
        'spark'
      );
    }

    if (s.size === 'large') {
      this.hitstopTimer = 0.032;
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      const speedMult = 1 + (this.wave - 1) * 0.09;
      this.scooters.push(this.makeScooter('medium', s.x + 10, s.y - 8, speedMult));
      this.scooters.push(this.makeScooter('medium', s.x - 10, s.y + 8, speedMult));
    } else if (s.size === 'medium') {
      this.shakeIntensity = Math.max(this.shakeIntensity, 3.2);
      const speedMult = 1 + (this.wave - 1) * 0.09;
      this.scooters.push(this.makeScooter('small', s.x + 6, s.y + 6, speedMult));
      this.scooters.push(this.makeScooter('small', s.x - 6, s.y - 6, speedMult));
    }

    this.emitHud();
  }

  private destroySprinter(): void {
    const sp = this.sprinter;
    sp.active = false;
    this.sprinterSpawnTimer = Math.max(10, 18 - this.wave);
    this.addScore(250);
    this.sprintersCleared += 1;
    this.scootersCleared += 1;
    this.hitstopTimer = 0.055;
    this.shakeIntensity = 8;

    sound.playScooterHit('sprinter');
    this.spawnRing(sp.x, sp.y, '#c8102e');
    this.addCallout(sp.x, sp.y - 14, '+250 · SPRINTER CLEARED', '#f1be48');

    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 190;
      this.spawnParticle(
        sp.x,
        sp.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.45,
        3.2,
        i % 3 === 0 ? '#c8102e' : '#f1be48',
        'spark'
      );
    }

    this.callbacks.onSprinterDefeated?.();
    this.emitHud();
  }

  private handlePlayerCrash(hazardType: HazardCategory, hazardLabel: string): void {
    this.lastHazardType = hazardType;
    this.lastHazardLabel = hazardLabel;
    this.lives -= 1;
    this.hitstopTimer = 0.065;
    this.shakeIntensity = 11;
    sound.playPlayerCrash();

    this.spawnRing(this.player.x, this.player.y, '#c8102e');
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 180;
      this.spawnParticle(
        this.player.x,
        this.player.y,
        Math.cos(a) * spd,
        Math.sin(a) * spd,
        0.5,
        3.2,
        i % 2 === 0 ? '#c8102e' : '#f1be48',
        'spark'
      );
    }

    if (this.lives <= 0) {
      this.lives = 0;
      this.phase = 'GAME_OVER';
      this.emitHud();
      this.callbacks.onGameOver(this.buildSnapshot());
      return;
    }

    // Respawn student safely at Central Campus center
    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.5;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.invulnTimer = 2.6;
    this.player.squash = 1.25;
    this.addCallout(this.player.x, this.player.y - 24, 'WATCH FOR SCOOTERS!', '#c8102e');
    this.emitHud();
  }

  private addScore(pts: number): void {
    const prevThousand = Math.floor(this.score / 2500);
    this.score += pts;
    const nextThousand = Math.floor(this.score / 2500);
    if (nextThousand > prevThousand && this.lives < 5) {
      this.lives += 1;
      this.addCallout(this.player.x, this.player.y - 26, '+1 EXTRA STUDENT ID', '#34d399');
    }
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.saveHighScore(this.highScore);
    }
  }

  private wrapEntity(ent: { x: number; y: number }, pad: number): void {
    if (ent.x < -pad) ent.x = this.width + pad;
    else if (ent.x > this.width + pad) ent.x = -pad;
    if (ent.y < -pad) ent.y = this.height + pad;
    else if (ent.y > this.height + pad) ent.y = -pad;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
    kind: Particle['kind']
  ): void {
    for (const p of this.particles) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.life = maxLife;
        p.maxLife = maxLife;
        p.size = size;
        p.color = color;
        p.kind = kind;
        return;
      }
    }
  }

  private spawnRing(x: number, y: number, color: string): void {
    this.spawnParticle(x, y, 0, 0, 0.34, 8, color, 'ring');
  }

  private addCallout(x: number, y: number, text: string, color: string): void {
    this.callouts.push({ x, y, text, life: 1.35, maxLife: 1.35, color });
  }

  private stepParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === 'ring') {
        p.size += dt * 165;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.25, dt);
        p.vy *= Math.pow(0.25, dt);
      }
    }
  }

  private stepCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y -= dt * 22;
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  public buildSnapshot(): HudSnapshot {
    return {
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      wave: this.wave,
      scootersCleared: this.scootersCleared,
      sprintersCleared: this.sprintersCleared,
      blinkReady: this.player.blinkCooldown <= 0,
      sprinterWarning: this.sprinter.active && this.sprinter.windupTimer > 0,
      lastHazardType: this.lastHazardType,
      lastHazardLabel: this.lastHazardLabel,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.buildSnapshot());
  }

  // =========================================================================
  // RENDERING
  // =========================================================================

  public render(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Base evening campus asphalt
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, this.width, this.height);

    // Camera shake
    if (this.shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    this.drawCentralCampusBlueprint(ctx);
    this.drawParticles(ctx);
    this.drawProjectiles(ctx);

    for (const s of this.scooters) {
      this.drawScooter(ctx, s);
    }

    if (this.sprinter.active) {
      this.drawSprinter(ctx, this.sprinter);
    }

    if (this.phase !== 'GAME_OVER') {
      this.drawPlayer(ctx, this.player);
    }

    this.drawCallouts(ctx);
    ctx.restore();
  }

  private drawCentralCampusBlueprint(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    ctx.save();
    // Subtle architectural survey grid
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.032)';
    ctx.lineWidth = 1;
    const grid = 64;
    for (let x = grid; x < w; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = grid; y < h; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Diagonal Central Campus sidewalks
    ctx.strokeStyle = 'rgba(241, 190, 72, 0.055)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.16);
    ctx.lineTo(w * 0.86, h * 0.84);
    ctx.moveTo(w * 0.84, h * 0.16);
    ctx.lineTo(w * 0.16, h * 0.84);
    ctx.stroke();
    ctx.setLineDash([]);

    // Campanile plaza circle (center-top landmark)
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.strokeStyle = 'rgba(244, 241, 234, 0.06)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.19, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle landmark labels in blueprint ink
    ctx.fillStyle = 'rgba(244, 241, 234, 0.14)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PARKS LIBRARY STEPS', 24, 34);
    ctx.textAlign = 'right';
    ctx.fillText('CURTISS HALL WALK', w - 24, 34);
    ctx.textAlign = 'left';
    ctx.fillText('BEARDSHEAR LAWN', 24, h - 22);
    ctx.textAlign = 'right';
    ctx.fillText('MEMORIAL UNION PLAZA', w - 24, h - 22);
    ctx.textAlign = 'center';
    ctx.fillText('CAMPANILE QUAD', cx, cy + Math.min(w, h) * 0.19 + 16);

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerShip): void {
    // Invulnerability flicker
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0 && this.phase === 'PLAYING') {
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(p.squash, 2 - p.squash);

    // Subtle shield/invuln ring
    if (p.invulnTimer > 0 && this.phase === 'PLAYING') {
      ctx.strokeStyle = 'rgba(241, 190, 72, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Thrust stride flame behind ISU student
    if (p.thrusting) {
      const flicker = 10 + Math.random() * 10;
      ctx.fillStyle = '#f1be48';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flicker, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }

    // ISU Gold backpack
    ctx.fillStyle = '#f1be48';
    ctx.strokeStyle = '#f4f1ea';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-13, -8, 9, 16, 3);
    ctx.fill();
    ctx.stroke();

    // ISU Cardinal hoodie/shoulders pointing forward (Asteroids ship triangle profile)
    ctx.fillStyle = '#c8102e';
    ctx.strokeStyle = '#f4f1ea';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-7, -11);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cyclones cap visor / head dot for crisp forward heading
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath();
    ctx.arc(3, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f1be48';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(5, -3.5);
    ctx.lineTo(5, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  private drawScooter(ctx: CanvasRenderingContext2D, s: ScooterEnemy): void {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);

    const scale = s.size === 'large' ? 1.48 : s.size === 'medium' ? 0.96 : 0.62;
    ctx.scale(scale, scale);

    // Subtle headlight beam cone so direction feels electric & dynamic
    const beamGrad = ctx.createLinearGradient(16, 0, 56, 0);
    beamGrad.addColorStop(0, 'rgba(241, 190, 72, 0.24)');
    beamGrad.addColorStop(1, 'rgba(241, 190, 72, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(54, -14);
    ctx.lineTo(54, 14);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();

    const deckColor =
      s.hitFlash > 0
        ? '#ffffff'
        : s.variant === 'tandem'
          ? '#c8102e'
          : s.variant === 'fleet'
            ? '#10b981'
            : s.variant === 'commuter'
              ? '#38bdf8'
              : '#f1be48';

    // Rear & front wheels
    ctx.fillStyle = '#272c36';
    ctx.strokeStyle = '#d6d3cd';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-24, -4, 10, 8, 2);
    ctx.roundRect(12, -4, 10, 8, 2);
    ctx.fill();
    ctx.stroke();

    // Scooter standing deck
    ctx.fillStyle = '#1b1f27';
    ctx.strokeStyle = deckColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-18, -7, 32, 14, 4);
    ctx.fill();
    ctx.stroke();

    // Tandem extra deck bar for large double-rider scooter
    if (s.variant === 'tandem') {
      ctx.strokeStyle = '#f4f1ea';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-11, -4, 18, 8, 2);
      ctx.stroke();
    }

    // Center grip tape / battery stripe
    ctx.fillStyle = deckColor;
    ctx.fillRect(-10, -2, 16, 4);

    // Wide T-bar handlebars (classic scooter silhouette!)
    ctx.strokeStyle = '#f4f1ea';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, -16);
    ctx.lineTo(14, 16);
    ctx.stroke();

    // Rubber grips on ends
    ctx.strokeStyle = deckColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, -16);
    ctx.lineTo(14, -11);
    ctx.moveTo(14, 11);
    ctx.lineTo(14, 16);
    ctx.stroke();

    // Bright LED headlight dot
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(17, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Rear red tail light
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-19, 0, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSprinter(ctx: CanvasRenderingContext2D, sp: RogueSprinter): void {
    // Windup telegraph on campus edge before streaking across
    if (sp.windupTimer > 0) {
      ctx.save();
      const edgeX = sp.entrySide === 'left' ? 28 : this.width - 28;
      const pulse = 0.55 + Math.sin(this.bgTime * 22) * 0.45;
      ctx.strokeStyle = `rgba(200, 16, 46, ${pulse})`;
      ctx.fillStyle = `rgba(200, 16, 46, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(edgeX, sp.entryY, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = sp.entrySide === 'left' ? 'left' : 'right';
      ctx.fillText('! 20 MPH SPRINTER', sp.entrySide === 'left' ? 50 : this.width - 50, sp.entryY + 4);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(sp.angle);

    // Red speed aura
    ctx.strokeStyle = 'rgba(200, 16, 46, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, sp.radius + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Sleek racing scooter body
    ctx.fillStyle = '#c8102e';
    ctx.strokeStyle = '#f1be48';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-16, -6, 32, 12, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(13, -15);
    ctx.lineTo(13, 15);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(16, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const b of this.projectiles) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      if (b.fromEnemy) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp ISU Gold "Yield Bolt"
        ctx.fillStyle = '#f1be48';
        ctx.strokeStyle = '#fffbeb';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-7, -2.2, 14, 4.4, 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawCallouts(ctx: CanvasRenderingContext2D): void {
    for (const c of this.callouts) {
      const alpha = Math.min(1, (c.life / c.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = c.color;
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }
}

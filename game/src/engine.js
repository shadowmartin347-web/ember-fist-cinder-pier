// Ember Fist — fight engine: physics, hitboxes, rounds, timer, meter.
// Pure state machine over two FighterState objects; no DOM, no canvas here,
// so the headless playtest can drive it and the renderer can replay it.

import { GAME, ARENA } from './config.js';
import { fighterById } from './fighters.js';
import { moveFor } from './moves.js';

export const PHASE = { TITLE: 'title', SELECT: 'select', FIGHT: 'fight', ROUND_END: 'round_end', KO: 'ko', MATCH_END: 'match_end', PAUSED: 'paused' };

export class FighterState {
  constructor(fighterId, x, facing) {
    const def = fighterById(fighterId);
    this.id = fighterId; this.def = def;
    this.x = x; this.y = GAME.floorY; this.vx = 0; this.vy = 0;
    this.facing = facing;                 // 1 = faces right, -1 = faces left
    this.hp = def.hp; this.maxHp = def.hp;
    this.meter = 0;
    this.state = 'idle';                  // idle|walk|jump|attack|blockstun|hitstun|ko|win|block|dash
    this.stateFrame = 0;
    this.move = null;                     // active move record
    this.moveFrame = 0;
    this.hasHit = false;
    this.blocking = false;
    this.onGround = true;
    this.roundsWon = 0;
    this.damageDealt = 0;
  }
  get width() { return this.def.build.width; }
  get height() { return this.def.build.height; }
}

export class Engine {
  constructor(p1Id = 'KARA', p2Id = 'TIDE') {
    this.p1 = new FighterState(p1Id, 420, 1);
    this.p2 = new FighterState(p2Id, 860, -1);
    this.phase = PHASE.FIGHT;
    this.round = 1;
    this.timer = GAME.roundTime * 60;     // frames
    this.hitstop = 0;
    this.koTimer = 0;
    this.frame = 0;
    this.events = [];                     // {type, ...} drained by render/audio each frame
    this.sparks = [];                     // {x,y,frames,kind}
    this.floaters = [];                   // {x,y,text,frames,color}
    this.winner = null;
    this.announce = '';                   // ROUND 1 / FIGHT! / K.O. banner text
    this.announceFrame = 0;
    this.startRound();
  }

  startRound() {
    this.p1.x = 420; this.p2.x = 860;
    for (const f of [this.p1, this.p2]) {
      f.hp = f.maxHp; f.y = GAME.floorY; f.vy = 0; f.vx = 0;
      f.state = 'idle'; f.stateFrame = 0; f.move = null; f.blocking = false;
    }
    this.timer = GAME.roundTime * 60;
    this.hitstop = 0; this.koTimer = 0; this.winner = null;
    this.announce = `ROUND ${this.round}`;
    this.announceFrame = 90;
    this.phase = PHASE.FIGHT;
  }

  other(f) { return f === this.p1 ? this.p2 : this.p1; }

  // One fixed 60fps step. `a` and `b` are per-player intents from Input.player().
  step(a, b) {
    this.frame++;
    if (this.announceFrame > 0) this.announceFrame--;
    if (this.hitstop > 0) { this.hitstop--; this._tickFx(); return; }
    if (this.phase === PHASE.KO || this.phase === PHASE.MATCH_END) {
      this._tickKo(); this._tickFx(); return;
    }
    if (this.phase !== PHASE.FIGHT) { this._tickFx(); return; }
    if (this.timer > 0) {
      this.timer--;
      if (this.timer === 0) this._timeUp();
    }
    this._stepFighter(this.p1, a);
    this._stepFighter(this.p2, b);
    this._separate();
    this._tickFx();
  }

  _stepFighter(f, inp) {
    const foe = this.other(f);
    f.facing = foe.x >= f.x ? 1 : -1;
    f.stateFrame++;
    if (f.state === 'hitstun' || f.state === 'blockstun') {
      if (f.stateFrame >= (f.state === 'hitstun' ? 14 : 9)) { f.state = 'idle'; f.stateFrame = 0; }
      this._physics(f); return;
    }
    if (f.state === 'ko') { this._physics(f); return; }
    if (f.state === 'attack' && f.move) {
      f.moveFrame++;
      const m = f.move;
      if (!f.hasHit && f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active) this._tryHit(f, foe, m);
      if (f.moveFrame >= m.startup + m.active + m.recovery) { f.state = 'idle'; f.stateFrame = 0; f.move = null; }
      this._physics(f); return;
    }
    if (f.state === 'dash') {
      f.vx = f.facing * GAME.dashSpeed * (f.dashDir || 1);
      if (f.stateFrame >= 8) { f.state = 'idle'; f.stateFrame = 0; f.vx = 0; }
      this._physics(f); return;
    }
    // Idle / walk / jump: read intent.
    f.blocking = !!(inp.block && f.onGround);
    f.state = f.blocking ? 'block' : (f.onGround ? 'idle' : 'jump');
    if (inp.jump && f.onGround) { f.vy = GAME.jumpVelocity; f.onGround = false; f.state = 'jump'; }
    if (inp.light) this._startMove(f, 'jab');
    else if (inp.heavy) this._startMove(f, 'heavy');
    else if (inp.special) this._startMove(f, 'special');
    else if (inp.throw) this._startMove(f, 'throw');
    else if (inp.left || inp.right) {
      const dir = inp.left ? -1 : 1;
      if (inp.left && inp.right) { /* neutral */ }
      else {
        f.vx = dir * f.def.speed;
        if (f.onGround && !f.blocking) f.state = 'walk';
        if (this.frame % 12 === 0 && dir !== f.facing) { f.state = 'dash'; f.stateFrame = 0; f.dashDir = dir; }
      }
    } else f.vx = 0;
    // Air kick while airborne.
    if (!f.onGround && inp.light && f.state !== 'attack') this._startMove(f, 'airKick');
    this._physics(f);
  }

  _physics(f) {
    f.x += f.vx;
    f.y += f.vy;
    if (!f.onGround) {
      f.vy += GAME.gravity;
      if (f.y >= GAME.floorY) { f.y = GAME.floorY; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; } }
    }
    f.x = Math.max(ARENA.leftBound, Math.min(ARENA.rightBound, f.x));
    if (!f.onGround) f.vx *= 0.98; else if (f.state === 'idle') f.vx = 0;
  }

  _startMove(f, key) {
    const m = moveFor(f.id, key);
    if (!m) return;
    if (m.special) {
      if (f.meter < m.meterCost) { this.events.push({ type: 'no-meter', fighter: f.id }); return; }
      f.meter -= m.meterCost;
    }
    f.move = m; f.moveFrame = 0; f.hasHit = false; f.state = 'attack'; f.stateFrame = 0;
    this.events.push({ type: 'move', fighter: f.id, move: m.name });
  }

  _tryHit(att, def, m) {
    const reach = m.range + att.width / 2 + def.width / 2;
    const dist = Math.abs(att.x - def.x);
    const facingOk = Math.sign(def.x - att.x) === att.facing || dist < 30;
    if (dist > reach || !facingOk) return;
    att.hasHit = true;
    const isThrow = !!m.throw;
    const blocked = def.blocking && !isThrow && def.onGround && Math.sign(att.x - def.x) === def.facing;
    let dmg = m.damage;
    if (blocked) dmg = Math.max(1, Math.floor(dmg * 0.15));
    def.hp = Math.max(0, def.hp - dmg);
    att.damageDealt += dmg;
    att.meter = Math.min(GAME.maxMeter, att.meter + m.meter + 4);
    def.meter = Math.min(GAME.maxMeter, def.meter + (blocked ? 3 : 8));
    const sx = def.x - def.facing * (def.width / 2);
    const sy = def.y - def.height * 0.62;
    this.sparks.push({ x: sx, y: sy, frames: 10, kind: blocked ? 'block' : (m.special ? 'special' : 'hit') });
    this.floaters.push({ x: sx, y: sy - 26, text: String(dmg), frames: 40, color: blocked ? '#9fb4c7' : (m.special ? '#ffe14d' : '#ffffff') });
    this.hitstop = m.hitstop;
    if (m.launch && !blocked) def.vy = -9, def.onGround = false;
    if (blocked) { def.state = 'blockstun'; def.stateFrame = 0; }
    else { def.state = 'hitstun'; def.stateFrame = 0; def.vx = att.facing * m.knockback * 0.7; }
    this.events.push({ type: blocked ? 'block' : 'hit', attacker: att.id, defender: def.id, damage: dmg, move: m.name });
    if (def.hp <= 0) this._ko(att, def);
  }

  _ko(winner, loser) {
    loser.state = 'ko'; loser.stateFrame = 0; loser.hp = 0;
    winner.state = 'win'; winner.stateFrame = 0;
    winner.roundsWon++;
    this.winner = winner;
    this.phase = PHASE.KO;
    this.koTimer = GAME.koSlowmoFrames;
    this.announce = 'K.O.';
    this.announceFrame = 120;
    this.events.push({ type: 'ko', winner: winner.id, loser: loser.id });
  }

  _timeUp() {
    const p1 = this.p1, p2 = this.p2;
    const winner = p1.hp === p2.hp ? null : (p1.hp > p2.hp ? p1 : p2);
    if (winner) { winner.roundsWon++; this.winner = winner; }
    this.phase = PHASE.KO; this.koTimer = 60;
    this.announce = winner ? 'TIME UP' : 'DRAW';
    this.announceFrame = 120;
    this.events.push({ type: 'timeup', winner: winner ? winner.id : null });
  }

  _tickKo() {
    this.koTimer--;
    if (this.koTimer <= 0) {
      if (this.winner && this.winner.roundsWon >= GAME.roundsToWin) {
        this.phase = PHASE.MATCH_END;
        this.announce = `${this.winner.def.name.toUpperCase()} WINS`;
        this.announceFrame = 9999;
        this.events.push({ type: 'match_end', winner: this.winner.id });
      } else if (this.winner) {
        this.round++;
        this.startRound();
      } else {
        this.round++;
        this.startRound();
      }
    }
  }

  _separate() {
    const min = (this.p1.width + this.p2.width) / 2 - 6;
    const d = this.p2.x - this.p1.x;
    if (Math.abs(d) < min) {
      const push = (min - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1);
      this.p1.x = Math.max(ARENA.leftBound, this.p1.x - push);
      this.p2.x = Math.min(ARENA.rightBound, this.p2.x + push);
    }
  }

  _tickFx() {
    for (const s of this.sparks) s.frames--;
    this.sparks = this.sparks.filter((s) => s.frames > 0);
    for (const f of this.floaters) { f.frames--; f.y -= 0.9; }
    this.floaters = this.floaters.filter((f) => f.frames > 0);
  }

  // Deterministic snapshot used by shot modes and the playtest.
  hud() {
    return {
      phase: this.phase, round: this.round,
      p1: { id: this.p1.id, hp: this.p1.hp, maxHp: this.p1.maxHp, meter: Math.floor(this.p1.meter), rounds: this.p1.roundsWon, state: this.p1.state },
      p2: { id: this.p2.id, hp: this.p2.hp, maxHp: this.p2.maxHp, meter: Math.floor(this.p2.meter), rounds: this.p2.roundsWon, state: this.p2.state },
      timer: Math.ceil(this.timer / 60),
      announce: this.announceFrame > 0 ? this.announce : '',
    };
  }
}

// Ember Fist — deterministic shot modes for screenshots.
// `?shot=select|fight|ko|title&seed=N` freezes one exact frame: same seed,
// same pixels, every run. The engine is stepped a fixed number of frames
// with a scripted input tape, so the frame never depends on wall time.

import { Engine } from './engine.js';
import { P1_KEYS, P2_KEYS } from './input.js';

// Scripted tapes: [frame, code, down] — pure function of the frame counter.
function tapeFor(shot) {
  if (shot === 'fight') {
    return [
      [10, 'KeyD', true], [40, 'KeyD', false], [45, 'KeyF', true], [46, 'KeyF', false],
      [55, 'ArrowLeft', true], [70, 'ArrowLeft', false], [75, 'KeyJ', true], [76, 'KeyJ', false],
      [90, 'KeyG', true], [91, 'KeyG', false], [110, 'KeyD', true], [125, 'KeyD', false],
      [130, 'KeyH', true], [131, 'KeyH', false],
    ];
  }
  if (shot === 'ko') {
    return [
      [10, 'KeyD', true], [60, 'KeyD', false], [65, 'KeyG', true], [66, 'KeyG', false],
      [90, 'KeyG', true], [91, 'KeyG', false], [115, 'KeyG', true], [116, 'KeyG', false],
      [140, 'KeyH', true], [141, 'KeyH', false],
    ];
  }
  return [];
}

// Build the exact frozen engine state for a shot.
export function buildShot(shot, seed = 1) {
  const p1 = shot === 'ko' ? 'BRAMBLE' : 'KARA';
  const p2 = shot === 'ko' ? 'VOLT' : 'TIDE';
  const engine = new Engine(p1, p2);
  engine.announce = ''; engine.announceFrame = 0;
  if (shot === 'title' || shot === 'select') return { engine, mode: shot };

  // Drive the engine with a fake Input so the tape is deterministic.
  const tape = tapeFor(shot);
  const input = { held: new Set(), pressed: new Set(),
    player(map) {
      const has = (l) => l.some((c) => this.held.has(c));
      const hit = (l) => l.some((c) => this.pressed.has(c));
      return { left: has(map.left), right: has(map.right), jump: hit(map.up), block: has(map.down),
        light: hit(map.light), heavy: hit(map.heavy), special: hit(map.special), throw: hit(map.throw), down: has(map.down) };
    },
    endFrame() { this.pressed.clear(); } };
  const frames = shot === 'ko' ? 400 : 150;
  for (let f = 0; f < frames; f++) {
    for (const [tf, code, down] of tape) {
      if (tf === f) { if (down) { if (!input.held.has(code)) input.pressed.add(code); input.held.add(code); } else input.held.delete(code); }
    }
    engine.step(input.player(P1_KEYS), input.player(P2_KEYS));
    input.endFrame();
    if (shot === 'ko' && engine.phase === 'ko' && engine.koTimer < 70) break;
  }
  if (shot === 'fight') {
    // Freeze mid-round with a visible spark + damage number + partial meters.
    engine.p1.hp = 64; engine.p2.hp = 71;
    engine.p1.meter = 62; engine.p2.meter = 48;
    engine.sparks.push({ x: engine.p2.x - 30, y: engine.p2.y - 90, frames: 8, kind: 'hit' });
    engine.floaters.push({ x: engine.p2.x - 30, y: engine.p2.y - 130, text: '11', frames: 30, color: '#ffffff' });
    engine.announce = ''; engine.announceFrame = 0;
  }
  if (shot === 'ko') {
    // Guarantee the KO frame: Bramble's heavy finishes Volt.
    engine.p2.hp = 0; engine.p2.state = 'ko';
    engine.p1.state = 'win'; engine.p1.roundsWon = 1;
    engine.phase = 'ko'; engine.koTimer = 75;
    engine.announce = 'K.O.'; engine.announceFrame = 90;
    engine.sparks.push({ x: engine.p2.x, y: engine.p2.y - 100, frames: 8, kind: 'special' });
    engine.floaters.push({ x: engine.p2.x, y: engine.p2.y - 150, text: '24', frames: 30, color: '#ffe14d' });
  }
  return { engine, mode: 'fight' };
}

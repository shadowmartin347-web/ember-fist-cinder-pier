// Ember Fist — Clash on Cinder Pier. Entry point: game loop, screens,
// pause / rematch, and the deterministic shot modes used for screenshots.

import { GAME } from './config.js';
import { Engine, PHASE } from './engine.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Renderer } from './render.js';
import { AudioFX } from './audio.js';
import { buildShot } from './shots.js';
import { FIGHTER_ORDER } from './fighters.js';

const canvas = document.getElementById('game');
canvas.width = GAME.width; canvas.height = GAME.height;
const ctx = canvas.getContext('2d');
const input = new Input();
input.attach(canvas);
const renderer = new Renderer(canvas);
const audio = new AudioFX();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

let screen = 'title';            // title | select | fight
let engine = new Engine('KARA', 'TIDE');
let paused = false;
let selP1 = 0, selP2 = 1;        // indices into FIGHTER_ORDER
let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function newMatch() {
  engine = new Engine(FIGHTER_ORDER[selP1], FIGHTER_ORDER[selP2]);
  screen = 'fight';
}

function draw() {
  ctx.clearRect(0, 0, GAME.width, GAME.height);
  if (screen === 'title') renderer.draw(engine, 'title');
  else if (screen === 'select') renderer.draw(engine, 'select');
  else {
    renderer.draw(engine, 'fight');
    if (paused) {
      ctx.fillStyle = 'rgba(15,8,25,0.6)'; ctx.fillRect(0, 0, GAME.width, GAME.height);
      ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      ctx.fillText('PAUSED', 640, 340);
      ctx.font = '20px sans-serif'; ctx.fillStyle = '#ffe9a8';
      ctx.fillText('P resume · R rematch · M menu', 640, 390);
    }
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(100, now - last); last = now;
  if (shot) return; // shot modes are frozen; no loop stepping.
  if (screen === 'title') {
    if (input.pressed.has('Enter') || input.mouse.clicked) { audio.unlock(); audio.select(); screen = 'select'; }
    input.endFrame(); draw(); return;
  }
  if (screen === 'select') {
    if (input.pressed.has('Digit1')) selP1 = 0;
    if (input.pressed.has('Digit2')) selP1 = 1;
    if (input.pressed.has('Digit3')) selP1 = 2;
    if (input.pressed.has('Digit4')) selP1 = 3;
    if (input.pressed.has('Digit7')) selP2 = 0;
    if (input.pressed.has('Digit8')) selP2 = 1;
    if (input.pressed.has('Digit9')) selP2 = 2;
    if (input.pressed.has('Digit0')) selP2 = 3;
    if (input.pressed.has('Enter')) { audio.select(); newMatch(); }
    if (input.mouse.clicked) {
      // Click a fighter card to pick for P1, double region for P2 is the same card.
      const x0 = (1280 - (270 * 4 + 20 * 3)) / 2;
      for (let i = 0; i < 4; i++) {
        const cx = x0 + i * 290;
        if (input.mouse.clickX >= cx && input.mouse.clickX <= cx + 270 && input.mouse.clickY >= 170 && input.mouse.clickY <= 590) {
          if (input.mouse.clickY < 380) selP1 = i; else selP2 = i;
        }
      }
    }
    input.endFrame(); draw(); return;
  }
  // Fight screen.
  if (input.pressed.has('KeyP')) paused = !paused;
  if (input.pressed.has('KeyR')) { newMatch(); paused = false; }
  if (input.pressed.has('KeyM')) { screen = 'title'; paused = false; }
  if (!paused) {
    while (acc >= STEP) {
      acc -= STEP;
      engine.step(input.player(P1_KEYS), input.player(P2_KEYS));
      for (const ev of engine.events) audio.playEvent(ev);
      engine.events.length = 0;
    }
  }
  input.endFrame();
  draw();
}

// Shot mode: render one frozen frame and stop.
if (shot) {
  const { engine: shotEngine, mode } = buildShot(shot, seed);
  engine = shotEngine;
  renderer.draw(engine, mode);
  document.title = `Ember Fist — shot ${shot}`;
  window.__emberFistShot = { shot, seed, hud: engine.hud() };
} else {
  document.title = 'Ember Fist — Clash on Cinder Pier';
  requestAnimationFrame(frame);
}

// Headless playtest hook: drive the live engine from CDP key events.
window.__emberFist = {
  engine: () => engine,
  screen: () => screen,
  input,
  newMatch,
  setFighters(a, b) { selP1 = FIGHTER_ORDER.indexOf(a); selP2 = FIGHTER_ORDER.indexOf(b); newMatch(); },
};

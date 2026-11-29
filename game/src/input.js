// Ember Fist — keyboard + mouse input. One keyboard, two players.
// P1: A/D move, W jump, S block, F light, G heavy, H special.
// P2: arrows move/jump/block, J light, K heavy, L special (numpad 1/2/3 also work).
// Mouse clicks drive the menus and character select.

export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'],
  light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'], throw: ['KeyT'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'],
  light: ['KeyJ', 'Numpad1'], heavy: ['KeyK', 'Numpad2'], special: ['KeyL', 'Numpad3'], throw: ['Semicolon'],
};

export class Input {
  constructor() {
    this.held = new Set();      // codes currently down
    this.pressed = new Set();   // codes pressed since last poll (edge)
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this._onKeyDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.held.has(e.code)) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this._onKeyUp = (e) => { this.held.delete(e.code); };
    this._onMouse = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top;
    };
    this._onClick = (e) => {
      const r = e.target.getBoundingClientRect();
      this.mouse.clickX = e.clientX - r.left; this.mouse.clickY = e.clientY - r.top;
      this.mouse.clicked = true;
    };
  }
  attach(el) {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    el.addEventListener('mousemove', this._onMouse);
    el.addEventListener('click', this._onClick);
  }
  // Read one player's intent for this frame. Returns fresh edges + holds.
  player(map) {
    const has = (list) => list.some((c) => this.held.has(c));
    const hit = (list) => list.some((c) => this.pressed.has(c));
    return {
      left: has(map.left), right: has(map.right),
      jump: hit(map.up), block: has(map.down),
      light: hit(map.light), heavy: hit(map.heavy),
      special: hit(map.special), throw: hit(map.throw),
      down: has(map.down),
    };
  }
  // Feed a synthetic action (used by the headless playtest + shot modes).
  feed(code, down = true) {
    if (down) { if (!this.held.has(code)) this.pressed.add(code); this.held.add(code); }
    else this.held.delete(code);
  }
  clickAt(x, y) { this.mouse.clickX = x; this.mouse.clickY = y; this.mouse.clicked = true; }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}

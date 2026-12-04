const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const BOOST = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false, clicked: false };
  let pendingRestart = false;
  let pendingScan = false;

  window.addEventListener('keydown', (e) => {
    if (LEFT.has(e.code) || RIGHT.has(e.code) || UP.has(e.code) || DOWN.has(e.code) || BOOST.has(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    }
    if ((e.code === 'Enter' || e.code === 'KeyR') && !e.repeat) {
      pendingRestart = true;
      e.preventDefault();
    }
    if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) {
      pendingScan = true;
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    mouse.active = true;
  }

  canvas.addEventListener('pointermove', updateMouse);
  canvas.addEventListener('pointerdown', (e) => {
    updateMouse(e);
    mouse.down = true;
    mouse.clicked = true;
    pendingScan = true;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  function axis(negSet, posSet) {
    let v = 0;
    for (const k of negSet) if (keys.has(k)) v -= 1;
    for (const k of posSet) if (keys.has(k)) v += 1;
    return v;
  }

  return {
    moveX() { return axis(LEFT, RIGHT); },
    moveY() { return axis(UP, DOWN); },
    boost() {
      for (const k of BOOST) if (keys.has(k)) return true;
      return false;
    },
    mouse,
    takeRestart() {
      const r = pendingRestart;
      pendingRestart = false;
      return r;
    },
    takeScan() {
      const s = pendingScan;
      pendingScan = false;
      return s;
    },
  };
}

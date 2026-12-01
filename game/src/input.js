// Keyboard + pointer input. Arrow keys / A D steer, P pauses, M mutes,
// Enter / Space / click starts and restarts. The pointer steers the ship
// toward its x while held down, so the game is playable with a mouse too.

export function makeInput(canvas) {
  const keys = new Set();
  let pointerX = null;
  let pointerDown = false;
  const pressed = new Set();

  function code(e) {
    return e.code || e.key;
  }

  window.addEventListener('keydown', (e) => {
    const c = code(e);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(c)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(c);
    keys.add(c);
  });
  window.addEventListener('keyup', (e) => keys.delete(code(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    pointerDown = false;
  });

  function setPointer(e) {
    const r = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * canvas.width;
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointerDown = true;
    setPointer(e);
    pressed.add('Pointer');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointerDown) setPointer(e);
  });
  window.addEventListener('pointerup', () => {
    pointerDown = false;
    pointerX = null;
  });

  return {
    left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
    right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
    // One-shot: true once per physical press, then consumed.
    wasPressed(name) {
      if (pressed.has(name)) {
        pressed.delete(name);
        return true;
      }
      return false;
    },
    confirmPressed() {
      return this.wasPressed('Enter') || this.wasPressed('Space') || this.wasPressed('Pointer');
    },
    pausePressed() { return this.wasPressed('KeyP'); },
    mutePressed() { return this.wasPressed('KeyM'); },
    pointerTarget() {
      return pointerDown ? pointerX : null;
    },
  };
}

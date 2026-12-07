// input.js — keyboard + mouse untuk game.
// WASD/panah gerak, Spasi/J operan, K/L tembak, Shift sprint,
// Tab/Q ganti pemain, klik mouse operan ke arah klik, P/Esc jeda, M bisu.
export const keys = new Set();
export const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    keys.add(k);
    if (k === ' ') keys.add('space');
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if (k === ' ') keys.delete('space');
  });
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clickX = ((e.clientX - r.left) / r.width) * 1280;
    mouse.clickY = ((e.clientY - r.top) / r.height) * 720;
    mouse.clicked = true;
  });
}

// Sekali tekan: true hanya pada frame pertama tombol ditekan.
const pressed = new Set();
export function justPressed(k) {
  const down = keys.has(k);
  const was = pressed.has(k);
  if (down && !was) { pressed.add(k); return true; }
  if (!down) pressed.delete(k);
  return false;
}

// Konsumsi klik mouse yang sudah dibaca (agar satu klik = satu operan).
export function consumeClick() {
  if (!mouse.clicked) return null;
  mouse.clicked = false;
  return { x: mouse.clickX, y: mouse.clickY };
}

// Arah dari tombol panah/WASD saat ini (untuk membidik tembakan).
export function aimDirection() {
  let dx = 0;
  let dy = 0;
  if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
  if (keys.has('arrowright') || keys.has('d')) dx += 1;
  if (keys.has('arrowup') || keys.has('w')) dy -= 1;
  if (keys.has('arrowdown') || keys.has('s')) dy += 1;
  return { dx, dy };
}

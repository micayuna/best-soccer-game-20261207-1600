// players.js — gerak pemain, ganti pemain aktif, stamina sprint,
// tekel (curi bola atau pelanggaran bila dari belakang).
import { PITCH } from './pitch.js';
import { TEAMS, keeperOf } from './teams.js';
import { commitFoul } from './match.js';
import { drawAthletes } from './athletes.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Gerakkan pemain aktif (tim kandang) sesuai tombol arah.
// Sprint (Shift) lebih cepat tapi menguras stamina; stamina pulih saat jalan biasa.
export function moveActivePlayer(G, keys, dt) {
  const p = G.players[G.active];
  if (!p || p.off || G.mode !== 'kickoff' || G.freeze > 0) return;
  let dx = 0;
  let dy = 0;
  if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
  if (keys.has('arrowright') || keys.has('d')) dx += 1;
  if (keys.has('arrowup') || keys.has('w')) dy -= 1;
  if (keys.has('arrowdown') || keys.has('s')) dy += 1;
  if (dx === 0 && dy === 0) {
    p.stam = Math.min(100, p.stam + 0.35 * dt * 60);
    p.vx *= 0.7; p.vy *= 0.7;
    return;
  }
  const len = Math.hypot(dx, dy);
  dx /= len; dy /= len;
  const wantSprint = keys.has('shift') && p.stam > 8;
  const sp = p.spd * (wantSprint ? 1.45 : 1) * dt * 60;
  p.vx = dx * sp;
  p.vy = dy * sp;
  p.x = clamp(p.x + p.vx, PITCH.x0 + 12, PITCH.x1 - 12);
  p.y = clamp(p.y + p.vy, PITCH.y0 + 12, PITCH.y1 - 12);
  if (wantSprint) p.stam = Math.max(0, p.stam - 0.55 * dt * 60);
  else p.stam = Math.min(100, p.stam + 0.2 * dt * 60);
}

// Ganti pemain aktif ke pemain lapangan kandang terdekat dari bola.
export function switchPlayer(G) {
  let best = null;
  let bd = Infinity;
  for (let i = 0; i < 6; i++) {
    const p = G.players[i];
    if (p.role === 'GK' || p.off) continue;
    const d = (p.x - G.ball.x) ** 2 + (p.y - G.ball.y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  if (best !== null) G.active = best;
}

// Pemain yang dikontrol AI bergerak menuju titik target dengan kecepatan peran.
export function moveToward(G, p, tx, ty, mult, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const sp = p.spd * (mult || 1) * dt * 60;
  p.vx = (dx / d) * sp;
  p.vy = (dy / d) * sp;
  p.x = clamp(p.x + p.vx, PITCH.x0 + 12, PITCH.x1 - 12);
  p.y = clamp(p.y + p.vy, PITCH.y0 + 12, PITCH.y1 - 12);
  p.stam = Math.min(100, p.stam + 0.2 * dt * 60);
}

// Tekel: bertahan yang sprint menabrak pembawa bola.
// Dari depan/samping = bola direbut; dari belakang = pelanggaran.
export function tryTackle(G, def, carrier) {
  if (!carrier || def.team === carrier.team) return;
  if (def.tackleCd > 0) return;
  const dx = carrier.x - def.x;
  const dy = carrier.y - def.y;
  const d = Math.hypot(dx, dy);
  if (d > 16) return;
  def.tackleCd = 0.6;
  const cvx = carrier.vx;
  const cvy = carrier.vy;
  const cmag = Math.hypot(cvx, cvy);
  let fromBehind = false;
  if (cmag > 0.5) {
    const dot = ((dx / d) * cvx + (dy / d) * cvy) / cmag;
    fromBehind = dot > 0.45; // bertahan datang dari arah gerak pembawa bola
  }
  if (fromBehind) {
    commitFoul(G, def, carrier);
  } else {
    // Bola lepas ke depan.
    G.ball.owner = null;
    G.ball.vx = dx * 0.12 + (Math.random() - 0.5) * 2;
    G.ball.vy = dy * 0.12 + (Math.random() - 0.5) * 2;
    G.ball.lastTeam = def.team;
  }
}

// Turunkan semua cooldown tekel tiap frame.
// stealT TIDAK dikurangi di sini: aiDefend menambahkannya tiap frame saat
// bertahan menempel pembawa bola, dan meresetnya saat menjauh. Bila dikurangi
// tiap frame juga, stealT tidak pernah mencapai 0,35 sehingga tekel AI
// tidak pernah terjadi dan penguasaan bola jadi timpang (99%-1%).
export function tickCooldowns(G, dt) {
  for (const p of G.players) {
    if (p.tackleCd > 0) p.tackleCd -= dt;
  }
}

// Gambar semua pemain: lingkaran kostum, ring trim, nomor punggung.
// Pemain aktif diberi ring putih + panah; kiper bergaris kuning.
export function drawPlayers(...__a) { try { if (drawAthletes(__a[0], __a[1], __a[2])) return; } catch (e) {} return __drawPlayersOrig(...__a); }
function __drawPlayersOrig(ctx, G) {
  for (let i = 0; i < G.players.length; i++) {
    const p = G.players[i];
    if (p.off) continue;
    const t = TEAMS[p.team];
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 13, 5, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = t.trim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (p.role === 'GK') {
      ctx.strokeStyle = '#FFD21F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 16, 0, 6.29);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    if (p.card === 'Y' || p.card === 'R') {
      ctx.fillStyle = p.card === 'Y' ? '#FFD21F' : '#E11D2E';
      ctx.fillRect(p.x + 9, p.y - 16, 6, 9);
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 9, p.y - 16, 6, 9);
    }
    if (i === G.active && G.mode === 'kickoff') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, 6.29);
      ctx.stroke();
      ctx.fillStyle = '#FFD21F';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x - 6, p.y - 20);
      ctx.lineTo(p.x + 6, p.y - 20);
      ctx.closePath();
      ctx.fill();
    }
  }
}

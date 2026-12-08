// ball.js — fisika bola: gesekan, pantul tiang, bola melambung,
// deteksi gol, operan yang mengalir ke penerima.
import { PITCH } from './pitch.js';
import { goalScored, addLog } from './match.js';
import { drawBallV2 } from './athletes.js';

export function makeBall() {
  return { x: PITCH.cx, y: PITCH.cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTeam: 0, target: null, power: 0 };
}

export function updateBall(G, dt) {
  const b = G.ball;
  const p = PITCH;
  if (b.owner) {
    // Bola menempel di kaki pemilik, sedikit di depan arah geraknya.
    const o = b.owner;
    b.x = o.x + (o.vx !== 0 || o.vy !== 0 ? o.vx * 4 : 10 * (o.team === 0 ? 1 : -1));
    b.y = o.y + (o.vx !== 0 || o.vy !== 0 ? o.vy * 4 : 0);
    b.z = 0;
    b.vx = 0; b.vy = 0; b.vz = 0;
    // Jangan nol-kan power saat charge tembakan sedang berjalan.
    if (!G.shotCharge) b.power = 0;
    return;
  }
  // Bola lepas: bar SHOT POWER memudar setelah tembakan.
  if (b.power) b.power = Math.max(0, b.power - dt * 1.2);
  const f = dt * 60;
  b.x += b.vx * f;
  b.y += b.vy * f;
  b.z += b.vz * f;
  if (b.z > 0) b.vz -= 0.32 * f;
  if (b.z <= 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.45 : 0; b.cross = null; }
  b.vx *= Math.pow(0.988, f);
  b.vy *= Math.pow(0.988, f);
  if (Math.abs(b.vx) < 0.05) b.vx = 0;
  if (Math.abs(b.vy) < 0.05) b.vy = 0;
  // Pantul tiang gawang kiri / kanan.
  for (const gx of [p.x0, p.x1]) {
    for (const gy of [p.goalTop, p.goalBot]) {
      const dx = b.x - gx;
      const dy = b.y - gy;
      if (dx * dx + dy * dy < 100 && b.z < 30) {
        b.vx = -b.vx * 0.6;
        b.vy = -b.vy * 0.6 + (dy > 0 ? 1 : -1);
        b.x = gx + (dx > 0 ? 11 : -11);
      }
    }
  }
  // Gol: melewati garis gawang di dalam mulut, di bawah mistar.
  if (b.x < p.x0 && b.y > p.goalTop && b.y < p.goalBot && b.z < 42) goalScored(G, 1);
  else if (b.x > p.x1 && b.y > p.goalTop && b.y < p.goalBot && b.z < 42) goalScored(G, 0);
  // Operan sampai ke penerima.
  if (b.target && !b.target.off) {
    const t = b.target;
    const dx = t.x - b.x;
    const dy = t.y - b.y;
    if (dx * dx + dy * dy < 20 * 20) {
      b.owner = t;
      b.target = null;
      b.lastTeam = t.team;
    }
  }
  // Sundulan: bola silang yang melambung dan menurun disambut rekan setim
  // di dekat titik pendaratan — ke gawang bila dekat, atau dikuasai.
  if (b.cross && !b.owner && b.z > 15 && b.vz < 0) {
    const ct = b.cross.team;
    let best = null;
    let bd = Infinity;
    for (const pl of G.players) {
      if (pl.team !== ct || pl.off || pl.role === 'GK') continue;
      const d = (pl.x - b.x) ** 2 + (pl.y - b.y) ** 2;
      if (d < bd) { bd = d; best = pl; }
    }
    if (best && bd < 32 * 32) {
      const gx = ct === 0 ? p.x1 : p.x0;
      const distGoal = Math.abs(gx - b.x);
      G.headers[ct]++;
      b.cross = null;
      if (distGoal < 230 && Math.abs(b.y - PITCH.cy) < 160) {
        shootBall(G, best, PITCH.cy + (Math.random() * 70 - 35), 0.8);
        addLog(G, `${best.name} menyundul bola ke gawang!`);
      } else {
        b.owner = best;
        b.target = null;
        b.lastTeam = best.team;
        addLog(G, `${best.name} menyundul umpan silang!`);
      }
    }
  }
  // Bola lepas yang sudah melambat bisa direbut pemain terdekat
  // (tekel, selamatan kiper, atau bola muntah) — termasuk intersep operan lambat.
  if (!b.owner && Math.hypot(b.vx, b.vy) < 4) {
    let best = null;
    let bd = Infinity;
    for (const p of G.players) {
      if (p.off) continue;
      const d = (p.x - b.x) ** 2 + (p.y - b.y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    if (best && bd < 18 * 18) {
      b.owner = best;
      b.target = null;
      b.lastTeam = best.team;
    }
  }
}

// Tembakan ke gawang lawan: cepat, melambung, dan tercatat sebagai tembakan.
// powerMul 0..1 dari charge tembakan (default 0,75 = seperti v1).
export function shootBall(G, shooter, aimY, powerMul) {
  const b = G.ball;
  const p = PITCH;
  const gx = shooter.team === 0 ? p.x1 : p.x0;
  const gy = aimY !== undefined ? aimY : p.cy + (Math.random() * 60 - 30);
  const dx = gx - b.x;
  const dy = gy - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const pm = powerMul === undefined ? 0.75 : powerMul;
  const power = (10.5 + Math.min(2.5, Math.hypot(b.x - shooter.x, b.y - shooter.y) / 80)) * (0.85 + 0.3 * pm);
  b.vx = (dx / d) * power;
  b.vy = (dy / d) * power;
  b.vz = 3.6; // tembakan melambung
  b.power = pm; // bar SHOT POWER tampil sesaat di atas bola yang melayang
  b.owner = null;
  b.target = null;
  b.lastTeam = shooter.team;
  G.shots[shooter.team]++;
  // Kecepatan tembakan + xG (jarak & sudut ke gawang, rumus tetap).
  const dist = Math.hypot(gx - shooter.x, gy - shooter.y);
  const ang = Math.abs(gy - PITCH.cy);
  const xg = Math.max(0.01, Math.min(0.95, 0.62 * Math.exp(-dist / 300) * (1 - Math.min(1, ang / 320) * 0.45)));
  G.xg[shooter.team] = (G.xg[shooter.team] || 0) + xg;
  G.lastShot = { team: shooter.team, kmh: Math.round(62 + pm * 68), xg, t: 2.5 };
  const onLine = gy > p.goalTop && gy < p.goalBot;
  if (onLine) G.shotOnTargetPending = shooter.team;
}

// Umpan silang: bola melambung ke rekan paling maju di kotak penalti
// lawan; rekan itu menyundul saat bola menurun di dekatnya.
export function crossBall(G, passer) {
  const b = G.ball;
  const p = PITCH;
  const dir = passer.team === 0 ? 1 : -1;
  let mate = null;
  let bs = -Infinity;
  for (const q of G.players) {
    if (q.team !== passer.team || q === passer || q.off || q.role === 'GK') continue;
    const fwd = (q.x - passer.x) * dir;
    if (fwd > bs) { bs = fwd; mate = q; }
  }
  if (!mate) return false;
  const tx = Math.max(p.x0 + 40, Math.min(p.x1 - 40, mate.x + dir * 15));
  const ty = Math.max(p.y0 + 40, Math.min(p.y1 - 40, mate.y));
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const vz = 5 + d / 120; // makin jauh makin tinggi & lama melayang
  const flight = (2 * vz) / 0.32; // frame sampai mendarat
  const speed = Math.min(9, d / flight);
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = vz;
  b.owner = null;
  b.target = null;
  b.lastTeam = passer.team;
  b.cross = { tx, ty, team: passer.team, x0: b.x, y0: b.y };
  G.crosses[passer.team]++;
  return true;
}

// Operan ke rekan setim: bola mengalir, penerima ditandai sebagai target.
export function passBall(G, passer, receiver) {
  const b = G.ball;
  if (!receiver || receiver.off) return false;
  const dx = receiver.x - b.x;
  const dy = receiver.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = Math.min(9, 4.5 + d / 55);
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = 0;
  b.owner = null;
  b.target = receiver;
  b.lastTeam = passer.team;
  return true;
}

// Operan ke arah titik (klik mouse): cari rekan terdekat dari arah itu.
export function passToward(G, passer, tx, ty) {
  let best = null;
  let bd = Infinity;
  for (const p of G.players) {
    if (p.team !== passer.team || p === passer || p.off) continue;
    const d = (p.x - tx) ** 2 + (p.y - ty) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return passBall(G, passer, best);
}

// Gambar bola: bayangan di rumput + bola putih dengan panel hitam,
// naik setinggi z agar tembakan yang melambung terbaca.
export function drawBall(...__a) { try { if (drawBallV2(__a[0], __a[1])) return; } catch (e) {} return __drawBallOrig(...__a); }
function __drawBallOrig(ctx, b) {
  const p = PITCH;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, 9 - Math.min(4, b.z * 0.1), 4, 0, 0, 6.29);
  ctx.fill();
  const by = b.y - b.z;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(b.x, by, 8, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(b.x - 2, by - 2, 2.5, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 3, by + 2, 2, 0, 6.29);
  ctx.fill();
}

// Bola kembali ke tengah untuk kick-off; tim yang kebobolan memulai.
export function resetBallForKickoff(G, concedingTeam) {
  const b = G.ball;
  b.x = PITCH.cx; b.y = PITCH.cy;
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  b.target = null;
  b.cross = null;
  const fw = G.players.find((pl) => pl.team === concedingTeam && pl.role === 'FW' && !pl.off);
  b.owner = fw || null;
  b.lastTeam = concedingTeam;
}

// ai.js — kecerdasan lawan dan rekan setim:
// menyerang membangun serangan, bertahan pressing, rekan lari ke ruang kosong.
import { PITCH } from './pitch.js';
import { keeperOf, nearestOutfield } from './teams.js';
import { moveToward, tryTackle } from './players.js';
import { shootBall, passBall } from './ball.js';

// Siapa yang dikontrol AI: semua pemain tamu + pemain kandang selain yang aktif.
// Dalam mode demo, kedua tim dikontrol AI.
function isAiControlled(G, p) {
  if (G.demo) return true;
  if (p.team === 1) return true;
  return G.players.indexOf(p) !== G.active;
}

export function runAI(G, dt) {
  const b = G.ball;
  for (const p of G.players) {
    if (p.off || p.role === 'GK') continue;
    if (!isAiControlled(G, p)) continue;
    if (b.owner === p) aiWithBall(G, p, dt);
    else if (b.owner && b.owner.team === p.team) aiSupport(G, p, dt);
    else aiDefend(G, p, dt);
  }
}

// Pembawa bola AI: giring ke gawang, oper saat ditekan, tembak saat dekat.
function aiWithBall(G, p, dt) {
  const b = G.ball;
  const goalX = p.team === 0 ? PITCH.x1 : PITCH.x0;
  const distGoal = Math.abs(goalX - b.x);
  const press = nearestOpponent(G, p);
  const pressD = press ? Math.hypot(press.x - b.x, press.y - b.y) : 999;
  if (distGoal < 270 && Math.abs(b.y - PITCH.cy) < 170) {
    if (Math.random() < dt * 1.6) {
      shootBall(G, p, PITCH.cy + (Math.random() * 90 - 45));
      return;
    }
  }
  if (pressD < 55 && Math.random() < dt * 2.2) {
    const mate = openMate(G, p);
    if (mate) { passBall(G, p, mate); return; }
  }
  // Giring: maju ke gawang sambil sedikit menyamping mengikuti ruang.
  const tx = goalX + (p.team === 0 ? -60 : 60);
  const ty = PITCH.cy + Math.sin(G.t * 0.7 + p.num) * 60;
  moveToward(G, p, tx, ty, 1.0, dt);
}

// Rekan setim tanpa bola: lari ke ruang kosong di depan pembawa bola.
function aiSupport(G, p, dt) {
  const b = G.ball;
  const dir = p.team === 0 ? 1 : -1;
  const tx = Math.max(PITCH.x0 + 40, Math.min(PITCH.x1 - 40, p.hx + dir * 130 + (b.x - PITCH.cx) * 0.25));
  const ty = Math.max(PITCH.y0 + 40, Math.min(PITCH.y1 - 40, p.hy + (b.y - PITCH.cy) * 0.3));
  moveToward(G, p, tx, ty, 0.9, dt);
}

// Bertahan: pemain terdekat pressing bola, sisanya mundur ke antara bola dan gawang.
function aiDefend(G, p, dt) {
  const b = G.ball;
  const ownGoalX = p.team === 0 ? PITCH.x0 : PITCH.x1;
  const nearest = nearestOutfield(G.players, p.team, b.x, b.y);
  if (nearest === p) {
    moveToward(G, p, b.x, b.y, 1.08, dt);
    if (b.owner) {
      const d = Math.hypot(p.x - b.owner.x, p.y - b.owner.y);
      if (d < 17) {
        p.stealT += dt;
        if (p.stealT > 0.35) {
          p.stealT = 0;
          tryTackle(G, p, b.owner);
        }
      } else p.stealT = 0;
    }
    return;
  }
  // Posisi bertahan: di antara bola dan gawang sendiri, dekat formasi awal.
  const tx = p.hx * 0.55 + b.x * 0.30 + ownGoalX * 0.15;
  const ty = p.hy * 0.55 + b.y * 0.45;
  moveToward(G, p, tx, ty, 0.95, dt);
}

// Lawan terdekat dari satu pemain.
function nearestOpponent(G, p) {
  let best = null;
  let bd = Infinity;
  for (const q of G.players) {
    if (q.team === p.team || q.off) continue;
    const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

// Rekan paling terbuka: paling jauh dari lawan terdekatnya.
function openMate(G, p) {
  let best = null;
  let bs = -Infinity;
  for (const q of G.players) {
    if (q.team !== p.team || q === p || q.off) continue;
    const opp = nearestOpponent(G, q);
    const d = opp ? Math.hypot(opp.x - q.x, opp.y - q.y) : 300;
    const forward = (q.x - p.x) * (p.team === 0 ? 1 : -1);
    const score = d + forward * 0.4;
    if (score > bs) { bs = score; best = q; }
  }
  return best;
}

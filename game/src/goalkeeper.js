// goalkeeper.js — kiper dengan state yang terbaca di HUD:
// HOLD_LINE (jaga garis), RUSH_OUT (keluar saat bola lepas dekat gawang),
// SAVE_DIVE (menyelam saat tembakan mengarah ke gawang),
// DISTRIBUTE (bagi bola setelah menangkap).
import { PITCH } from './pitch.js';
import { keeperOf } from './teams.js';
import { moveToward } from './players.js';
import { passBall } from './ball.js';
import { addLog } from './match.js';
import { difficultySettings } from './tournament.js';

export function updateKeeper(G, team, dt) {
  const k = keeperOf(G.players, team);
  if (!k || k.off) return;
  const b = G.ball;
  const goalX = team === 0 ? PITCH.x0 : PITCH.x1;
  const state = G.keep[team];
  const distBall = Math.hypot(b.x - goalX, b.y - PITCH.cy);
  // Kesulitan hanya memperkuat kiper lawan (tim 1); kiper kandang tetap v1.
  const kf = team === 1 ? difficultySettings(G.difficulty || 'pro').keeper : 1;
  const ballComing = b.owner === null && ((team === 0 && b.vx < -3) || (team === 1 && b.vx > 3));
  if (state === 'HOLD_LINE') {
    // Ikuti garis gawang, sejajar posisi bola (tapi tetap dekat gawang).
    const ty = PITCH.cy + (b.y - PITCH.cy) * 0.35;
    moveToward(G, k, goalX + (team === 0 ? 14 : -14), ty, 1.0 * kf, dt);
    if (ballComing && distBall < 330) {
      G.keep[team] = 'SAVE_DIVE';
      k.diveT = 0;
    } else if (!b.owner && distBall < 150) {
      G.keep[team] = 'RUSH_OUT';
    } else if (b.owner === k) {
      G.keep[team] = 'DISTRIBUTE';
      k.distT = 0;
    }
  } else if (state === 'RUSH_OUT') {
    moveToward(G, k, b.x, b.y, 1.15 * kf, dt);
    if (b.owner === k || distBall > 200 || b.owner) G.keep[team] = 'HOLD_LINE';
  } else if (state === 'SAVE_DIVE') {
    k.diveT = (k.diveT || 0) + dt;
    // Menyelam ke titik potong lintasan bola dengan garis gawang:
    // perkirakan di mana bola akan tiba (yHit) lalu kejar titik itu.
    const tHit = Math.abs(b.vx) > 0.1 ? (goalX - b.x) / b.vx : 0;
    const yHit = b.y + b.vy * Math.max(0, tHit);
    moveToward(G, k, goalX + (team === 0 ? 10 : -10), Math.max(PITCH.goalTop + 8, Math.min(PITCH.goalBot - 8, yHit)), 1.6 * kf, dt);
    const d = Math.hypot(k.x - b.x, k.y - b.y);
    if (d < 26 && b.z < 40) {
      // Penyelamatan! Bola dibelokkan ke samping.
      G.ball.vx = -G.ball.vx * 0.45;
      G.ball.vy = (Math.random() - 0.5) * 7;
      G.ball.vz = 2;
      G.ball.lastTeam = team;
      G.keep[team] = 'HOLD_LINE';
      addLog(G, `Penyelamatan gemilang ${k.name}!`);
      k.saves = (k.saves || 0) + 1;
      if (G.shotOnTargetPending !== undefined && G.shotOnTargetPending !== null) {
        G.onTarget[1 - team]++;
        G.shotOnTargetPending = null;
      }
      if (G.onGoalSave) G.onGoalSave(G, team);
    } else if (k.diveT > 0.9 || !ballComing) {
      G.keep[team] = 'HOLD_LINE';
    }
  } else if (state === 'DISTRIBUTE') {
    k.distT = (k.distT || 0) + dt;
    if (k.distT > 0.8) {
      // Bagi bola ke bek terdekat.
      let mate = null;
      let bd = Infinity;
      for (const q of G.players) {
        if (q.team !== team || q.role === 'GK' || q.off) continue;
        const d = (q.x - k.x) ** 2 + (q.y - k.y) ** 2;
        if (d < bd) { bd = d; mate = q; }
      }
      if (mate) passBall(G, k, mate);
      G.keep[team] = 'HOLD_LINE';
    }
  }
}

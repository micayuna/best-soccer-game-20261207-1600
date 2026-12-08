// athletes.js — gambar pemain sebagai atlet kecil beneran (baju + celana +
// kaki + kepala) dan bola v2 (lebih besar, pola, bayangan, jejak).
// Semua akses data dibuat defensif: kalau bentuk data tak dikenal,
// fungsi mengembalikan false supaya gambar lama yang dipakai.
import { TEAMS } from './teams.js';
const SKIN = '#E8B88A';
const HAIR = '#1F2937';
function teamColor(p) {
  if (p.color) return p.color;
  if (p.kit) return p.kit;
  try {
    const t = TEAMS[p.team];
    if (t) return t.color || t.kit || t.primary || t.main;
  } catch (e) {}
  return p.team === 1 ? '#1D4ED8' : '#E11D2E';
}
function resolvePlayers(players) {
  if (Array.isArray(players)) return players;
  if (players && Array.isArray(players.players)) return players.players;
  if (players && Array.isArray(players.list)) return players.list;
  return null;
}
function resolveActive(players, active) {
  if (active && typeof active === 'object' && typeof active.x === 'number') return active;
  if (typeof active === 'number' && players[active]) return players[active];
  for (const p of players) if (p.active || p.hasBall || p.isActive) return p;
  return null;
}
function drawAthlete(ctx, p, isActive, now) {
  const x = p.x, y = p.y;
  const num = (p.num !== undefined ? p.num : p.number);
  const keeper = p.role === 'keeper' || p.isKeeper || p.keeper || num === 1;
  const shirt = keeper ? '#FFD400' : teamColor(p);
  const shorts = keeper ? '#111111' : '#FFFFFF';
  const speed = Math.hypot(p.vx || 0, p.vy || 0);
  const run = speed > 12 ? Math.sin(now * 0.014 + (num || 0) * 1.7) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y + 15, 11, 4, 0, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x - 4 + run * 5, y + 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 6); ctx.lineTo(x + 4 - run * 5, y + 14); ctx.stroke();
  ctx.fillStyle = shorts; ctx.fillRect(x - 7, y + 1, 14, 7);
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.arc(x, y - 3, 11, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y - 3, 11, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = SKIN; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x - 11, y - 4); ctx.lineTo(x - 15, y + 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11, y - 4); ctx.lineTo(x + 15, y + 3); ctx.stroke();
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(x, y - 13, 5.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = HAIR;
  ctx.beginPath(); ctx.arc(x, y - 15, 5.5, 3.4, 6.0); ctx.fill();
  if (num !== undefined) {
    ctx.fillStyle = keeper ? '#111111' : '#FFFFFF';
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), x, y - 3);
  }
  if (isActive) {
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 3, 17, 0, 6.2832); ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x - 6, y - 38); ctx.lineTo(x + 6, y - 38); ctx.closePath(); ctx.fill();
    const label = (p.name ? p.name + ' ' : '') + '#' + num;
    ctx.font = 'bold 11px sans-serif';
    const w = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(x - w / 2, y - 52, w, 15);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, x, y - 44);
  }
}
export function drawAthletes(ctx, players, active) {
  const list = resolvePlayers(players);
  if (!list || !ctx || typeof ctx.arc !== 'function') return false;
  const act = resolveActive(list, active);
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  for (const p of list) {
    if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') continue;
    drawAthlete(ctx, p, p === act, now);
  }
  return true;
}
const trail = [];
function targetOf(ball) {
  if (!ball) return null;
  const t = ball.target || ball.passTarget || ball.receiver || ball.passTo;
  if (t && typeof t.x === 'number' && typeof t.y === 'number') return t;
  return null;
}
export function drawBallV2(ctx, ball) {
  if (!ball || typeof ball.x !== 'number' || typeof ball.y !== 'number') return false;
  if (!ctx || typeof ctx.arc !== 'function') return false;
  const z = ball.z || ball.h || ball.height || 0;
  const bx = ball.x, by = ball.y - z;
  if (trail.length && Math.hypot(bx - trail[trail.length - 1].x, by - trail[trail.length - 1].y) > 60) trail.length = 0;
  trail.push({ x: bx, y: by });
  if (trail.length > 8) trail.shift();
  for (let i = 0; i < trail.length - 1; i++) {
    const a = (i + 1) / trail.length * 0.35;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 2 + i * 0.4, 0, 6.2832); ctx.fill();
  }
  const tgt = targetOf(ball);
  if (tgt) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tgt.x, tgt.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(251,191,36,0.9)';
    ctx.beginPath(); ctx.arc(tgt.x, tgt.y, 9, 0, 6.2832); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 5, 7, 3, 0, 0, 6.2832); ctx.fill();
  const r = 7 * (1 + z * 0.02);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(bx, by, r, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(bx, by, r, 0, 6.2832); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(bx - 4.4, by - 3.4, 1.8, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + 4.4, by - 3.4, 1.8, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(bx, by + 4.6, 1.8, 0, 6.2832); ctx.fill();
  const power = ball.power !== undefined ? ball.power : ball.charge;
  if (typeof power === 'number' && power > 0.03) {
    const w = 44, px = bx - w / 2, py = by - 24;
    ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(px - 1, py - 1, w + 2, 9);
    ctx.fillStyle = power < 0.5 ? '#22C55E' : power < 0.8 ? '#F59E0B' : '#EF4444';
    ctx.fillRect(px, py, w * Math.min(1, power), 7);
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SHOT POWER', bx, py - 7);
  }
  return true;
}

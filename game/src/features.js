// features.js — fitur v4: radar mini-map, pill kecepatan tembakan + xG,
// garis lintasan umpan silang, kartu pemain aktif.
import { PITCH } from './pitch.js';
import { TEAMS } from './teams.js';

// Radar mini-map kanan bawah (di atas papan iklan/tribun): titik pemain
// Garuda merah, Singa biru, kiper kuning, wasit hitam, bola putih besar.
export function drawRadar(ctx, G) {
  const x0 = 1118, y0 = 630, w = 148, h = 86;
  ctx.fillStyle = 'rgba(10,16,32,0.88)';
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = '#FFD21F';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, w, h);
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 11px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('RADAR', x0 + 8, y0 + 10);
  const mx = x0 + 8, my = y0 + 20, mw = w - 16, mh = h - 28;
  const sx = mw / (PITCH.x1 - PITCH.x0);
  const sy = mh / (PITCH.y1 - PITCH.y0);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, mw, mh);
  ctx.beginPath();
  ctx.moveTo(mx + mw / 2, my);
  ctx.lineTo(mx + mw / 2, my + mh);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx + mw / 2, my + mh / 2, 7, 0, 6.29);
  ctx.stroke();
  const px = (x) => mx + (x - PITCH.x0) * sx;
  const py = (y) => my + (y - PITCH.y0) * sy;
  for (const p of G.players) {
    if (p.off) continue;
    ctx.fillStyle = p.role === 'GK' ? '#FFD21F' : (p.team === 0 ? '#E11D2E' : '#1D4ED8');
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), 3, 0, 6.29);
    ctx.fill();
    if (G.players[G.active] === p) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y), 5.5, 0, 6.29);
      ctx.stroke();
    }
  }
  const r = globalThis.__referee && globalThis.__referee.pos ? globalThis.__referee.pos() : null;
  if (r) {
    ctx.fillStyle = '#111111';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px(r.x), py(r.y), 3, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD400';
    for (const L of r.lines) {
      ctx.beginPath();
      ctx.arc(px(L.x), py(L.y), 2.5, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(px(G.ball.x), py(G.ball.y), 4, 0, 6.29);
  ctx.fill();
  ctx.stroke();
}

// Pill kecepatan tembakan + xG di dekat bola, tampil ~2,5 detik.
export function drawShotPill(ctx, G) {
  const s = G.lastShot;
  if (!s || s.t <= 0) return;
  const b = G.ball;
  const txt = `${s.kmh} km/h  •  xG ${s.xg.toFixed(2)}`;
  ctx.font = 'bold 14px Arial';
  const w = ctx.measureText(txt).width + 20;
  const x = Math.max(100, Math.min(1180 - w, b.x - w / 2));
  const y = Math.max(100, b.y - b.z - 46);
  ctx.fillStyle = 'rgba(10,16,32,0.9)';
  ctx.fillRect(x, y, w, 26);
  ctx.strokeStyle = '#FFD21F';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 26);
  ctx.fillStyle = '#FFD21F';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, x + 10, y + 13);
}

// Garis lintasan putus-putus umpan silang + lingkaran titik pendaratan.
export function drawCrossLine(ctx, G) {
  const b = G.ball;
  if (!b.cross || b.owner) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(b.cross.x0, b.cross.y0);
  ctx.lineTo(b.cross.tx, b.cross.ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#FFD21F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(b.cross.tx, b.cross.ty, 12, 0, 6.29);
  ctx.stroke();
  ctx.restore();
}

// Kartu pemain aktif kiri bawah: nama + nomor + posisi, bar stamina dan
// bar shot power.
const ROLE_NAME = { GK: 'Kiper', DF: 'Bertahan', MF: 'Gelandang', FW: 'Penyerang' };
export function drawPlayerCard(ctx, G) {
  const ap = G.players[G.active];
  if (!ap || G.mode !== 'kickoff') return;
  const x0 = 90, y0 = 548, w = 250, h = 96;
  ctx.fillStyle = 'rgba(10,16,32,0.88)';
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = TEAMS[ap.team].color;
  ctx.fillRect(x0, y0, 6, h);
  ctx.strokeStyle = '#FFD21F';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, w, h);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 12px Arial';
  ctx.fillText('PEMAIN AKTIF', x0 + 16, y0 + 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px Arial';
  ctx.fillText(`${ap.name} #${ap.num} — ${ROLE_NAME[ap.role] || ap.role}`, x0 + 16, y0 + 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px Arial';
  ctx.fillText('Stamina', x0 + 16, y0 + 58);
  ctx.fillStyle = '#333333';
  ctx.fillRect(x0 + 80, y0 + 52, 140, 10);
  ctx.fillStyle = ap.stam > 30 ? '#2ECC71' : '#E74C3C';
  ctx.fillRect(x0 + 80, y0 + 52, 140 * (ap.stam / 100), 10);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Tembakan', x0 + 16, y0 + 80);
  const pw = G.ball.power || 0;
  ctx.fillStyle = '#333333';
  ctx.fillRect(x0 + 80, y0 + 74, 140, 10);
  ctx.fillStyle = pw > 0.6 ? '#E74C3C' : '#F39C12';
  ctx.fillRect(x0 + 80, y0 + 74, 140 * pw, 10);
}

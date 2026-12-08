// referee.js — wasit + 2 hakim garis (v3).
// Wasit berbaju hitam mengikuti bola dari jarak ~120px; saat pelanggaran
// ia berlari ke titik pelanggaran, meniup peluit, dan mengangkat kartu.
// Hakim garis di tepi atas/bawah mengikuti x bola dan mengangkat bendera
// saat bola keluar lapangan atau pelanggaran di dekatnya.
import { PITCH } from './pitch.js';

const SKIN = '#E8B88A';
const HAIR = '#1F2937';
const YELLOW = '#FACC15';
const RED = '#EF4444';

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

const ref = {
  x: 640, y: 300, tx: 640, ty: 300,
  moving: false,
  phase: 'follow', // 'follow' | 'toFoul' | 'showing'
  pending: null,   // {kind, name, x, y} kartu yang menunggu wasit tiba
  card: null,      // {kind, name, x, y} kartu yang sedang ditunjukkan
  cardT: 0,
  whistleT: 0,
  lastFoul: null,  // {kind, name, x, y} untuk demo=foul (tampil ulang)
  lines: [
    { x: 640, y: PITCH.y0 - 10, flagT: 0, vx: 0, top: true },
    { x: 640, y: PITCH.y1 + 10, flagT: 0, vx: 0, top: false },
  ],
};

export function resetReferee() {
  ref.x = 640; ref.y = 300; ref.tx = 640; ref.ty = 300;
  ref.moving = false; ref.phase = 'follow';
  ref.pending = null; ref.card = null; ref.cardT = 0; ref.whistleT = 0;
  ref.lastFoul = null;
  ref.lines[0].x = 640; ref.lines[0].flagT = 0; ref.lines[0].vx = 0;
  ref.lines[1].x = 640; ref.lines[1].flagT = 0; ref.lines[1].vx = 0;
}

function raiseFlag(y) {
  const L = y < PITCH.cy ? ref.lines[0] : ref.lines[1];
  L.flagT = 2;
}

// Dipanggil dari commitFoul (match.js) saat pelanggaran terjadi.
export function onFoul(G, def, carrier, fx, fy, kind) {
  if (!def) return;
  const name = def.name || 'Pemain';
  ref.lastFoul = { kind: kind || null, name, x: fx, y: fy };
  // Wasit mendekat ke titik pelanggaran; kartu ditunjukkan saat ia tiba.
  ref.pending = { kind: kind || null, name, x: fx, y: fy };
  ref.whistleT = 0.8;
  raiseFlag(fy);
}

// Dipanggil dari checkBounds (match.js) saat bola keluar lapangan.
export function onOut(G, kind, x, y) {
  raiseFlag(y);
}

function stepToward(o, tx, ty, speed, dt) {
  const dx = tx - o.x, dy = ty - o.y;
  const d = Math.hypot(dx, dy);
  const step = speed * dt;
  if (d <= step || d === 0) { o.x = tx; o.y = ty; o.moving = false; return; }
  o.x += (dx / d) * step; o.y += (dy / d) * step;
  o.moving = true;
}

export function updateReferee(G, dt) {
  if (!G || !G.ball) return;
  const b = G.ball;
  if (ref.card) {
    ref.cardT -= dt;
    ref.tx = ref.card.x; ref.ty = ref.card.y;
    if (ref.cardT <= 0) { ref.card = null; ref.phase = 'follow'; }
  }
  // Demo pelanggaran: kartu ditampilkan ulang supaya selalu terlihat.
  if (!ref.card && !ref.pending && G.demo === 'foul' && ref.lastFoul) {
    ref.x = ref.lastFoul.x; ref.y = ref.lastFoul.y;
    ref.card = { kind: ref.lastFoul.kind, name: ref.lastFoul.name, x: ref.lastFoul.x, y: ref.lastFoul.y };
    ref.cardT = 3; ref.phase = 'showing';
    raiseFlag(ref.lastFoul.y);
  }
  if (ref.pending) {
    ref.phase = 'toFoul';
    ref.tx = ref.pending.x; ref.ty = ref.pending.y;
    if (Math.hypot(ref.tx - ref.x, ref.ty - ref.y) < 30) {
      if (ref.pending.kind) {
        ref.card = { kind: ref.pending.kind, name: ref.pending.name, x: ref.pending.x, y: ref.pending.y };
        ref.cardT = 3; ref.phase = 'showing';
      } else { ref.phase = 'follow'; }
      ref.pending = null;
    }
  } else if (!ref.card) {
    ref.phase = 'follow';
    ref.tx = clamp(b.x - 100, PITCH.x0 + 30, PITCH.x1 - 30);
    ref.ty = clamp(b.y + 80, PITCH.y0 + 30, PITCH.y1 - 30);
  }
  stepToward(ref, ref.tx, ref.ty, ref.phase === 'toFoul' ? 320 : 150, dt);
  if (ref.whistleT > 0) ref.whistleT -= dt;
  const lx = clamp(b.x, PITCH.x0 + 30, PITCH.x1 - 30);
  for (const L of ref.lines) {
    const dx = lx - L.x;
    const step = 220 * dt;
    L.vx = Math.abs(dx) <= step ? 0 : Math.sign(dx) * 220;
    L.x += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
    if (L.flagT > 0) L.flagT -= dt;
  }
}

function pill(ctx, x, y, text, fg) {
  ctx.font = 'bold 11px sans-serif';
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(x - w / 2, y - 8, w, 16);
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

// Figur atlet kecil (gaya athletes.js): baju + celana + kaki + kepala.
function drawFigure(ctx, x, y, shirt, shorts, run, stripes) {
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(x, y + 15, 11, 4, 0, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x - 4 + run * 5, y + 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 6); ctx.lineTo(x + 4 - run * 5, y + 14); ctx.stroke();
  ctx.fillStyle = shorts; ctx.fillRect(x - 7, y + 1, 14, 7);
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.arc(x, y - 3, 11, 0, 6.2832); ctx.fill();
  if (stripes) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y - 3, 11, 0, 6.2832); ctx.clip();
    ctx.fillStyle = '#111827';
    ctx.fillRect(x - 11, y - 9, 22, 4);
    ctx.fillRect(x - 11, y - 1, 22, 4);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y - 3, 11, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = SKIN; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x - 11, y - 4); ctx.lineTo(x - 15, y + 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 11, y - 4); ctx.lineTo(x + 15, y + 3); ctx.stroke();
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(x, y - 13, 5.5, 0, 6.2832); ctx.fill();
  ctx.fillStyle = HAIR;
  ctx.beginPath(); ctx.arc(x, y - 15, 5.5, 3.4, 6.0); ctx.fill();
}

function drawRefFigure(ctx, t) {
  const run = ref.moving ? Math.sin(t * 14) : 0;
  drawFigure(ctx, ref.x, ref.y, '#111827', '#111827', run, false);
  // Peluit di mulut saat baru ditiup.
  if (ref.whistleT > 0) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(ref.x + 5, ref.y - 10, 3, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
    for (const a of [-0.6, 0, 0.6]) {
      ctx.beginPath(); ctx.moveTo(ref.x + 9, ref.y - 12);
      ctx.lineTo(ref.x + 9 + Math.cos(a) * 10, ref.y - 12 + Math.sin(a) * 10); ctx.stroke();
    }
  }
  // Label nama saat mendekati pelanggaran.
  if (ref.phase === 'toFoul') pill(ctx, ref.x, ref.y - 32, 'Wasit Budi', '#FFFFFF');
  // Kartu yang diangkat + nama pemain yang dikartu.
  if (ref.card) {
    const cx = ref.x, cy = ref.y - 48;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.12);
    ctx.fillStyle = ref.card.kind === 'R' ? RED : YELLOW;
    ctx.fillRect(-8, -11, 16, 22);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
    ctx.strokeRect(-8, -11, 16, 22);
    ctx.restore();
    const label = (ref.card.kind === 'R' ? 'KARTU MERAH' : 'KARTU KUNING') + ' — ' + ref.card.name;
    pill(ctx, cx, cy - 24, label, ref.card.kind === 'R' ? '#FCA5A5' : '#FDE047');
  }
}

function drawLinesman(ctx, L, t) {
  const run = L.vx !== 0 ? Math.sin(t * 12 + (L.top ? 0 : 2)) : 0;
  drawFigure(ctx, L.x, L.y, '#FFFFFF', '#111827', run, true);
  // Bendera di tangan kanan: terangkat saat flagT > 0.
  const hx = L.x + 15, hy = L.y + 3;
  ctx.strokeStyle = '#8B5E34'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  if (L.flagT > 0) {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 2, hy - 30); ctx.stroke();
    ctx.fillStyle = '#FFD400';
    ctx.beginPath(); ctx.moveTo(hx + 2, hy - 30); ctx.lineTo(hx + 20, hy - 24); ctx.lineTo(hx + 2, hy - 18); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx + 2, hy - 30); ctx.lineTo(hx + 20, hy - 24); ctx.lineTo(hx + 2, hy - 18); ctx.closePath(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 10, hy - 12); ctx.stroke();
    ctx.fillStyle = '#FFD400';
    ctx.beginPath(); ctx.moveTo(hx + 10, hy - 12); ctx.lineTo(hx + 20, hy - 8); ctx.lineTo(hx + 10, hy - 4); ctx.closePath(); ctx.fill();
  }
}

export function drawReferee(ctx, G) {
  if (!ctx || typeof ctx.arc !== 'function') return;
  const t = G && typeof G.t === 'number' ? G.t : 0;
  for (const L of ref.lines) drawLinesman(ctx, L, t);
  drawRefFigure(ctx, t);
}

globalThis.__referee = {
  onFoul, onOut, update: updateReferee, draw: drawReferee, reset: resetReferee,
  pos: () => ({ x: ref.x, y: ref.y, lines: ref.lines.map((L) => ({ x: L.x, y: L.y })) }),
};

// pitch.js — geometri lapangan dan semua gambar stadion:
// garis lapangan, gawang, tribun penonton, papan iklan, lampu stadion.
export const W = 1280;
export const H = 720;
import { drawCrowdV2, drawAdBoardsV2, drawGoalsV2, drawStadiumLightsV2 } from './stadium.js';

export const PITCH = {
  x0: 90, y0: 84, x1: 1190, y1: 636,
  cx: 640, cy: 360,
  goalTop: 292, goalBot: 428, // mulut gawang (tinggi 136px)
  goalDepth: 26,
};

const CROWD_COLORS = ['#F5D76E', '#E74C3C', '#3498DB', '#FDEDEC', '#2ECC71', '#F39C12', '#ECF0F1', '#AF7AC5'];

// Titik-titik penonton di tribun sekeliling lapangan.
export function initCrowd() {
  const dots = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let y = 14; y < 66; y += 9) {
    for (let x = 16; x < 1264; x += 9) dots.push({ x, y, c: CROWD_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  for (let y = 656; y < 706; y += 9) {
    for (let x = 16; x < 1264; x += 9) dots.push({ x, y, c: CROWD_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  for (let x = 14; x < 62; x += 9) {
    for (let y = 84; y < 636; y += 9) dots.push({ x, y, c: CROWD_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  for (let x = 1220; x < 1268; x += 9) {
    for (let y = 84; y < 636; y += 9) dots.push({ x, y, c: CROWD_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  return dots;
}

// Tribun: titik penonton melompat saat excite tinggi (misal setelah gol).
export function drawCrowd(...__a) { try { drawCrowdV2(__a[0]); return; } catch (e) {} return __drawCrowdOrig(...__a); }
function __drawCrowdOrig(ctx, dots, t, excite) {
  for (const d of dots) {
    const jump = excite > 0.05 ? Math.abs(Math.sin(t * 9 + d.ph)) * excite * 7 : 0;
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x, d.y - jump, 5, 5);
  }
}

// Lampu stadion: 4 menara di sudut dengan sorotan cahaya.
export function drawStadiumLights(...__a) { try { drawStadiumLightsV2(__a[0]); return; } catch (e) {} return __drawStadiumLightsOrig(...__a); }
function __drawStadiumLightsOrig(ctx, t) {
  const towers = [[70, 60], [1210, 60], [70, 660], [1210, 660]];
  for (const [x, y] of towers) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
    g.addColorStop(0, 'rgba(255,250,200,0.55)');
    g.addColorStop(1, 'rgba(255,250,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 90, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#2C3E50';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#FFF9C4';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 8, y, 3, 0, 6.29);
      ctx.fill();
    }
  }
}

// Papan iklan di sekeliling lapangan, warna kuat bergantian.
const ADS = [
  ['KOPI GARUDA', '#E11D2E', '#FFFFFF'],
  ['BANDUNG COLA', '#1D4ED8', '#FFD21F'],
  ['MIE AYAM 88', '#F39C12', '#1A1A1A'],
  ['SEPATU KILAT', '#27AE60', '#FFFFFF'],
  ['TEH BOTOL SEGAR', '#16A085', '#FFFFFF'],
  ['BANK NUSANTARA', '#8E44AD', '#FFD21F'],
];
export function drawAdBoards(...__a) { try { drawAdBoardsV2(__a[0]); return; } catch (e) {} return __drawAdBoardsOrig(...__a); }
function __drawAdBoardsOrig(ctx) {
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    const [txt, bg, fg] = ADS[i];
    const x = 130 + i * 175;
    ctx.fillStyle = bg;
    ctx.fillRect(x, 66, 165, 16);
    ctx.fillStyle = fg;
    ctx.fillText(txt, x + 82, 74);
    ctx.fillStyle = bg;
    ctx.fillRect(x, 638, 165, 16);
    ctx.fillStyle = fg;
    ctx.fillText(txt, x + 82, 646);
  }
}

// Lapangan: rumput belang, garis putih, lingkaran tengah, kotak penalti.
export function drawPitch(ctx) {
  const p = PITCH;
  ctx.fillStyle = '#1E7A34';
  ctx.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
  ctx.fillStyle = '#239B3E';
  const stripeW = (p.x1 - p.x0) / 10;
  for (let i = 0; i < 10; i += 2) {
    ctx.fillRect(p.x0 + i * stripeW, p.y0, stripeW, p.y1 - p.y0);
  }
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
  ctx.beginPath();
  ctx.moveTo(p.cx, p.y0);
  ctx.lineTo(p.cx, p.y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, 78, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, 4, 0, 6.29);
  ctx.fill();
  // Kotak penalti dan kotak gawang, kiri dan kanan.
  for (const s of [1, -1]) {
    const bx = s === 1 ? p.x0 : p.x1;
    ctx.strokeRect(Math.min(bx, bx + s * 150), 210, 150, 300);
    ctx.strokeRect(Math.min(bx, bx + s * 62), 272, 62, 176);
    ctx.beginPath();
    ctx.arc(bx + s * 108, p.cy, 3, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, p.cy, 78, -1.05, 1.05);
    ctx.stroke();
  }
  // Titik penalti dan busur.
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(p.x0 + 108, p.cy, 4, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x1 - 108, p.cy, 4, 0, 6.29);
  ctx.fill();
}

// Gawang: tiang putih + jaring merah muda di luar garis lapangan.
export function drawGoals(...__a) { try { drawGoalsV2(__a[0]); return; } catch (e) {} return __drawGoalsOrig(...__a); }
function __drawGoalsOrig(ctx) {
  const p = PITCH;
  for (const s of [1, -1]) {
    const gx = s === 1 ? p.x0 : p.x1;
    const ox = s === 1 ? gx - p.goalDepth : gx;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(Math.min(ox, gx), p.goalTop, p.goalDepth, p.goalBot - p.goalTop);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    for (let y = p.goalTop; y <= p.goalBot; y += 12) {
      ctx.beginPath();
      ctx.moveTo(ox, y);
      ctx.lineTo(gx, y);
      ctx.stroke();
    }
    for (let x = Math.min(ox, gx); x <= Math.max(ox, gx); x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, p.goalTop);
      ctx.lineTo(x, p.goalBot);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(gx - 3, p.goalTop - 4, 6, 10);
    ctx.fillRect(gx - 3, p.goalBot - 6, 6, 10);
    ctx.fillStyle = '#FFD21F';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    // Label di dalam lapangan (di kotak gawang) supaya terbaca penuh.
    ctx.fillText('GAWANG', s === 1 ? gx + 70 : gx - 70, p.cy);
  }
}

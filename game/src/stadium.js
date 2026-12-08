// stadium.js — gambar stadion v2: tribun bertekstur, papan iklan terang,
// gawang + jaring, bendera sudut, lampu stadion, overlay perayaan gol.
// Koordinat mengikuti layout 1280x720 v1 (diukur dari screenshot).
const CROWD = ['#F87171', '#FBBF24', '#34D399', '#60A5FA', '#F472B6', '#A78BFA', '#FDE68A', '#F8FAFC', '#FB923C', '#2DD4BF'];
function hash(n) { let x = (n * 2654435761) >>> 0; x ^= x >> 15; x = (x * 2246822519) >>> 0; x ^= x >> 13; return (x >>> 0) / 4294967296; }
function jumpAmt() { try { const c = globalThis.__celebration; return c && c.jump ? c.jump() : 0; } catch (e) { return 0; } }
function head(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); }
export function drawCrowdV2(ctx) {
  const j = jumpAmt();
  ctx.fillStyle = '#0B1220'; ctx.fillRect(0, 0, 1280, 16);
  ctx.fillStyle = '#1E293B'; ctx.fillRect(0, 16, 1280, 3);
  for (let row = 0; row < 4; row++) {
    const y = 26 + row * 10 - (row % 2 === 0 ? j * 5 : j * 2);
    for (let col = 0; col < 128; col++) {
      head(ctx, 5 + col * 10 + (row % 2 ? 5 : 0), y, 3.4, CROWD[Math.floor(hash(row * 1000 + col) * 10)]);
    }
  }
  for (let row = 0; row < 5; row++) {
    const y = 662 + row * 10 - (row % 2 === 0 ? j * 5 : j * 2);
    for (let col = 0; col < 128; col++) {
      head(ctx, 5 + col * 10 + (row % 2 ? 5 : 0), y, 3.4, CROWD[Math.floor(hash(row * 1000 + col + 77) * 10)]);
    }
  }
  for (let row = 0; row < 56; row++) {
    const y = 90 + row * 10;
    for (let col = 0; col < 8; col++) {
      const b = (col % 2 ? j * 4 : j * 2);
      head(ctx, 6 + col * 10, y - b, 3.4, CROWD[Math.floor(hash(row * 100 + col + 31) * 10)]);
      head(ctx, 1198 + col * 10, y - b, 3.4, CROWD[Math.floor(hash(row * 100 + col + 55) * 10)]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = 80 + i * 160;
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 44); ctx.stroke();
    ctx.fillStyle = ['#E11D2E', '#FBBF24', '#1D4ED8', '#16A34A'][i % 4];
    ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x + 16, 25); ctx.lineTo(x, 30); ctx.closePath(); ctx.fill();
  }
}
const BOARDS = [
  ['KOPI GARUDA', '#E11D2E', '#FFFFFF'],
  ['BANDUNG COLA', '#1D4ED8', '#FFFFFF'],
  ['MIE AYAM 88', '#F59E0B', '#111111'],
  ['SEPATU KILAT', '#16A34A', '#FFFFFF'],
  ['TEH BOTOL SEGAR', '#0D9488', '#FFFFFF'],
  ['BANK NUSANTARA', '#7C3AED', '#FFFFFF'],
];
function boardRow(ctx, y) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px sans-serif';
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 184;
    ctx.fillStyle = BOARDS[i][1]; ctx.fillRect(x, y, 182, 24);
    ctx.fillStyle = BOARDS[i][2];
    ctx.fillText(BOARDS[i][0], x + 91, y + 13);
  }
}
export function drawAdBoardsV2(ctx) {
  boardRow(ctx, 62);
  boardRow(ctx, 625);
}
function net(ctx, x0, y0, x1, y1) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
  for (let x = x0; x <= x1; x += 9) { ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); }
  for (let y = y0; y <= y1; y += 9) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
}
function flag(ctx, x, y, color, dir) {
  const d = dir === -1 ? -1 : 1;
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 28); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 28); ctx.lineTo(x + d * 22, y - 21); ctx.lineTo(x, y - 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x, y - 28); ctx.lineTo(x + d * 22, y - 21); ctx.lineTo(x, y - 14); ctx.closePath(); ctx.stroke();
}
export function drawGoalsV2(ctx) {
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  ctx.fillRect(56, 288, 34, 140); ctx.fillRect(1195, 288, 34, 140);
  net(ctx, 58, 290, 90, 425);
  net(ctx, 1195, 290, 1227, 425);
  flag(ctx, 90, 85, '#FFD400', 1); flag(ctx, 1195, 85, '#FFD400', -1);
  flag(ctx, 90, 625, '#FFD400', 1); flag(ctx, 1195, 625, '#FFD400', -1);
  try { const c = globalThis.__celebration; if (c && c.draw) c.draw(ctx); } catch (e) {}
}
export function drawStadiumLightsV2(ctx) {
  const spots = [[55, 35], [1225, 35], [55, 685], [1225, 685]];
  for (const [x, y] of spots) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 95);
    g.addColorStop(0, 'rgba(255,255,220,0.55)');
    g.addColorStop(0.4, 'rgba(255,255,200,0.18)');
    g.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 95, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#FFFDE7';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#FDE68A';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(x - 12 + i * 8, y + 14, 2.5, 0, 6.2832); ctx.fill();
    }
  }
}

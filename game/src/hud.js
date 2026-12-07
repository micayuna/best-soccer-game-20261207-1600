// hud.js — semua tampilan antarmuka: scoreboard, jam, pencetak gol,
// statistik, komentar pertandingan, layar jeda, dan layar full-time.
import { TEAMS } from './teams.js';
import { PITCH } from './pitch.js';

function fmtClock(G) {
  const m = Math.floor(G.min);
  const s = Math.floor((G.min - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Bilah atas: nama tim + skor besar + jam + babak, selalu terlihat.
export function drawScoreboard(ctx, G) {
  ctx.fillStyle = 'rgba(10,16,32,0.92)';
  ctx.fillRect(0, 0, 1280, 62);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  // Tim kandang (kiri).
  ctx.fillStyle = TEAMS[0].color;
  ctx.fillRect(330, 12, 180, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px Arial';
  ctx.fillText('GARUDA JAKARTA', 342, 31);
  // Skor.
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 26px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${G.score[0]} - ${G.score[1]}`, 640, 24);
  // Jam + babak.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${fmtClock(G)}  •  ${G.half === 1 ? 'BABAK 1' : 'BABAK 2'}`, 640, 50);
  // Tim tamu (kanan).
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillRect(770, 12, 180, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('SINGA BANDUNG', 782, 31);
  // Stamina pemain aktif + kartu.
  const ap = G.players[G.active];
  if (ap && G.mode === 'kickoff') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px Arial';
    ctx.fillText(`${ap.name} #${ap.num} — STAMINA`, 990, 20);
    ctx.fillStyle = '#333333';
    ctx.fillRect(990, 30, 150, 10);
    ctx.fillStyle = ap.stam > 30 ? '#2ECC71' : '#E74C3C';
    ctx.fillRect(990, 30, 150 * (ap.stam / 100), 10);
  }
}

// Baris pencetak gol + tembakan + penguasaan bola, di bawah scoreboard.
export function drawMatchInfo(ctx, G) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13px Arial';
  const scorers = G.scorers.slice(-3).map((s) => `${s.min}' ${s.name}`).join('  •  ') || 'Belum ada gol';
  ctx.fillStyle = 'rgba(10,16,32,0.75)';
  ctx.fillRect(90, 66, 1100, 22);
  ctx.fillStyle = '#FFD21F';
  ctx.fillText(`GOL: ${scorers}`, 100, 77);
  const poss0 = G.poss[0] + G.poss[1] > 0 ? Math.round((G.poss[0] / (G.poss[0] + G.poss[1])) * 100) : 50;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.fillText(`Tembakan ${G.shots[0]}-${G.shots[1]}  •  Penguasaan ${poss0}%-${100 - poss0}%`, 1180, 77);
  // Kartu yang sudah keluar.
  if (G.cards.length > 0) {
    ctx.textAlign = 'left';
    const cardTxt = G.cards.map((c) => `${c.kind === 'Y' ? 'Kuning' : 'Merah'} ${c.name} ${c.min}'`).join('  •  ');
    ctx.fillStyle = '#FFD21F';
    ctx.fillText(`Kartu: ${cardTxt}`, 100, 100);
  }
  // State kiper kedua tim — terbaca langsung di layar.
  const k0 = G.players.find((p) => p.team === 0 && p.role === 'GK');
  const k1 = G.players.find((p) => p.team === 1 && p.role === 'GK');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#BDC3C7';
  ctx.fillText(`Kiper: ${k0 ? k0.name : 'Gilang'} [${G.keep[0]}]  •  ${k1 ? k1.name : 'Danu'} [${G.keep[1]}]`, 1180, 100);
}

// Komentar pertandingan: 3 baris terakhir, kiri bawah.
export function drawCommentary(ctx, G) {
  const lines = G.log.slice(-3);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '13px Arial';
  lines.forEach((l, i) => {
    const y = 660 + i * 18;
    ctx.fillStyle = 'rgba(10,16,32,0.72)';
    ctx.fillRect(92, y - 9, 560, 17);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${l.min}'  ${l.text}`, 100, y);
  });
}

// Pesan besar di tengah lapangan (GOL!, BABAK KEDUA, PELANGGARAN!).
export function drawCenterMessage(ctx, G) {
  if (G.kickMsgT <= 0 || !G.kickMsg) return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px Arial';
  ctx.fillStyle = 'rgba(10,16,32,0.55)';
  const w = ctx.measureText(G.kickMsg).width + 60;
  ctx.fillRect(640 - w / 2, 300, w, 64);
  ctx.fillStyle = '#FFD21F';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 6;
  ctx.strokeText(G.kickMsg, 640, 332);
  ctx.fillText(G.kickMsg, 640, 332);
}

// Layar judul: nama laga, pilihan mode, daftar kontrol.
export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(8,12,26,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 54px Arial';
  ctx.fillText('GARUDA vs SINGA', 640, 130);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px Arial';
  ctx.fillText('Garuda Jakarta  vs  Singa Bandung  •  Sepak bola 6 lawan 6', 640, 172);
  ctx.font = '20px Arial';
  ctx.fillStyle = G.menuSel === 0 ? '#FFD21F' : '#FFFFFF';
  ctx.fillText('▶  1 / Enter — KICK-OFF (pertandingan penuh 2 babak)', 640, 260);
  ctx.fillStyle = G.menuSel === 1 ? '#FFD21F' : '#FFFFFF';
  ctx.fillText('▶  2 — ADU PENALTI (5 tendangan bergantian)', 640, 300);
  ctx.fillStyle = '#BDC3C7';
  ctx.font = '16px Arial';
  const controls = [
    'Gerak: WASD / Panah      Operan: Spasi / J      Tembak: K / L',
    'Sprint: Shift (pakai stamina)      Ganti pemain: Tab / Q',
    'Operan ke klik mouse      Jeda: P / Esc      Bisu: M',
  ];
  controls.forEach((c, i) => ctx.fillText(c, 640, 380 + i * 26));
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 16px Arial';
  ctx.fillText('Tip: bangun serangan dengan operan — tembak saat dekat gawang!', 640, 500);
  ctx.fillStyle = '#8A94A6';
  ctx.font = '14px Arial';
  ctx.fillText('Demo: ?demo=1 (laga berjalan 63\', 1-1)  •  ?demo=penalties (langsung adu penalti)', 640, 560);
}

// Layar jeda: daftar kontrol + cara lanjut.
export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,12,26,0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 48px Arial';
  ctx.fillText('JEDA', 640, 200);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '18px Arial';
  const lines = [
    'WASD / Panah — gerak     Spasi / J — operan     K / L — tembak',
    'Shift — sprint (stamina)     Tab / Q — ganti pemain',
    'Klik mouse — operan ke arah klik     M — bisu',
    '',
    'P / Esc — lanjut main      T — kembali ke menu utama',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 280 + i * 30));
}

// Layar full-time: skor akhir + statistik + Man of the Match.
export function drawFullTime(ctx, G) {
  ctx.fillStyle = 'rgba(8,12,26,0.88)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 40px Arial';
  const winner = G.score[0] > G.score[1] ? 'GARUDA JAKARTA MENANG!'
    : G.score[1] > G.score[0] ? 'SINGA BANDUNG MENANG!' : 'IMBANG!';
  ctx.fillText('FULL-TIME', 640, 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px Arial';
  ctx.fillText(`Garuda Jakarta ${G.score[0]} - ${G.score[1]} Singa Bandung`, 640, 165);
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 22px Arial';
  ctx.fillText(winner, 640, 210);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '18px Arial';
  const poss0 = G.poss[0] + G.poss[1] > 0 ? Math.round((G.poss[0] / (G.poss[0] + G.poss[1])) * 100) : 50;
  const rows = [
    `Tembakan: ${G.shots[0]} - ${G.shots[1]}     Tepat sasaran: ${G.onTarget[0]} - ${G.onTarget[1]}`,
    `Penguasaan bola: ${poss0}% - ${100 - poss0}%     Pelanggaran: ${G.fouls[0]} - ${G.fouls[1]}`,
    `Pencetak gol: ${G.scorers.map((s) => `${s.min}' ${s.name}`).join(', ') || '-'}`,
    G.motm ? `Man of the Match: ${G.motm.name} #${G.motm.num} (${TEAMS[G.motm.team].short}) — ${G.motm.role === 'GK' ? `${G.motm.saves || 0} penyelamatan` : `${G.motm.goals} gol`}` : '',
  ];
  rows.forEach((r, i) => ctx.fillText(r, 640, 270 + i * 32));
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 18px Arial';
  ctx.fillText('Enter — main lagi     Esc — menu utama', 640, 440);
}

// hud.js — semua tampilan antarmuka: scoreboard, jam, pencetak gol,
// statistik, komentar pertandingan, layar jeda, dan layar full-time.
import { TEAMS } from './teams.js';
import { PITCH } from './pitch.js';
import { drawBracket, drawTournamentChip, DIFFICULTY } from './tournament.js';

const DIFF_KEYS = ['pemula', 'pro', 'legenda'];

function fmtClock(G) {
  const m = Math.floor(G.min);
  const s = Math.floor((G.min - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Bilah atas: nama tim + skor besar + jam + babak, selalu terlihat.
export function drawScoreboard(ctx, G) { try { __savesHook(ctx, G); } catch (e) {} try { const c = globalThis.__celebration; if (c && c.draw) c.draw(ctx); } catch (e) {} 
function __savesHook(ctx, s) {
  if (!ctx || !s) return;
  let a = null, b = null;
  if (Array.isArray(s.saves)) { a = s.saves[0]; b = s.saves[1]; }
  else if (Array.isArray(s.players)) {
    const ks = s.players.filter(function (p) { return p && (p.num === 1 || p.role === 'keeper' || p.isKeeper); });
    ks.sort(function (p, q) { return (p.team || 0) - (q.team || 0); });
    if (ks.length >= 2) { a = ks[0].saves || 0; b = ks[1].saves || 0; }
  }
  if (a === null || b === null || a === undefined || b === undefined) return;
  ctx.save();
  ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(1058, 112, 152, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Penyelamatan ' + a + ' - ' + b, 1205, 122);
  ctx.restore();
}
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
  // Jam + babak: menit TOTAL pertandingan (67' • BABAK 2).
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(G.min)}'  •  ${G.half === 1 ? 'BABAK 1' : 'BABAK 2'}`, 640, 50);
  // Chip ronde turnamen (kalau mode Piala Garuda aktif).
  if (G.tournament) drawTournamentChip(ctx, 90, 38, G.tournament);
  // Tim tamu (kanan) — nama/warna mengikuti tim lawan yang sedang dimainkan.
  ctx.fillStyle = TEAMS[1].color;
  ctx.fillRect(770, 12, 180, 38);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[1].name.toUpperCase(), 782, 31);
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
  const xg0 = (G.xg ? G.xg[0] : 0).toFixed(2);
  const xg1 = (G.xg ? G.xg[1] : 0).toFixed(2);
  const cr0 = G.crosses ? G.crosses[0] : 0;
  const cr1 = G.crosses ? G.crosses[1] : 0;
  const hd0 = G.headers ? G.headers[0] : 0;
  const hd1 = G.headers ? G.headers[1] : 0;
  const statTxt = `Tembakan ${G.shots[0]}-${G.shots[1]}  •  xG ${xg0}-${xg1}  •  Penguasaan ${poss0}%-${100 - poss0}%  •  Silang ${cr0}-${cr1}  •  Sundulan ${hd0}-${hd1}`;
  const statW = ctx.measureText(statTxt).width;
  ctx.fillStyle = 'rgba(10,16,32,0.95)';
  ctx.fillRect(1180 - statW - 12, 66, statW + 24, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.fillText(statTxt, 1180, 77);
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

// Layar judul: nama laga, pilihan mode (kick-off / penalti / Piala Garuda),
// pemilih kesulitan, bracket turnamen, daftar kontrol.
export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(8,12,26,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 54px Arial';
  ctx.fillText('GARUDA vs SINGA', 640, 100);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px Arial';
  ctx.fillText('Garuda Jakarta  vs  Singa Bandung  •  Sepak bola 6 lawan 6', 640, 140);
  // Kolom kiri: pilihan mode.
  ctx.font = 'bold 19px Arial';
  const modes = [
    '▶  1 / Enter — KICK-OFF (pertandingan penuh 2 babak)',
    '▶  2 — ADU PENALTI (5 tendangan bergantian)',
    '▶  3 — PIALA GARUDA (semifinal → final)',
  ];
  modes.forEach((m, i) => {
    ctx.fillStyle = G.menuSel === i ? '#FFD21F' : '#FFFFFF';
    ctx.fillText(m, 360, 225 + i * 38);
  });
  // Pemilih kesulitan: panah kiri/kanan.
  ctx.fillStyle = '#BDC3C7';
  ctx.font = 'bold 16px Arial';
  ctx.fillText('Kesulitan  (← →):', 360, 360);
  const diffLabels = DIFF_KEYS.map((k) => DIFFICULTY[k].label);
  const diffTxt = diffLabels.map((l, i) => (G.diffSel === i ? `[ ${l} ]` : l)).join('   ');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 17px Arial';
  ctx.fillText(diffTxt, 360, 388);
  // Kontrol (kolom kiri, rata kiri).
  ctx.textAlign = 'left';
  ctx.fillStyle = '#BDC3C7';
  ctx.font = '15px Arial';
  const controls = [
    'Gerak: WASD / Panah      Operan: Spasi / J',
    'Tembak: tahan K / L (SHOT POWER) lalu lepas',
    'Umpan silang: C (bola melambung ke kotak penalti)',
    'Sprint: Shift (stamina)      Ganti pemain: Tab / Q',
    'Operan ke klik mouse      Jeda: P / Esc      Bisu: M',
  ];
  controls.forEach((c, i) => ctx.fillText(c, 110, 440 + i * 26));
  // Kolom kanan: bracket Piala Garuda.
  ctx.textAlign = 'center';
  drawBracket(ctx, 740, 205, 460, 210, G.tournament);
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 16px Arial';
  ctx.fillText('Tip: bangun serangan dengan operan — tembak saat dekat gawang!', 640, 560);
  ctx.fillStyle = '#8A94A6';
  ctx.font = '14px Arial';
  ctx.fillText('Demo: ?demo=1 (laga berjalan 63\', 1-1)  •  ?demo=penalties (langsung adu penalti) • ?demo=goal (momen perayaan gol) • ?demo=cross (momen umpan silang)', 640, 600);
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
    'C — umpan silang (bola melambung ke kotak penalti)',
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
    : G.score[1] > G.score[0] ? `${TEAMS[1].name.toUpperCase()} MENANG!` : 'IMBANG!';
  ctx.fillText('FULL-TIME', 640, 110);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px Arial';
  ctx.fillText(`Garuda Jakarta ${G.score[0]} - ${G.score[1]} ${TEAMS[1].name}`, 640, 165);
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 22px Arial';
  ctx.fillText(winner, 640, 210);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '18px Arial';
  const poss0 = G.poss[0] + G.poss[1] > 0 ? Math.round((G.poss[0] / (G.poss[0] + G.poss[1])) * 100) : 50;
  const rows = [
    `Tembakan: ${G.shots[0]} - ${G.shots[1]}  •  Tepat sasaran: ${G.onTarget[0]} - ${G.onTarget[1]}`,
    `xG: ${(G.xg ? G.xg[0] : 0).toFixed(2)} - ${(G.xg ? G.xg[1] : 0).toFixed(2)}  •  Umpan silang: ${G.crosses ? G.crosses[0] : 0} - ${G.crosses ? G.crosses[1] : 0}  •  Sundulan: ${G.headers ? G.headers[0] : 0} - ${G.headers ? G.headers[1] : 0}`,
    `Penguasaan bola: ${poss0}% - ${100 - poss0}%  •  Pelanggaran: ${G.fouls[0]} - ${G.fouls[1]}`,
    `Pencetak gol: ${G.scorers.map((s) => `${s.min}' ${s.name}`).join(', ') || '-'}`,
    G.motm ? `Man of the Match: ${G.motm.name} #${G.motm.num} (${TEAMS[G.motm.team].short}) — ${G.motm.role === 'GK' ? `${G.motm.saves || 0} penyelamatan` : `${G.motm.goals} gol`}` : '',
  ];
  // Status turnamen Piala Garuda (kalau mode turnamen aktif).
  if (G.tournament) {
    const t = G.tournament;
    rows.push(t.champion ? '🏆 JUARA Piala Garuda! Garuda Jakarta juara!'
      : t.out ? 'Tersingkir dari Piala Garuda.'
      : t.stage === 'final' ? 'Lolos ke FINAL Piala Garuda! Tekan Enter untuk main final.'
      : 'Semifinal Piala Garuda selesai.');
  }
  // Panel gelap pekat di belakang baris statistik: overlay full-time (0.88)
  // masih menembuskan pill HUD dari baliknya (mis. pill tembakan yang
  // selalu tampil di demo) sampai ke tengah baris pertama — panel ini
  // menutupnya supaya tidak ada yang menimpa teks statistik. Posisi
  // baris dan prompt "Enter — main lagi" tidak berubah.
  const rowY0 = 270, rowGap = 32;
  let maxW = 0;
  for (const r of rows) maxW = Math.max(maxW, ctx.measureText(r).width);
  ctx.fillStyle = '#0A1020';
  ctx.fillRect(640 - maxW / 2 - 28, rowY0 - 24, maxW + 56, (rows.length - 1) * rowGap + 48);
  ctx.fillStyle = '#FFFFFF';
  rows.forEach((r, i) => ctx.fillText(r, 640, rowY0 + i * rowGap));
  ctx.fillStyle = '#FFD21F';
  ctx.font = 'bold 18px Arial';
  ctx.fillText(G.tournament && G.tournament.active && G.tournament.stage === 'final'
    ? 'Enter — main final     Esc — menu utama' : 'Enter — main lagi     Esc — menu utama', 640, 440);
}

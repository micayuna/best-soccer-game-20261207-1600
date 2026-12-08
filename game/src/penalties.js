// penalties.js — adu penalti 5 tendangan bergantian:
// pemain membidik zona gawang (klik mouse / panah + Spasi),
// kiper lawan menyelam ke zona acak; saat lawan menendang, pemain jadi kiper.
import { TEAMS, useAwayTeam } from './teams.js';
import { PITCH, drawStadiumLights } from './pitch.js';

// Zona gawang BESAR: 3 kolom x 2 baris di dalam gawang 600x310
// (gawang x 340-940, y 270-580; kolom 440/640/840, baris 350/500).
export const PEN_ZONES = [
  { col: 0, row: 0, x: 440, y: 500 },
  { col: 1, row: 0, x: 640, y: 500 },
  { col: 2, row: 0, x: 840, y: 500 },
  { col: 0, row: 1, x: 440, y: 350 },
  { col: 1, row: 1, x: 640, y: 350 },
  { col: 2, row: 1, x: 840, y: 350 },
];

// Tribun adu penalti: titik penonton padat (dibangun sekali, seed tetap).
const PEN_COLORS = ['#F5D76E', '#E74C3C', '#3498DB', '#FDEDEC', '#2ECC71', '#F39C12', '#ECF0F1', '#AF7AC5'];
const PEN_CROWD = (() => {
  const dots = [];
  let seed = 987654321;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let y = 10; y < 128; y += 11) {
    for (let x = 12; x < 1268; x += 11) dots.push({ x, y, c: PEN_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  for (let y = 168; y < 620; y += 11) {
    for (let x = 10; x < 118; x += 11) dots.push({ x, y, c: PEN_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
    for (let x = 1162; x < 1270; x += 11) dots.push({ x, y, c: PEN_COLORS[(rnd() * 8) | 0], ph: rnd() * 6.28 });
  }
  return dots;
})();
const PEN_ADS = [
  ['KOPI GARUDA', '#E11D2E', '#FFFFFF'],
  ['BANDUNG COLA', '#1D4ED8', '#FFD21F'],
  ['MIE AYAM 88', '#F39C12', '#1A1A1A'],
  ['SEPATU KILAT', '#27AE60', '#FFFFFF'],
  ['TEH BOTOL SEGAR', '#16A085', '#FFFFFF'],
  ['BANK NUSANTARA', '#8E44AD', '#FFD21F'],
];

export function startPenalties(G) {
  // Adu penalti selalu Garuda vs Singa (kembalikan slot tim tamu bila
  // sebelumnya turnamen menukarnya ke Macan/Elang/Banteng).
  useAwayTeam(1);
  G.pen = {
    round: 1,
    turn: 0, // 0 = Garuda menendang, 1 = Singa menendang
    kicks: [], // {team, result: 'goal'|'save'|'miss'}
    score: [0, 0],
    phase: 'aim', // aim | flight | result
    aim: 4, // zona bidikan (indeks PEN_ZONES)
    dive: 4, // zona selaman kiper
    ballT: 0,
    msg: '',
    msgT: 0,
    done: false,
    winner: -1,
  };
  G.mode = 'penalties';
  G.log.push({ min: 0, text: 'Adu penalti dimulai! Garuda menendang duluan.' });
}

// Zona yang diklik mouse (atau -1 bila di luar gawang): uji persegi panjang
// sesuai ukuran zona baru (180x130).
export function zoneAt(x, y) {
  for (let i = 0; i < PEN_ZONES.length; i++) {
    const z = PEN_ZONES[i];
    if (Math.abs(x - z.x) <= 95 && Math.abs(y - z.y) <= 70) return i;
  }
  return -1;
}

// Selesaikan satu tendangan: bandingkan zona bidikan dan zona selaman kiper.
function resolveKick(G) {
  const pen = G.pen;
  const shootingTeam = pen.turn;
  const z = PEN_ZONES[pen.aim];
  let result = 'goal';
  // Tendangan ke sudut atas lebih sulit diselamatkan, tapi bisa melambung.
  if (pen.dive === pen.aim) result = 'save';
  else if (z.row === 1 && Math.random() < 0.12) result = 'miss';
  pen.kicks.push({ team: shootingTeam, result });
  if (result === 'goal') pen.score[shootingTeam]++;
  const shooter = shootingTeam === 0 ? 'Rizky' : 'Raka';
  const keeper = shootingTeam === 0 ? 'Danu' : 'Gilang';
  pen.msg = result === 'goal' ? `GOL! ${shooter} menaklukkan ${keeper}!`
    : result === 'save' ? `DISELAMATKAN! ${keeper} membaca arah bola!`
    : `MELAMBUNG! ${shooter} menendang ke atas mistar!`;
  pen.msgT = 1.4;
  pen.phase = 'result';
  if (result === 'goal' && G.onGoal) G.onGoal(G, shootingTeam);
  G.crowd.excite = result === 'goal' ? 1 : 0.25;
}

// Giliran berikutnya, atau selesai bila sudah 5 ronde (atau sudah pasti menang).
function nextKick(G) {
  const pen = G.pen;
  pen.turn = 1 - pen.turn;
  if (pen.turn === 0) pen.round++;
  pen.phase = 'aim';
  pen.aim = 4;
  pen.dive = 4;
  pen.ballT = 0;
  if (pen.round > 5) return finishPenalties(G);
  // Cek kemenangan dini (selisih tak terkejar).
  const played = [0, 0];
  const left = [0, 0];
  for (const k of pen.kicks) played[k.team]++;
  for (let t = 0; t < 2; t++) left[t] = 5 - played[t];
  if (pen.score[0] > pen.score[1] + left[1] || pen.score[1] > pen.score[0] + left[0]) {
    return finishPenalties(G);
  }
}

function finishPenalties(G) {
  const pen = G.pen;
  pen.done = true;
  pen.phase = 'result';
  if (pen.score[0] === pen.score[1]) {
    // Seri: sudden death satu tendangan lagi.
    pen.round = 6;
    pen.done = false;
    pen.phase = 'aim';
    pen.turn = 0;
    pen.msg = 'SERI! Sudden death — satu tendangan penentu!';
    pen.msgT = 1.6;
    return;
  }
  pen.winner = pen.score[0] > pen.score[1] ? 0 : 1;
  pen.msg = `${TEAMS[pen.winner].name} menang adu penalti ${pen.score[0]}-${pen.score[1]}!`;
  pen.msgT = 99;
  G.log.push({ min: 0, text: pen.msg });
}

// Update tiap frame: input bidikan/selaman, animasi bola, hitung hasil.
export function updatePenalties(G, dt, input) {
  const pen = G.pen;
  if (!pen || pen.done) return;
  if (pen.phase === 'aim') {
    if (input.mouseClicked) {
      const z = zoneAt(input.mouse.x, input.mouse.y);
      if (z >= 0) {
        if (pen.turn === 0) pen.aim = z; else pen.dive = z;
      }
    }
    if (input.confirm) {
      if (pen.turn === 0) {
        // Pemain menendang: kiper lawan menyelam acak.
        pen.dive = (Math.random() * 6) | 0;
      } else {
        // Pemain jadi kiper: penendang lawan membidik acak.
        pen.aim = (Math.random() * 6) | 0;
      }
      pen.phase = 'flight';
      pen.ballT = 0;
    }
  } else if (pen.phase === 'flight') {
    pen.ballT += dt;
    if (pen.ballT > 0.45) resolveKick(G);
  } else if (pen.phase === 'result') {
    // msgT dihitung mundur oleh main.js (sekali per frame); di sini hanya cek.
    if (pen.msgT <= 0) nextKick(G);
  }
}

// Pindah bidikan dengan panah (dipanggil dari main saat tombol ditekan).
export function penAimMove(G, dx, dy) {
  const pen = G.pen;
  if (!pen || pen.phase !== 'aim') return;
  const z = PEN_ZONES[pen.turn === 0 ? pen.aim : pen.dive];
  let col = Math.max(0, Math.min(2, z.col + dx));
  let row = Math.max(0, Math.min(1, z.row + dy));
  const idx = PEN_ZONES.findIndex((q) => q.col === col && q.row === row);
  if (pen.turn === 0) pen.aim = idx; else pen.dive = idx;
}

// Arena adu penalti: tribun padat, gawang besar, zona bidikan,
// kiper + penendang besar, dan papan skor tendangan.
export function drawPenalties(ctx, G, mouse) {
  const pen = G.pen;
  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, 1280, 720);
  const exc = G.crowd ? G.crowd.excite : 0;
  for (const d of PEN_CROWD) {
    const jump = exc > 0.05 ? Math.abs(Math.sin(G.t * 9 + d.ph)) * exc * 6 : 0;
    ctx.fillStyle = d.c;
    ctx.fillRect(d.x, d.y - jump, 5, 5);
  }
  drawStadiumLights(ctx, G.t);
  ctx.font = 'bold 13px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  PEN_ADS.forEach(([txt, bg, fg], i) => {
    const x = 130 + i * 175;
    ctx.fillStyle = bg;
    ctx.fillRect(x, 138, 165, 16);
    ctx.fillStyle = fg;
    ctx.fillText(txt, x + 82, 146);
  });
  // Skor adu penalti + strip info ronde.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px Arial';
  ctx.fillText(`ADU PENALTI   ${pen.score[0]} - ${pen.score[1]}`, 640, 192);
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = '#FFD21F';
  const turnTxt = pen.done ? 'SELESAI' : pen.turn === 0
    ? `Ronde ${pen.round} • Garuda ${pen.score[0]}-${pen.score[1]} Singa • Rizky menendang`
    : `Ronde ${pen.round} • Garuda ${pen.score[0]}-${pen.score[1]} Singa • Raka menendang — kamu jadi kiper!`;
  ctx.fillText(turnTxt, 640, 220);
  ctx.font = '14px Arial';
  ctx.fillStyle = '#BDC3C7';
  ctx.fillText('Klik zona gawang atau panah + Spasi untuk menendang / menyelam', 640, 244);
  // Gawang BESAR (600x310) dengan jaring.
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(340, 270, 600, 10);
  ctx.fillRect(340, 270, 10, 310);
  ctx.fillRect(930, 270, 10, 310);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let x = 350; x < 930; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, 280); ctx.lineTo(x, 580); ctx.stroke();
  }
  for (let y = 290; y < 580; y += 20) {
    ctx.beginPath(); ctx.moveTo(350, y); ctx.lineTo(930, y); ctx.stroke();
  }
  // Zona bidikan (sorot zona saat fase aim).
  if (pen.phase === 'aim' && !pen.done) {
    const sel = pen.turn === 0 ? pen.aim : pen.dive;
    PEN_ZONES.forEach((z, i) => {
      ctx.fillStyle = i === sel ? 'rgba(255,210,31,0.45)' : 'rgba(255,255,255,0.10)';
      ctx.fillRect(z.x - 90, z.y - 65, 180, 130);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.strokeRect(z.x - 90, z.y - 65, 180, 130);
    });
  }
  // Kiper besar: berdiri tengah saat aim, menyelam ke zona dive saat flight/result.
  const kd = pen.phase === 'aim' ? { x: 640, y: 425 } : PEN_ZONES[pen.dive];
  const kx = pen.phase === 'aim' ? 640 : kd.x;
  const ky = pen.phase === 'aim' ? 425 : kd.y + 10;
  ctx.fillStyle = TEAMS[1 - pen.turn].color;
  ctx.beginPath();
  ctx.arc(kx, ky, 34, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 18px Arial';
  ctx.fillText('1', kx, ky + 1); // kedua kiper bernomor punggung 1
  // Penendang (hanya saat aim): berdiri di belakang bola.
  if (pen.phase === 'aim' && !pen.done) {
    ctx.fillStyle = TEAMS[pen.turn].color;
    ctx.beginPath();
    ctx.arc(640, 695, 19, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Arial';
    ctx.fillText('9', 640, 696);
  }
  // Bola: di titik penalti saat aim, melayang ke zona aim saat flight,
  // lalu diam di zona aim saat hasil.
  const az = PEN_ZONES[pen.aim];
  const bt = pen.phase === 'aim' ? 0 : pen.phase === 'flight' ? Math.min(1, pen.ballT / 0.45) : 1;
  const bx = 640 + (az.x - 640) * bt;
  const by = 645 + (az.y - 645) * bt;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(bx, by, 13, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Riwayat tendangan: lingkaran per ronde.
  pen.kicks.forEach((k, i) => {
    const x = 480 + i * 30;
    const y = 612;
    ctx.fillStyle = k.result === 'goal' ? '#2ECC71' : k.result === 'save' ? '#E74C3C' : '#F39C12';
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px Arial';
    ctx.fillText(k.team === 0 ? 'G' : 'S', x, y + 1);
  });
  // Pesan hasil tendangan.
  if (pen.msg && pen.msgT > 0) {
    ctx.fillStyle = '#FFD21F';
    ctx.font = 'bold 26px Arial';
    ctx.fillText(pen.msg, 640, 655);
  }
  if (pen.done) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '18px Arial';
    ctx.fillText('Enter — main lagi     Esc — menu utama', 640, 695);
  }
}

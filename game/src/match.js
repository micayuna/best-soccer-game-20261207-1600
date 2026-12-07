// match.js — jam pertandingan, skor, pencetak gol, pelanggaran,
// kartu, restart (lemparan, sudut, tendangan gawang), kick-off ulang.
import { PITCH } from './pitch.js';
import { TEAMS, keeperOf, nearestOutfield } from './teams.js';
import { resetBallForKickoff } from './ball.js';

// Tambah baris komentar pertandingan dengan menit saat ini.
export function addLog(G, text) {
  const m = Math.max(0, Math.floor(G.min));
  G.log.push({ min: m, text });
  if (G.log.length > 40) G.log.shift();
}

// Jam berjalan: 1 detik nyata = 1 menit pertandingan.
// Babak 1: 0-90, babak 2: 90-180, lalu full-time.
export function tickClock(G, dt) {
  if (G.mode !== 'kickoff' || G.freeze > 0) return;
  G.min += dt;
  if (G.half === 1 && G.min >= 90) {
    G.half = 2;
    G.min = 90;
    addLog(G, 'Babak kedua dimulai!');
    G.kickMsg = 'BABAK KEDUA';
    G.kickMsgT = 2;
    if (G.onWhistle) G.onWhistle(G, 'half');
  }
  if (G.min >= 180) {
    G.min = 180;
    G.mode = 'fulltime';
    computeMotm(G);
    addLog(G, 'Peluit panjang — pertandingan berakhir!');
    if (G.onWhistle) G.onWhistle(G, 'full');
  }
}

function computeMotm(G) {
  let best = null;
  let bs = -1;
  for (const p of G.players) {
    if (p.off) continue;
    // Gol berbobot 3, penyelamatan kiper berbobot 2.
    const s = p.goals * 3 + (p.saves || 0) * 2;
    if (s > bs) { bs = s; best = p; }
  }
  G.motm = best;
}

// Gol! Catat skor, pencetak gol, sorakan penonton, lalu kick-off ulang.
export function goalScored(G, team) {
  const b = G.ball;
  const scorer = b.owner || b.lastTeam === team ? lastTouchPlayer(G, team) : null;
  G.score[team]++;
  const m = Math.max(1, Math.floor(G.min));
  const name = scorer ? scorer.name : TEAMS[team].short;
  if (scorer) scorer.goals++;
  G.scorers.push({ min: m, name, team });
  if (G.shotOnTargetPending !== undefined && G.shotOnTargetPending !== null) {
    G.onTarget[team]++;
    G.shotOnTargetPending = null;
  }
  addLog(G, `GOL! ${name} (${TEAMS[team].short}) — ${G.score[0]}-${G.score[1]}`);
  G.crowd.excite = 1;
  G.camShake = 0.35;
  G.kickMsg = `GOL! ${TEAMS[team].short} ${G.score[0]}-${G.score[1]}`;
  G.kickMsgT = 2.2;
  if (G.onGoal) G.onGoal(G, team);
  // Kembalikan semua pemain ke formasi, tim kebobolan kick-off.
  resetPositions(G);
  resetBallForKickoff(G, 1 - team);
  G.freeze = 1.4;
}

function lastTouchPlayer(G, team) {
  const b = G.ball;
  let best = null;
  let bd = Infinity;
  for (const p of G.players) {
    if (p.team !== team || p.off) continue;
    const d = (p.x - b.x) ** 2 + (p.y - b.y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// Semua pemain kembali ke posisi formasi awal.
export function resetPositions(G) {
  for (const p of G.players) {
    p.x = p.hx;
    p.y = p.hy;
    p.vx = 0;
    p.vy = 0;
  }
}

// Pelanggaran: tekel dari belakang. Kartu: pelanggaran ke-2 = kuning,
// kuning ke-2 = merah (pemain keluar). Tendangan bebas untuk tim korban.
export function commitFoul(G, def, carrier) {
  const b = G.ball;
  const fx = b.x;
  const fy = b.y;
  const victimTeam = carrier.team;
  G.fouls[def.team]++;
  def.fouls++;
  let cardMsg = '';
  if (def.fouls >= 3 && def.card !== 'R') {
    def.card = 'R';
    def.off = true;
    G.cards.push({ name: def.name, team: def.team, kind: 'R', min: Math.floor(G.min) });
    cardMsg = `KARTU MERAH! ${def.name} keluar lapangan!`;
    if (G.ball.owner === def) G.ball.owner = null;
  } else if (def.fouls >= 2 && def.card !== 'Y') {
    def.card = 'Y';
    G.cards.push({ name: def.name, team: def.team, kind: 'Y', min: Math.floor(G.min) });
    cardMsg = `Kartu kuning untuk ${def.name}.`;
  } else {
    cardMsg = `Pelanggaran oleh ${def.name}.`;
  }
  addLog(G, `${cardMsg} Tendangan bebas ${TEAMS[victimTeam].short}.`);
  G.kickMsg = 'PELANGGARAN!';
  G.kickMsgT = 1.6;
  if (G.onWhistle) G.onWhistle(G, 'foul');
  // Tendangan bebas: bola di titik pelanggaran, pemain terdekat korban menguasai.
  b.x = Math.max(PITCH.x0 + 20, Math.min(PITCH.x1 - 20, fx));
  b.y = Math.max(PITCH.y0 + 20, Math.min(PITCH.y1 - 20, fy));
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  b.target = null;
  b.owner = nearestOutfield(G.players, victimTeam, b.x, b.y);
  b.lastTeam = victimTeam;
  G.freeze = 1.0;
}

// Bola keluar lapangan: lemparan ke dalam, tendangan sudut, tendangan gawang.
// Dipanggil tiap frame saat bola tidak dimiliki siapa pun.
export function checkBounds(G) {
  const b = G.ball;
  if (b.owner) return;
  const p = PITCH;
  const other = 1 - b.lastTeam;
  // Tembakan yang keluar tanpa gol/selamatan bukan tepat sasaran.
  const clearPending = () => { G.shotOnTargetPending = null; };
  // Keluar atas / bawah = lemparan ke dalam untuk tim lawan sentuhan terakhir.
  if (b.y < p.y0 || b.y > p.y1) {
    b.y = b.y < p.y0 ? p.y0 + 6 : p.y1 - 6;
    b.x = Math.max(p.x0 + 30, Math.min(p.x1 - 30, b.x));
    b.vx = 0; b.vy = 0;
    b.owner = nearestOutfield(G.players, other, b.x, b.y);
    if (b.owner) { b.owner.x = b.x; b.owner.y = b.y; }
    b.lastTeam = other;
    addLog(G, `Lemparan ke dalam ${TEAMS[other].short}.`);
    clearPending();
    G.freeze = 0.7;
    return;
  }
  // Keluar garis gawang di luar mulut gawang.
  if (b.x < p.x0 || b.x > p.x1) {
    const leftSide = b.x < p.x0;
    const isCorner = (leftSide && b.lastTeam === 0) || (!leftSide && b.lastTeam === 1);
    if (isCorner) {
      // Tendangan sudut untuk tim penyerang.
      const cx = leftSide ? p.x0 + 14 : p.x1 - 14;
      const cy = b.y < PITCH.cy ? p.y0 + 14 : p.y1 - 14;
      b.x = cx; b.y = cy;
      b.vx = 0; b.vy = 0;
      b.owner = nearestOutfield(G.players, b.lastTeam, cx, cy);
      if (b.owner) { b.owner.x = cx; b.owner.y = cy; }
      addLog(G, `Tendangan sudut ${TEAMS[b.lastTeam].short}!`);
    } else {
      // Tendangan gawang: kiper tim bertahan menguasai bola.
      const k = keeperOf(G.players, leftSide ? 0 : 1);
      b.x = leftSide ? p.x0 + 120 : p.x1 - 120;
      b.y = PITCH.cy;
      b.vx = 0; b.vy = 0;
      b.owner = k;
      if (k) { k.x = b.x; k.y = b.y; }
      b.lastTeam = k ? k.team : other;
      addLog(G, `Tendangan gawang ${TEAMS[leftSide ? 0 : 1].short}.`);
    }
    clearPending();
    G.freeze = 0.7;
  }
}

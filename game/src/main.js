// main.js — game loop, mode (title/kickoff/penalties/pause/fulltime),
// wiring input ke aksi, dan render tiap frame.
// Garuda Jakarta vs Singa Bandung — sepak bola 6v6, 2D top-down.
import './celebration.js';
import './tournament.js';
import './referee.js';
import { createTournament } from './tournament.js';
import { updateReferee, drawReferee, resetReferee } from './referee.js';
import { W, H, PITCH, initCrowd, drawCrowd, drawStadiumLights, drawAdBoards, drawPitch, drawGoals } from './pitch.js';
import { TEAMS, makePlayers, useAwayTeam, teamIndexByName } from './teams.js';
import { makeBall, updateBall, shootBall, passBall, passToward, drawBall, resetBallForKickoff } from './ball.js';
import { moveActivePlayer, switchPlayer, tryTackle, tickCooldowns, drawPlayers } from './players.js';
import { runAI } from './ai.js';
import { updateKeeper } from './goalkeeper.js';
import { tickClock, goalScored, checkBounds, addLog, resetPositions, commitFoul } from './match.js';
import { keys, mouse, initInput, justPressed, consumeClick, aimDirection } from './input.js';
import { ensureAudio, crowdCheer, whistle, kickSound, setMuted, isMuted } from './audio.js';
import { drawScoreboard, drawMatchInfo, drawCommentary, drawCenterMessage, drawTitle, drawPause, drawFullTime } from './hud.js';
import { startPenalties, updatePenalties, drawPenalties, penAimMove, zoneAt } from './penalties.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  return {
    mode: 'title',
    prevMode: 'title',
    menuSel: 0,
    t: 0,
    min: 0,
    half: 1,
    score: [0, 0],
    players: makePlayers(),
    ball: makeBall(),
    poss: [0, 0],
    shots: [0, 0],
    onTarget: [0, 0],
    fouls: [0, 0],
    scorers: [],
    cards: [],
    log: [{ min: 0, text: 'Selamat datang di Stadion Gelora Garuda!' }],
    crowd: { excite: 0, dots: initCrowd() },
    keep: ['HOLD_LINE', 'HOLD_LINE'],
    active: 5, // Rizky #9, penyerang Garuda
    kickMsg: '',
    kickMsgT: 0,
    freeze: 0,
    pen: null,
    muted: false,
    demo: null,
    motm: null,
    camShake: 0,
    shotOnTargetPending: null,
    onGoal: null,
    onWhistle: null,
    onGoalSave: null,
    awayTeam: 1, // indeks susunan tim tamu (1 Singa, 2 Macan, 3 Elang, 4 Banteng)
    tournament: null, // objek Piala Garuda (createTournament) bila mode turnamen
    difficulty: 'pro', // pemula | pro | legenda
    diffSel: 1, // indeks pilihan kesulitan di layar judul (0/1/2)
    shotCharge: null, // {shooter, t} saat tahan K/L untuk charge tembakan
  };
}

let G = newGame();

// Hubungkan efek suara ke kejadian pertandingan.
G.onGoal = (g) => { crowdCheer(); whistle('start'); };
G.onWhistle = (g, kind) => { whistle(kind); };
G.onGoalSave = (g, team) => { g.crowd.excite = Math.max(g.crowd.excite, 0.4); };

// Mulai kick-off: reset laga, peluit awal, bola di tengah.
// opts: {tournament} = lanjutkan turnamen yang sudah ada (final),
// {tournamentNew: true, difficulty} = mulai Piala Garuda baru.
function startKickoff(opts) {
  const keepTour = opts && opts.tournament ? opts.tournament : null;
  const diff = keepTour ? keepTour.difficulty
    : (opts && opts.difficulty) || 'pro';
  G = newGame();
  resetReferee();
  G.onGoal = (g) => { crowdCheer(); whistle('start'); };
  G.onWhistle = (g, kind) => { whistle(kind); };
  G.onGoalSave = (g, team) => { g.crowd.excite = Math.max(g.crowd.excite, 0.4); };
  G.difficulty = diff;
  G.diffSel = ['pemula', 'pro', 'legenda'].indexOf(diff);
  if (G.diffSel < 0) G.diffSel = 1;
  if (keepTour || (opts && opts.tournamentNew)) {
    // Mode Piala Garuda: lawan = tim turnamen yang sedang dihadapi.
    const tour = keepTour || createTournament(diff);
    G.tournament = tour;
    const idx = teamIndexByName(tour.opponent);
    useAwayTeam(idx);
    G.players = makePlayers(idx);
    G.awayTeam = idx;
    addLog(G, `Piala Garuda — ${tour.stage === 'final' ? 'FINAL' : 'SEMIFINAL'}: Garuda Jakarta vs ${tour.opponent}.`);
  } else {
    useAwayTeam(1);
    G.awayTeam = 1;
  }
  G.mode = 'kickoff';
  G.ball.owner = G.players[5]; // Rizky kick-off
  G.ball.lastTeam = 0;
  G.kickMsg = 'KICK-OFF!';
  G.kickMsgT = 1.6;
  addLog(G, `Kick-off! Garuda Jakarta vs ${TEAMS[1].name}.`);
  whistle('start');
  applyDemo();
}

// Demo hooks (state asli game, bukan render palsu).
function applyDemo() {
  const q = new URLSearchParams(location.search);
  if (q.get('demo') === 'penalties') {
    startPenalties(G);
    return;
  }
  if (q.get('demo') === '1') {
    G.demo = 'match';
    G.min = 63;
    G.half = 2;
    G.score = [1, 1];
    G.scorers = [
      { min: 23, name: 'Rizky', team: 0 },
      { min: 51, name: 'Raka', team: 1 },
    ];
    // Statistik awal yang konsisten dengan skor preset 1-1: kedua gol itu
    // tercatat sebagai tembakan tepat sasaran; penguasaan awal 55%-45%.
    G.shots = [3, 2];
    G.onTarget = [2, 1];
    G.poss = [35, 28];
    const rzk = G.players.find((p) => p.name === 'Rizky');
    const rak = G.players.find((p) => p.name === 'Raka');
    if (rzk) rzk.goals = 1;
    if (rak) rak.goals = 1;
    // Bola dekat gawang Singa, dikuasai Rizky — momen serangan.
    const rizky = G.players[5];
    rizky.x = 1020; rizky.y = 350;
    G.ball.owner = rizky;
    G.ball.lastTeam = 0;
    addLog(G, "Rizky membawa bola ke kotak penalti Singa!");
  }
  if (q.get('demo') === 'goal') {
    // Momen perayaan gol (celebration.js memicu banner otomatis).
    G.demo = 'match';
    G.min = 67;
    G.half = 2;
    G.score = [1, 0];
    G.scorers = [{ min: 67, name: 'Rizky', team: 0 }];
    G.shots = [5, 2];
    G.onTarget = [3, 1];
    G.poss = [40, 25];
    const rzk = G.players.find((p) => p.name === 'Rizky');
    if (rzk) rzk.goals = 1;
    const rizky = G.players[5];
    rizky.x = 1020; rizky.y = 350;
    G.ball.owner = rizky;
    G.ball.lastTeam = 0;
    addLog(G, "GOL! Rizky membawa Garuda memimpin!");
  }
  if (q.get('demo') === 'foul') {
    // Momen pelanggaran: wasit berlari ke titik pelanggaran + kartu kuning.
    G.demo = 'foul';
    G.min = 70;
    G.half = 2;
    G.score = [1, 1];
    G.scorers = [
      { min: 23, name: 'Rizky', team: 0 },
      { min: 51, name: 'Raka', team: 1 },
    ];
    G.shots = [4, 3];
    G.onTarget = [2, 1];
    G.poss = [40, 30];
    const rizky = G.players[5];
    const bagas = G.players.find((p) => p.name === 'Bagas');
    if (rizky) { rizky.x = 900; rizky.y = 340; }
    if (bagas) { bagas.x = 878; bagas.y = 356; }
    if (rizky) {
      G.ball.owner = rizky;
      G.ball.lastTeam = 0;
      G.ball.x = rizky.x;
      G.ball.y = rizky.y;
    }
    // Kartu kuning: ini pelanggaran ke-2 Bagas (1 sudah dicatat).
    if (bagas && rizky) {
      bagas.fouls = 1;
      try { commitFoul(G, bagas, rizky); } catch (e) {}
    }
  }
}

// Satu frame mode kick-off: input, gerak, AI, kiper, bola, jam.
function updateKickoff(dt) {
  updateReferee(G, dt);
  if (G.freeze > 0) { G.freeze -= dt; }
  // Jeda / bisu.
  if (justPressed('p') || justPressed('escape')) {
    G.prevMode = 'kickoff';
    G.mode = 'pause';
    return;
  }
  if (justPressed('m')) { setMuted(!isMuted()); G.muted = isMuted(); }
  if (G.freeze > 0) return;
  // Ganti pemain aktif.
  if (justPressed('tab') || justPressed('q')) switchPlayer(G);
  // Klik mouse selalu dikonsumsi tiap frame (jangan sampai basi).
  const click = consumeClick();
  // Operan / tembak / operan klik mouse.
  const carrier = G.ball.owner;
  const userHasBall = carrier && carrier.team === 0 && !G.demo;
  if (userHasBall) {
    if (justPressed(' ') || justPressed('j')) {
      const mate = bestPassTarget(G, carrier);
      if (mate) { passBall(G, carrier, mate); kickSound(4); }
    }
    // Tembak charge: tahan K/L — bar SHOT POWER naik; lepas untuk menembak.
    if ((justPressed('k') || justPressed('l')) && !G.shotCharge) {
      G.shotCharge = { shooter: carrier, t: 0 };
      G.ball.power = 0.1;
    }
    if (click) {
      if (passToward(G, carrier, click.x, click.y)) kickSound(4);
    }
  }
  // Update charge tembakan: naik selagi tombol ditahan, tembak saat dilepas.
  if (G.shotCharge) {
    const ch = G.shotCharge;
    const stillHeld = keys.has('k') || keys.has('l');
    const stillHasBall = G.ball.owner === ch.shooter;
    if (!stillHeld || !stillHasBall) {
      if (stillHasBall && stillHeld === false) {
        const aim = aimDirection();
        const gy = PITCH.cy + aim.dy * 60;
        // Ketukan cepat tetap menghasilkan tembakan layak (lantai 0,45).
        const power = Math.max(0.45, Math.min(1, 0.1 + ch.t / 0.9));
        shootBall(G, ch.shooter, gy, power);
        kickSound(9);
        addLog(G, `${ch.shooter.name} melepaskan tembakan!`);
      }
      G.ball.power = 0;
      G.shotCharge = null;
    } else {
      ch.t += dt;
      G.ball.power = Math.min(1, 0.1 + ch.t / 0.9);
    }
  }
  // Tekel: pemain aktif menabrak pembawa bola lawan saat sprint.
  const ap = G.players[G.active];
  if (!G.demo && G.ball.owner && G.ball.owner.team === 1 && ap && !ap.off) {
    const d = Math.hypot(ap.x - G.ball.owner.x, ap.y - G.ball.owner.y);
    if (d < 17 && keys.has('shift')) tryTackle(G, ap, G.ball.owner);
  }
  moveActivePlayer(G, keys, dt);
  runAI(G, dt);
  updateKeeper(G, 0, dt);
  updateKeeper(G, 1, dt);
  updateBall(G, dt);
  checkBounds(G);
  tickCooldowns(G, dt);
  // Penguasaan bola + jam.
  if (G.ball.owner) G.poss[G.ball.owner.team] += dt;
  else if (G.ball.lastTeam !== undefined) G.poss[G.ball.lastTeam] += dt * 0.5;
  tickClock(G, dt);
  if (G.kickMsgT > 0) G.kickMsgT -= dt;
  if (G.camShake > 0) G.camShake -= dt;
  G.crowd.excite = Math.max(0, G.crowd.excite - dt * 0.25);
}

// Rekan terbaik untuk operan: searah hadap, terbuka, dan maju.
function bestPassTarget(G, passer) {
  const aim = aimDirection();
  let best = null;
  let bs = -Infinity;
  for (const p of G.players) {
    if (p.team !== passer.team || p === passer || p.off) continue;
    const dx = p.x - passer.x;
    const dy = p.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    let score = -d * 0.5;
    if (aim.dx !== 0 || aim.dy !== 0) score += ((dx * aim.dx + dy * aim.dy) / d) * 120;
    score += (p.x - passer.x) * (passer.team === 0 ? 0.3 : -0.3);
    if (score > bs) { bs = score; best = p; }
  }
  return best;
}

// Update menu judul: 3 mode + pemilih kesulitan (panah kiri/kanan).
const DIFF_KEYS = ['pemula', 'pro', 'legenda'];
function updateTitle() {
  if (justPressed('arrowup') || justPressed('w')) G.menuSel = (G.menuSel + 2) % 3;
  if (justPressed('arrowdown') || justPressed('s')) G.menuSel = (G.menuSel + 1) % 3;
  if (justPressed('arrowleft') || justPressed('a')) {
    G.diffSel = (G.diffSel + 2) % 3;
    G.difficulty = DIFF_KEYS[G.diffSel];
  }
  if (justPressed('arrowright') || justPressed('d')) {
    G.diffSel = (G.diffSel + 1) % 3;
    G.difficulty = DIFF_KEYS[G.diffSel];
  }
  if (justPressed('enter') || justPressed('1') || (G.menuSel === 0 && justPressed(' '))) {
    ensureAudio();
    if (G.menuSel === 1) {
      G = newGame();
      G.onGoal = (g) => { crowdCheer(); };
      startPenalties(G);
    } else if (G.menuSel === 2) {
      startKickoff({ tournamentNew: true, difficulty: G.difficulty });
    } else {
      startKickoff({ difficulty: G.difficulty });
    }
  }
  if (justPressed('2')) {
    ensureAudio();
    G = newGame();
    G.onGoal = (g) => { crowdCheer(); };
    startPenalties(G);
  }
  if (justPressed('3')) {
    ensureAudio();
    startKickoff({ tournamentNew: true, difficulty: G.difficulty });
  }
  if (justPressed('m')) { setMuted(!isMuted()); G.muted = isMuted(); }
}

// Update layar jeda.
function updatePause() {
  if (justPressed('p') || justPressed('escape')) G.mode = G.prevMode;
  if (justPressed('t')) { G = newGame(); G.onGoal = (g) => { crowdCheer(); }; }
  if (justPressed('m')) { setMuted(!isMuted()); G.muted = isMuted(); }
}

// Update layar full-time: Enter lanjut (final Piala Garuda bila lolos).
function updateFullTime() {
  if (justPressed('enter') || justPressed(' ')) {
    if (G.tournament && G.tournament.active && G.tournament.stage === 'final') {
      startKickoff({ tournament: G.tournament });
    } else {
      startKickoff();
    }
  }
  if (justPressed('escape')) { G = newGame(); G.onGoal = (g) => { crowdCheer(); }; }
}

// Update mode adu penalti: panah pindah bidikan, Spasi/klik konfirmasi.
function updatePenMode(dt) {
  if (justPressed('p') || justPressed('escape')) {
    G.prevMode = 'penalties';
    G.mode = 'pause';
    return;
  }
  if (justPressed('m')) { setMuted(!isMuted()); G.muted = isMuted(); }
  if (G.pen && G.pen.done) {
    if (justPressed('enter') || justPressed(' ')) { G = newGame(); G.onGoal = (g) => { crowdCheer(); }; startPenalties(G); }
    if (justPressed('escape')) { G = newGame(); G.onGoal = (g) => { crowdCheer(); }; }
    return;
  }
  if (justPressed('arrowleft') || justPressed('a')) penAimMove(G, -1, 0);
  if (justPressed('arrowright') || justPressed('d')) penAimMove(G, 1, 0);
  if (justPressed('arrowup') || justPressed('w')) penAimMove(G, 0, -1);
  if (justPressed('arrowdown') || justPressed('s')) penAimMove(G, 0, 1);
  const click = consumeClick();
  const confirm = justPressed(' ') || justPressed('enter') || click !== null;
  updatePenalties(G, dt, {
    mouseClicked: click !== null,
    mouse: click || mouse,
    confirm,
  });
  if (G.pen && G.pen.msgT > 0) G.pen.msgT -= dt;
}

// Render satu frame sesuai mode.
function render() {
  ctx.save();
  if (G.camShake > 0) {
    ctx.translate((Math.random() - 0.5) * G.camShake * 20, (Math.random() - 0.5) * G.camShake * 20);
  }
  ctx.fillStyle = '#0A1020';
  ctx.fillRect(-20, -20, W + 40, H + 40);
  if (G.mode === 'penalties') {
    drawPenalties(ctx, G, mouse);
    ctx.restore();
    return;
  }
  if (G.mode === 'pause' && G.prevMode === 'penalties') {
    drawPenalties(ctx, G, mouse);
    drawPause(ctx);
    ctx.restore();
    return;
  }
  drawStadiumLights(ctx, G.t);
  drawCrowd(ctx, G.crowd.dots, G.t, G.crowd.excite);
  drawAdBoards(ctx);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, G);
  drawBall(ctx, G.ball);
  drawReferee(ctx, G);
  if (G.mode === 'title') drawTitle(ctx, G);
  else {
    drawScoreboard(ctx, G);
    drawMatchInfo(ctx, G);
    drawCommentary(ctx, G);
    drawCenterMessage(ctx, G);
    if (G.mode === 'pause') drawPause(ctx);
    if (G.mode === 'fulltime') drawFullTime(ctx, G);
  }
  ctx.restore();
}

// Game loop: delta dibatasi agar tab yang ditinggal tidak melompat.
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.t += dt;
  if (G.mode === 'title') updateTitle();
  else if (G.mode === 'kickoff') updateKickoff(dt);
  else if (G.mode === 'penalties') updatePenMode(dt);
  else if (G.mode === 'pause') updatePause();
  else if (G.mode === 'fulltime') updateFullTime();
  // Pemain aktif mengikuti pemilik bola dari tim kandang.
  if (G.mode === 'kickoff' && G.ball.owner && G.ball.owner.team === 0 && !G.demo) {
    G.active = G.players.indexOf(G.ball.owner);
  }
  render();
  requestAnimationFrame(loop);
}

initInput(canvas);
canvas.focus();
// Demo langsung masuk laga tanpa lewat menu judul.
const q = new URLSearchParams(location.search);
if (q.get('demo') === '1' || q.get('demo') === 'penalties' || q.get('demo') === 'goal' || q.get('demo') === 'foul') {
  ensureAudio();
  startKickoff();
}
requestAnimationFrame(loop);

// tournament.js — mode turnamen "Piala Garuda": semifinal vs Macan Surabaya,
// final vs pemenang Elang Medan vs Banteng Semarang, plus pilihan
// kesulitan Pemula / Pro / Legenda (kecepatan + pressing AI).
export const TOURNAMENT_TEAMS = [
  { name: 'Macan Surabaya', short: 'MACAN', color: '#F59E0B' },
  { name: 'Elang Medan', short: 'ELANG', color: '#059669' },
  { name: 'Banteng Semarang', short: 'BANTENG', color: '#7C3AED' },
];
export const DIFFICULTY = {
  pemula: { label: 'Pemula', aiSpeed: 0.8, aiPress: 0.6, keeper: 0.8 },
  pro: { label: 'Pro', aiSpeed: 1.0, aiPress: 1.0, keeper: 1.0 },
  legenda: { label: 'Legenda', aiSpeed: 1.22, aiPress: 1.35, keeper: 1.2 },
};
export function difficultySettings(name) {
  return DIFFICULTY[name] || DIFFICULTY.pro;
}
export function createTournament(difficulty) {
  return {
    active: true, stage: 'semifinal', opponent: 'Macan Surabaya',
    difficulty: difficulty || 'pro', otherSemi: null, out: false, champion: false,
  };
}
export function simulateOtherSemi() {
  const win = Math.random() < 0.5 ? 'Elang Medan' : 'Banteng Semarang';
  const a = 1 + Math.floor(Math.random() * 2);
  const b = Math.floor(Math.random() * 2);
  const loser = win === 'Elang Medan' ? 'Banteng Semarang' : 'Elang Medan';
  const display = win === 'Elang Medan'
    ? 'Elang Medan ' + a + ' - ' + b + ' Banteng Semarang'
    : 'Elang Medan ' + b + ' - ' + a + ' Banteng Semarang';
  return { winner: win, score: a + '-' + b, loser: loser, display: display };
}
export function advanceTournament(t, won) {
  if (!t || !t.active) return t;
  if (!won) { t.out = true; t.active = false; return t; }
  if (t.stage === 'semifinal') {
    t.otherSemi = simulateOtherSemi();
    t.stage = 'final'; t.opponent = t.otherSemi.winner;
  } else if (t.stage === 'final') {
    t.stage = 'champion'; t.champion = true;
  }
  return t;
}
export function tournamentLabel(t) {
  if (!t) return '';
  if (t.stage === 'semifinal') return 'SEMIFINAL \u2022 Piala Garuda';
  if (t.stage === 'final') return 'FINAL \u2022 Piala Garuda';
  return 'JUARA \u2022 Piala Garuda';
}
export function drawBracket(ctx, x, y, w, h, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,15,30,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FBBF24'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText('PIALA GARUDA', x + w / 2, y + 20);
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#FFFFFF';
  const semi1 = 'SF1  Garuda Jakarta vs Macan Surabaya';
  const semi2 = t && t.otherSemi
    ? 'SF2  ' + t.otherSemi.display
    : 'SF2  Elang Medan vs Banteng Semarang';
  ctx.fillText(semi1, x + w / 2, y + 48);
  ctx.fillText(semi2, x + w / 2, y + 72);
  ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 13px sans-serif';
  const fin = t && t.stage === 'final'
    ? 'FINAL  Garuda Jakarta vs ' + t.opponent
    : t && t.champion
      ? 'JUARA: Garuda Jakarta!'
      : 'FINAL  pemenang SF1 vs pemenang SF2';
  ctx.fillText(fin, x + w / 2, y + 100);
  if (t && t.otherSemi) {
    ctx.fillStyle = '#34D399'; ctx.font = '12px sans-serif';
    ctx.fillText('Pemenang SF2: ' + t.otherSemi.winner, x + w / 2, y + 124);
  }
  ctx.restore();
}
export function drawTournamentChip(ctx, x, y, t) {
  if (!t) return;
  const label = tournamentLabel(t);
  ctx.save();
  ctx.font = 'bold 12px sans-serif';
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = '#7C3AED';
  ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 11);
  ctx.restore();
}
globalThis.__tournament = {
  createTournament: createTournament, simulateOtherSemi: simulateOtherSemi,
  advanceTournament: advanceTournament, tournamentLabel: tournamentLabel,
  drawBracket: drawBracket, drawTournamentChip: drawTournamentChip,
  difficultySettings: difficultySettings, DIFFICULTY: DIFFICULTY,
  TOURNAMENT_TEAMS: TOURNAMENT_TEAMS,
};

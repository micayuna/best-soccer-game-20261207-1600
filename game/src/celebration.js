// celebration.js — perayaan gol 2,5 detik: banner "GOL! <nama> <menit>' —
// <flavor>" + confetti + penonton melompat (lewat jump()).
// Dipicu dari match.js goalScored, digambar dari pitch.js drawGoals.
const DUR = 2.5;
const CONFETTI = ['#E11D2E', '#FBBF24', '#1D4ED8', '#16A34A', '#F472B6', '#22D3EE', '#FFFFFF'];
const celebration = { active: false, t0: 0, scorer: '', team: '', minute: null, flavor: '', parts: [] };
export function startCelebration(scorer, team, minute, flavor) {
  celebration.scorer = scorer || 'Gol!';
  celebration.team = team || '';
  celebration.minute = (minute === undefined || minute === null ? null : minute);
  celebration.flavor = flavor || (String(team || '').indexOf('Garuda') >= 0 ? 'Garuda memimpin!' : 'Gol indah!');
  celebration.parts = [];
  for (let i = 0; i < 130; i++) {
    celebration.parts.push({
      x: Math.random() * 1280, y: -20 - Math.random() * 160,
      vy: 180 + Math.random() * 260, drift: (Math.random() - 0.5) * 90,
      s: 4 + Math.random() * 6, c: CONFETTI[i % CONFETTI.length], r: Math.random() * 6.28,
    });
  }
  celebration.t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  celebration.active = true;
}
export function celebrationAge() {
  if (!celebration.active) return -1;
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const t = (now - celebration.t0) / 1000;
  if (t >= DUR) { celebration.active = false; return -1; }
  return t;
}
export function celebrationJump() {
  const t = celebrationAge();
  if (t < 0) return 0;
  return Math.abs(Math.sin(t * 9));
}
export function drawCelebration(ctx) {
  if (!celebration.active && typeof location !== 'undefined' && location.search.indexOf('demo=goal') >= 0) {
    startCelebration('Rizky', 'Garuda Jakarta', 67, 'Garuda memimpin!');
  }
  const t = celebrationAge();
  if (t < 0 || !ctx) return;
  const alpha = t > 2.0 ? Math.max(0, 1 - (t - 2.0) / 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const p of celebration.parts) {
    const y = p.y + p.vy * t + 90 * t * t;
    const x = p.x + p.drift * t;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(p.r + t * 3);
    ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(10,15,30,0.88)';
  ctx.fillRect(330, 245, 620, 210);
  ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 4;
  ctx.strokeRect(330, 245, 620, 210);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('GOL!', 640, 305);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  const mid = celebration.scorer + (celebration.minute !== null ? "  " + celebration.minute + "'" : '');
  ctx.fillText(mid, 640, 365);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'italic bold 24px sans-serif';
  ctx.fillText(celebration.flavor, 640, 412);
  ctx.restore();
}
globalThis.__celebration = {
  start: startCelebration, draw: drawCelebration, jump: celebrationJump,
  isActive: function () { return celebration.active; },
};
try {
  if (typeof location !== 'undefined' && location.search.indexOf('demo=goal') >= 0) {
    setTimeout(function () { startCelebration('Rizky', 'Garuda Jakarta', 67, 'Garuda memimpin!'); }, 700);
  }
} catch (e) {}

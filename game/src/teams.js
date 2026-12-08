// teams.js — data kedua tim dan susunan pemain (6v6 termasuk kiper).
// Nama dan nomor punggung orisinal, dibuat untuk game ini saja.
import { PITCH } from './pitch.js';

export const TEAMS = [
  {
    name: 'Garuda Jakarta',
    short: 'GARUDA',
    color: '#E11D2E',
    dark: '#8F0F1C',
    trim: '#FFD21F',
    attackDir: 1, // menyerang ke gawang kanan
  },
  {
    name: 'Singa Bandung',
    short: 'SINGA',
    color: '#1D4ED8',
    dark: '#122E7A',
    trim: '#FFFFFF',
    attackDir: -1, // menyerang ke gawang kiri
  },
  {
    name: 'Macan Surabaya',
    short: 'MACAN',
    color: '#F59E0B',
    dark: '#92400E',
    trim: '#111111',
    attackDir: -1,
  },
  {
    name: 'Elang Medan',
    short: 'ELANG',
    color: '#059669',
    dark: '#064E3B',
    trim: '#FFFFFF',
    attackDir: -1,
  },
  {
    name: 'Banteng Semarang',
    short: 'BANTENG',
    color: '#7C3AED',
    dark: '#4C1D95',
    trim: '#FFD21F',
    attackDir: -1,
  },
];

// Tim tamu aktif selalu menempati slot TEAMS[1] supaya seluruh logika
// tim 0 vs 1 (skor, pencetak gol, HUD) tetap jalan. useAwayTeam menukar
// slot 1 ke tim turnamen yang sedang dimainkan; panggil dengan 1 untuk
// kembali ke Singa Bandung.
const SINGA_TEAM = TEAMS[1];
export function useAwayTeam(idx) {
  TEAMS[1] = TEAMS[idx] || SINGA_TEAM;
}
export function teamIndexByName(name) {
  const i = TEAMS.findIndex((t) => t.name === name);
  return i >= 2 ? i : 2;
}

// [nama, nomor, peran, x, y] — posisi awal di formasi kandang (kiri).
// Tim tamu dicerminkan otomatis ke sisi kanan lapangan.
const HOME_LINEUP = [
  ['Gilang', 1, 'GK', 128, 360],
  ['Fajar', 4, 'DF', 310, 215],
  ['Dimas', 8, 'DF', 310, 505],
  ['Arka', 7, 'MF', 520, 245],
  ['Bima', 10, 'MF', 520, 475],
  ['Rizky', 9, 'FW', 690, 360],
];
const AWAY_LINEUP = [
  ['Danu', 1, 'GK', 128, 360],
  ['Ilham', 4, 'DF', 310, 215],
  ['Bagas', 8, 'DF', 310, 505],
  ['Seno', 7, 'MF', 520, 245],
  ['Yoga', 10, 'MF', 520, 475],
  ['Raka', 9, 'FW', 690, 360],
];
// Susunan tim turnamen (dipakai saat lawan semifinal/final Piala Garuda).
const MACAN_LINEUP = [
  ['Agus', 1, 'GK', 128, 360],
  ['Rian', 4, 'DF', 310, 215],
  ['Joko', 8, 'DF', 310, 505],
  ['Eko', 7, 'MF', 520, 245],
  ['Andi', 10, 'MF', 520, 475],
  ['Dedi', 9, 'FW', 690, 360],
];
const ELANG_LINEUP = [
  ['Rudi', 1, 'GK', 128, 360],
  ['Hendra', 4, 'DF', 310, 215],
  ['Tono', 8, 'DF', 310, 505],
  ['Budi', 7, 'MF', 520, 245],
  ['Sakti', 10, 'MF', 520, 475],
  ['Rizal', 9, 'FW', 690, 360],
];
const BANTENG_LINEUP = [
  ['Bambang', 1, 'GK', 128, 360],
  ['Slamet', 4, 'DF', 310, 215],
  ['Wahyu', 8, 'DF', 310, 505],
  ['Putra', 7, 'MF', 520, 245],
  ['Made', 10, 'MF', 520, 475],
  ['Kadek', 9, 'FW', 690, 360],
];

// Kecepatan dasar per peran (px per frame pada 60fps).
const ROLE_SPEED = { GK: 2.8, DF: 2.7, MF: 2.9, FW: 3.1 };

function buildPlayer(team, row, mirror) {
  const [name, num, role, x, y] = row;
  const px = mirror ? PITCH.x1 - (x - PITCH.x0) : x;
  return {
    team, name, num, role,
    x: px, y,
    hx: px, hy: y, // posisi formasi (home position)
    vx: 0, vy: 0,
    spd: ROLE_SPEED[role],
    stam: 100, // stamina 0-100
    card: '', // '' | 'Y' | 'R'
    fouls: 0,
    goals: 0,
    off: false, // true bila kena kartu merah (keluar lapangan)
    tackleCd: 0,
    stealT: 0,
  };
}

// Bangun 12 pemain: indeks 0-5 Garuda (kandang), 6-11 tim tamu.
// awayIdx memilih susunan tim tamu: 1 = Singa (default), 2 = Macan,
// 3 = Elang, 4 = Banteng. Sisi tim pemain tetap 0/1.
export function makePlayers(awayIdx) {
  const ai = awayIdx === undefined ? 1 : awayIdx;
  const awayLineup = ai === 2 ? MACAN_LINEUP : ai === 3 ? ELANG_LINEUP
    : ai === 4 ? BANTENG_LINEUP : AWAY_LINEUP;
  const out = [];
  for (const row of HOME_LINEUP) out.push(buildPlayer(0, row, false));
  for (const row of awayLineup) out.push(buildPlayer(1, row, true));
  return out;
}

// Kiper sebuah tim.
export function keeperOf(players, team) {
  return players.find((p) => p.team === team && p.role === 'GK');
}

// Pemain lapangan terdekat dari satu titik (abaikan yang sudah keluar).
export function nearestOutfield(players, team, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    if (p.team !== team || p.role === 'GK' || p.off) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

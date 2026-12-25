// Emberfall Vale world definition: terrain, landmarks, NPCs, quests, collectibles.
export const WORLD = { w: 3400, h: 2500 };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANDMARKS = [
  { id: 'village', name: 'Ember Village', x: 700, y: 1700, icon: '🏠', kind: 'village' },
  { id: 'castle', name: 'Dawnspire Castle', x: 2750, y: 520, icon: '🏰', kind: 'castle' },
  { id: 'lake', name: 'Mirror Lake', x: 1750, y: 1450, icon: '💧', kind: 'lake' },
  { id: 'forest', name: 'Whisperwood', x: 950, y: 620, icon: '🌲', kind: 'forest' },
  { id: 'peak', name: 'Ember Peak', x: 2900, y: 1850, icon: '🌋', kind: 'peak' },
  { id: 'ruins', name: 'Sunken Ruins', x: 2050, y: 2150, icon: '🏛', kind: 'ruins' },
  { id: 'tower', name: 'Starwatch Tower', x: 420, y: 420, icon: '🗼', kind: 'tower' },
  { id: 'market', name: 'River Market', x: 1650, y: 820, icon: '⛺', kind: 'market' },
];

export const ROADS = [
  [[700,1700],[1150,1580],[1650,1450],[2050,1200],[2400,850],[2750,520]],
  [[700,1700],[900,1250],[950,820],[700,560],[420,420]],
  [[1650,820],[1750,1150],[1750,1450],[1950,1850],[2050,2150]],
  [[2050,2150],[2450,2020],[2900,1850]],
  [[700,1700],[1250,1900],[1750,2050],[2050,2150]],
];

export const NPCS = [
  { name: 'Elder Mira', x: 740, y: 1640, color: '#b565d8', line: 'The vale dims… bring me 5 Ember Crystals!' },
  { name: 'Finn the Fisher', x: 1580, y: 1380, color: '#4aa3df', line: 'Mirror Lake hides a crystal under the pier.' },
  { name: 'Sage Orin', x: 460, y: 470, color: '#e8c547', line: 'From Starwatch, every road tells a story.' },
  { name: 'Captain Rhea', x: 2700, y: 600, color: '#e4572e', line: 'Dawnspire stands because travellers like you roam.' },
];

export const QUESTS = [
  { id: 'crystals', title: 'Embers of the Vale', desc: 'Collect 5 Ember Crystals and return to Elder Mira', need: 5 },
  { id: 'landmarks', title: 'Cartographer', desc: 'Discover all 8 landmarks of Emberfall Vale', need: 8 },
  { id: 'slimes', title: 'Slime Patrol', desc: 'Defeat 6 wild slimes (Space to swing)', need: 6 },
];

export function buildWorld(seed = 7) {
  const rng = mulberry32(seed);
  const trees = [], rocks = [], flowers = [], crystals = [], slimes = [], houses = [];
  for (let i = 0; i < 520; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const forestBias = Math.hypot(x - 950, y - 620) < 620 || rng() < 0.35;
    if (forestBias && Math.hypot(x - 1750, y - 1450) > 330) trees.push({ x, y, s: 0.7 + rng() * 0.9, hue: rng() });
  }
  for (let i = 0; i < 130; i++) rocks.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, s: 0.5 + rng() });
  for (let i = 0; i < 700; i++) flowers.push({ x: rng() * WORLD.w, y: rng() * WORLD.h, c: ['#ffd166','#ef476f','#f8f7ff','#c77dff'][i % 4] });
  const crystalSpots = [[1750,1320],[980,540],[2920,1760],[2080,2080],[430,360],[2760,430],[700,1520],[1680,760],[1250,2050],[2450,1250]];
  crystalSpots.forEach(([x, y], i) => crystals.push({ id: i, x, y, taken: false, bob: rng() * 6 }));
  for (let i = 0; i < 14; i++) slimes.push({ x: 500 + rng() * 2400, y: 400 + rng() * 1800, hp: 2, vx: 0, vy: 0, t: rng() * 9, alive: true });
  const houseSpots = [[620,1620],[790,1600],[650,1800],[820,1780],[700,1880],[560,1720]];
  houseSpots.forEach(([x, y], i) => houses.push({ x, y, w: 92, h: 74, roof: ['#b23a48','#8c5a2b','#5b7c99'][i % 3] }));
  return { trees, rocks, flowers, crystals, slimes, houses };
}

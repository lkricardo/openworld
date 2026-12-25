// Emberfall Vale — a complete open-world adventure in one canvas.
// Explore a hand-built vale: village, castle, lake, forest, volcano, ruins.
// Quests, NPCs, crystals, slimes, a rideable horse, minimap, day cycle, rain.
import { WORLD, LANDMARKS, ROADS, NPCS, QUESTS, buildWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
}
addEventListener('resize', resize); resize();

const world = buildWorld(7);
const player = { x: 700, y: 1760, vx: 0, vy: 0, dir: 1, walk: 0, hp: 10, mounted: false, swing: 0 };
const horse = { x: 780, y: 1820 };
const state = {
  started: !!shot, t: 0, dayT: shot === 'night' ? 0.82 : 0.32,
  crystals: 0, slimesDown: 0, discovered: new Set(['village']),
  toast: '', toastT: 0, dialog: '', won: false, rain: shot === 'rain',
};
if (shot === 'castle') { player.x = 2520; player.y = 760; state.crystals = 3; LANDMARKS.slice(0,5).forEach(l=>state.discovered.add(l.id)); }
if (shot === 'lake' || shot === 'rain') { player.x = 1500; player.y = 1500; state.crystals = 2; }
if (shot === 'map') { player.x = 1650; player.y = 1250; state.crystals = 4; state.slimesDown = 4; LANDMARKS.forEach(l=>state.discovered.add(l.id)); }
if (shot === 'night') { player.x = 760; player.y = 1660; }

const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === ' ') { e.preventDefault(); swing(); } if (e.key.toLowerCase() === 'e') interact(); if (e.key.toLowerCase() === 'm') toggleMount(); state.started = true; });
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
let touch = null;
canvas.addEventListener('pointerdown', e => { touch = { x: e.clientX, y: e.clientY }; state.started = true; });
canvas.addEventListener('pointermove', e => { if (touch) { touch.dx = e.clientX - touch.x; touch.dy = e.clientY - touch.y; } });
addEventListener('pointerup', () => touch = null);
canvas.addEventListener('click', () => { state.started = true; swing(); });

function toast(msg) { state.toast = msg; state.toastT = 4; }
// Quest progress in one line, reused by the HUD and the win check so the
// numbers a player reads always match the numbers that end the game.
function questProgress() {
  return {
    crystals: Math.min(state.crystals, 5),
    landmarks: state.discovered.size,
    slimes: Math.min(state.slimesDown, 6),
  };
}
function swing() {
  if (player.swing > 0) return;
  player.swing = 0.32;
  for (const s of world.slimes) {
    if (s.alive && Math.hypot(s.x - player.x, s.y - player.y) < 95) {
      s.hp--; s.vx = (s.x - player.x) * 4; s.vy = (s.y - player.y) * 4;
      if (s.hp <= 0) { s.alive = false; state.slimesDown++; toast('Slime defeated! (' + state.slimesDown + '/6)'); checkWin(); }
    }
  }
}
function toggleMount() {
  if (player.mounted) { player.mounted = false; horse.x = player.x + 40; horse.y = player.y + 20; toast('Dismounted'); }
  else if (Math.hypot(horse.x - player.x, horse.y - player.y) < 110) { player.mounted = true; toast('Riding Ember — gallop with Shift!'); }
  else toast('Find your horse Ember to ride (follow the 🐴 on the map)');
}
function interact() {
  for (const n of NPCS) if (Math.hypot(n.x - player.x, n.y - player.y) < 90) {
    state.dialog = n.name + ': “' + n.line + '”';
    if (n.name === 'Elder Mira' && state.crystals >= 5) { state.dialog = 'Elder Mira: “The vale glows again. You are its hero!”'; checkWin(true); }
    return;
  }
  toggleMount();
}
function checkWin(returned) {
  const q = questProgress();
  if ((q.crystals >= 5 && returned) || (q.landmarks >= 8 && q.slimes >= 6)) {
    state.won = true; toast('🏆 Quest complete — Hero of Emberfall Vale!');
  }
}

function update(dt) {
  state.t += dt; state.dayT = (state.dayT + dt / 240) % 1;
  if (state.toastT > 0) state.toastT -= dt;
  if (Math.random() < dt / 90) state.rain = !state.rain;
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (touch && touch.dx) { dx = touch.dx / 60; dy = (touch.dy || 0) / 60; }
  const len = Math.hypot(dx, dy) || 1;
  const speed = (player.mounted ? 430 : 235) * (keys.shift ? 1.55 : 1);
  player.vx += ((dx / len) * (dx || dy ? speed : 0) - player.vx) * Math.min(1, dt * 8);
  player.vy += ((dy / len) * (dx || dy ? speed : 0) - player.vy) * Math.min(1, dt * 8);
  player.x = Math.max(40, Math.min(WORLD.w - 40, player.x + player.vx * dt));
  player.y = Math.max(40, Math.min(WORLD.h - 40, player.y + player.vy * dt));
  if (Math.abs(player.vx) > 12) player.dir = Math.sign(player.vx);
  player.walk += Math.hypot(player.vx, player.vy) * dt * 0.045;
  if (player.swing > 0) player.swing -= dt;
  if (player.mounted) { horse.x = player.x; horse.y = player.y; }
  for (const c of world.crystals) if (!c.taken && Math.hypot(c.x - player.x, c.y - player.y) < 52) {
    c.taken = true; state.crystals++; toast('✦ Ember Crystal collected! (' + state.crystals + '/5) — return to Elder Mira');
  }
  for (const l of LANDMARKS) if (!state.discovered.has(l.id) && Math.hypot(l.x - player.x, l.y - player.y) < 260) {
    state.discovered.add(l.id); toast('🗺 Discovered: ' + l.name + ' (' + state.discovered.size + '/8)'); checkWin();
  }
  for (const s of world.slimes) {
    if (!s.alive) continue;
    s.t += dt;
    const d = Math.hypot(player.x - s.x, player.y - s.y);
    if (d < 340 && d > 46) { s.x += (player.x - s.x) / d * 62 * dt; s.y += (player.y - s.y) / d * 62 * dt; }
    s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.86; s.vy *= 0.86;
    if (d < 44 && state.t % 1 < dt) { player.hp = Math.max(1, player.hp - 1); toast('A slime bumps you! HP ' + player.hp); }
  }
}

// ---------- drawing ----------
function cam() {
  return { x: Math.max(0, Math.min(WORLD.w - W, player.x - W / 2)), y: Math.max(0, Math.min(WORLD.h - H, player.y - H / 2)) };
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function drawTree(x, y, s, hue) {
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 26 * s, 9 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 4 * s, y - 18 * s, 8 * s, 24 * s);
  const greens = ['#2d6a4f', '#40916c', '#1b4332', '#74c69d'];
  ctx.fillStyle = greens[Math.floor(hue * 4) % 4];
  for (const [ox, oy, r] of [[0,-52,34],[-24,-34,24],[24,-34,24],[0,-24,28]]) {
    ctx.beginPath(); ctx.arc(x + ox * s, y + oy * s, r * s, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(x - 10 * s, y - 58 * s, 14 * s, 0, 7); ctx.fill();
}
function drawHouse(hx, hy, w, h, roof) {
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(hx - w/2 + 6, hy + h/2 - 4, w, 12);
  ctx.fillStyle = '#f3e5cf'; ctx.fillRect(hx - w/2, hy - h/2, w, h);
  ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(hx - w/2 - 12, hy - h/2); ctx.lineTo(hx, hy - h/2 - 46); ctx.lineTo(hx + w/2 + 12, hy - h/2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(hx - 11, hy + 4, 22, h/2 - 4);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(hx - w/2 + 12, hy - 12, 16, 16); ctx.fillRect(hx + w/2 - 28, hy - 12, 16, 16);
}
function drawCastle(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y + 95, 190, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#cfd6e4'; ctx.fillRect(x - 150, y - 60, 300, 150);
  for (const tx of [-170, 120]) { ctx.fillStyle = '#b8c2d6'; ctx.fillRect(x + tx, y - 150, 64, 240);
    ctx.fillStyle = '#7b2d8b'; ctx.beginPath(); ctx.moveTo(x + tx - 8, y - 150); ctx.lineTo(x + tx + 32, y - 225); ctx.lineTo(x + tx + 72, y - 150); ctx.fill(); }
  ctx.fillStyle = '#aeb9cf'; ctx.fillRect(x - 45, y - 190, 90, 280);
  ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.moveTo(x - 55, y - 190); ctx.lineTo(x, y - 285); ctx.lineTo(x + 55, y - 190); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(x, y - 285); ctx.lineTo(x + 52, y - 268); ctx.lineTo(x, y - 250); ctx.fill();
  ctx.fillStyle = '#3d348b'; roundRect(x - 34, y + 18, 68, 72, 30); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  for (const [wx, wy] of [[-110,-20],[80,-20],[-18,-130],[-150,-100],[140,-100]]) ctx.fillRect(x + wx, y + wy, 20, 30);
}
function drawCharacter(x, y, opts) {
  const { dir = 1, walk = 0, color = '#e4572e', swing = 0, mounted = false } = opts;
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 26, 24, 8, 0, 0, 7); ctx.fill();
  if (mounted) { // horse Ember
    ctx.fillStyle = '#8a5a33'; ctx.beginPath(); ctx.ellipse(x, y + 8, 44, 22, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + dir * 46, y - 14, 20, 13, dir * -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#5d3a1a'; ctx.fillRect(x + dir * 30, y - 34, 10, 30);
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 7;
    for (const lx of [-30, -14, 18, 34]) { ctx.beginPath(); ctx.moveTo(x + lx, y + 22); ctx.lineTo(x + lx + Math.sin(walk * 2 + lx) * 8, y + 46); ctx.stroke(); }
    y -= 34;
  }
  const bob = Math.abs(Math.sin(walk)) * 4;
  ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + 8 - bob); ctx.lineTo(x + Math.sin(walk) * 13, y + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 8 - bob); ctx.lineTo(x - Math.sin(walk) * 13, y + 26); ctx.stroke();
  ctx.fillStyle = color; roundRect(x - 15, y - 22 - bob, 30, 34, 10); ctx.fill();
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(x, y - 36 - bob, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(x, y - 42 - bob, 14, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 15, y - 46 - bob, 30, 6); // headband
  if (swing > 0) { ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x + dir * 18, y - 12, 44, dir > 0 ? -1.4 : 1.8, dir > 0 ? 0.7 : 4.4); ctx.stroke(); }
}
function drawWorld(c) {
  // meadow base with soft zones
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7fb069'); g.addColorStop(1, '#588157');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const zones = [[950,620,640,'rgba(27,67,50,.35)'],[2900,1850,560,'rgba(120,60,40,.4)'],[2750,520,520,'rgba(200,210,160,.35)'],[2050,2150,430,'rgba(90,110,90,.35)'],[700,1700,460,'rgba(230,205,140,.3)']];
  for (const [zx, zy, r, col] of zones) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(zx - c.x, zy - c.y, r, 0, 7); ctx.fill(); }
  // river
  ctx.strokeStyle = '#4aa3df'; ctx.lineWidth = 74; ctx.lineCap = 'round'; ctx.beginPath();
  ctx.moveTo(1500 - c.x, -60 - c.y); ctx.bezierCurveTo(1700 - c.x, 500 - c.y, 1450 - c.x, 900 - c.y, 1750 - c.x, 1450 - c.y);
  ctx.bezierCurveTo(1950 - c.x, 1850 - c.y, 1600 - c.x, 2250 - c.y, 1850 - c.x, 2560 - c.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 8; ctx.stroke();
  // Mirror Lake
  ctx.fillStyle = '#3d8bfd'; ctx.beginPath(); ctx.ellipse(1750 - c.x, 1450 - c.y, 330, 215, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  for (let i = 0; i < 9; i++) { const lx = 1520 + i * 55 - c.x, ly = 1380 + (i % 3) * 62 - c.y; ctx.beginPath(); ctx.ellipse(lx + Math.sin(state.t + i) * 8, ly, 34, 6, 0, 0, 7); ctx.fill(); }
  // roads (the route across the world)
  ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 34; ctx.lineJoin = 'round';
  for (const road of ROADS) { ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(x - c.x, y - c.y) : ctx.moveTo(x - c.x, y - c.y)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,110,60,.5)'; ctx.lineWidth = 3; ctx.setLineDash([16, 20]);
  for (const road of ROADS) { ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(x - c.x, y - c.y) : ctx.moveTo(x - c.x, y - c.y)); ctx.stroke(); }
  ctx.setLineDash([]);
  // flowers + rocks
  for (const f of world.flowers) { const x = f.x - c.x, y = f.y - c.y; if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
  for (const r of world.rocks) { const x = r.x - c.x, y = r.y - c.y; if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue;
    ctx.fillStyle = '#8d99ae'; ctx.beginPath(); ctx.ellipse(x, y, 26 * r.s, 18 * r.s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b8c2d6'; ctx.beginPath(); ctx.ellipse(x - 6, y - 6, 15 * r.s, 9 * r.s, 0, 0, 7); ctx.fill(); }
  // Ember Peak volcano
  const px = 2900 - c.x, py = 1850 - c.y;
  ctx.fillStyle = '#6d4c41'; ctx.beginPath(); ctx.moveTo(px - 300, py + 190); ctx.lineTo(px, py - 260); ctx.lineTo(px + 300, py + 190); ctx.fill();
  ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.ellipse(px, py - 248, 58, 20, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ff9e00'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(px, py - 240); ctx.quadraticCurveTo(px + 70, py - 60, px + 130, py + 170); ctx.stroke();
  // ruins columns
  ctx.fillStyle = '#cfc7b8';
  for (let i = 0; i < 6; i++) { const rx = 1880 + i * 68 - c.x, ry = 2180 - c.y - (i % 2) * 30; ctx.fillRect(rx, ry - 110, 30, 110); ctx.fillRect(rx - 6, ry - 126, 42, 16); }
  // village + castle + tower + market tents
  for (const h of world.houses) drawHouse(h.x - c.x, h.y - c.y, h.w, h.h, h.roof);
  drawCastle(2750 - c.x, 520 - c.y);
  const tx = 420 - c.x, ty = 420 - c.y;
  ctx.fillStyle = '#9b8ec4'; ctx.fillRect(tx - 34, ty - 190, 68, 220);
  ctx.fillStyle = '#3d348b'; ctx.beginPath(); ctx.moveTo(tx - 48, ty - 190); ctx.lineTo(tx, ty - 290); ctx.lineTo(tx + 48, ty - 190); ctx.fill();
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(tx, ty - 300, 13, 0, 7); ctx.fill();
  for (let i = 0; i < 4; i++) { const mx = 1540 + i * 80 - c.x, my = 800 + (i % 2) * 70 - c.y;
    ctx.fillStyle = ['#e4572e','#2a9d8f','#e9c46a','#b565d8'][i];
    ctx.beginPath(); ctx.moveTo(mx - 42, my + 30); ctx.lineTo(mx, my - 48); ctx.lineTo(mx + 42, my + 30); ctx.fill(); }
  // trees sorted-ish
  for (const t of world.trees) { const x = t.x - c.x, y = t.y - c.y; if (x < -90 || y < -120 || x > W + 90 || y > H + 60) continue; drawTree(x, y, t.s, t.hue); }
  // crystals
  for (const cr of world.crystals) { if (cr.taken) continue; const x = cr.x - c.x, y = cr.y - c.y + Math.sin(state.t * 2 + cr.bob) * 7;
    ctx.save(); ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 26; ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 17, y); ctx.lineTo(x, y + 30); ctx.lineTo(x - 17, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x + 17, y); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // slimes
  for (const s of world.slimes) { if (!s.alive) continue; const x = s.x - c.x, y = s.y - c.y + Math.abs(Math.sin(s.t * 5)) * -8;
    ctx.fillStyle = 'rgba(80,220,140,.88)'; ctx.beginPath(); ctx.ellipse(x, y, 30, 24, 0, Math.PI, 7); ctx.fill(); ctx.fillRect(x - 30, y, 60, 6);
    ctx.fillStyle = '#123524'; ctx.beginPath(); ctx.arc(x - 10, y - 8, 4, 0, 7); ctx.arc(x + 10, y - 8, 4, 0, 7); ctx.fill(); }
  // NPCs + name tags
  ctx.textAlign = 'center';
  for (const n of NPCS) { drawCharacter(n.x - c.x, n.y - c.y, { color: n.color, walk: state.t * 2 });
    ctx.font = 'bold 15px Georgia'; ctx.fillStyle = 'rgba(0,0,0,.55)'; const wdt = ctx.measureText(n.name).width + 16;
    roundRect(n.x - c.x - wdt / 2, n.y - c.y - 86, wdt, 24, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('💬 ' + n.name, n.x - c.x, n.y - c.y - 69); }
  // horse (when not mounted)
  if (!player.mounted) { drawCharacter(horse.x - c.x, horse.y - c.y, { mounted: true, dir: 1, walk: 0, color: 'rgba(0,0,0,0)' });
    ctx.font = 'bold 15px Georgia'; ctx.fillStyle = '#fff'; ctx.fillText('🐴 Ember (E to ride)', horse.x - c.x, horse.y - c.y - 78); }
  // landmark labels
  for (const l of LANDMARKS) { const x = l.x - c.x, y = l.y - c.y; if (x < -200 || y < -200 || x > W + 200 || y > H + 200) continue;
    ctx.font = 'bold 21px Georgia'; ctx.fillStyle = 'rgba(20,30,20,.62)';
    const label = l.icon + ' ' + l.name; const wdt = ctx.measureText(label).width + 22;
    roundRect(x - wdt / 2, y - 318, wdt, 32, 10); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, x, y - 296); }
  // objective route arrow
  const target = state.crystals >= 5 ? NPCS[0] : (world.crystals.find(cr => !cr.taken) || NPCS[0]);
  const ang = Math.atan2(target.y - player.y, target.x - player.x);
  ctx.save(); ctx.translate(player.x - c.x, player.y - c.y - 92); ctx.rotate(ang);
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -10); ctx.lineTo(-4, 0); ctx.lineTo(-10, 10); ctx.fill(); ctx.restore();
  drawCharacter(player.x - c.x, player.y - c.y, { dir: player.dir, walk: player.walk, swing: player.swing, mounted: player.mounted });
}
function drawHUD() {
  // quest tracker
  ctx.fillStyle = 'rgba(16,24,18,.78)'; roundRect(18, 18, 352, 168, 16); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; roundRect(18, 18, 352, 168, 16); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd166'; ctx.font = 'bold 24px Georgia';
  ctx.fillText('⚔ Emberfall Vale', 38, 54);
  ctx.fillStyle = '#fff'; ctx.font = '17px Georgia';
  const rows = [
    '✦ Ember Crystals  ' + state.crystals + ' / 5',
    '🗺 Landmarks found  ' + state.discovered.size + ' / 8',
    '🟢 Slimes defeated  ' + state.slimesDown + ' / 6',
    '❤ HP ' + player.hp + '   ' + (player.mounted ? '🐴 Riding Ember' : '🚶 On foot'),
  ];
  rows.forEach((r, i) => ctx.fillText(r, 38, 88 + i * 26));
  // minimap
  const mw = 252, mh = 186, mx = W - mw - 18, my = 18;
  ctx.fillStyle = 'rgba(20,40,26,.88)'; roundRect(mx, my, mw, mh, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166'; roundRect(mx, my, mw, mh, 14); ctx.stroke();
  const sx = v => mx + 10 + (v / WORLD.w) * (mw - 20), sy = v => my + 10 + (v / WORLD.h) * (mh - 20);
  ctx.fillStyle = '#3d8bfd'; ctx.beginPath(); ctx.ellipse(sx(1750), sy(1450), 26, 17, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 3;
  for (const road of ROADS) { ctx.beginPath(); road.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))); ctx.stroke(); }
  ctx.font = '15px Georgia'; ctx.textAlign = 'center';
  for (const l of LANDMARKS) ctx.fillText(state.discovered.has(l.id) ? l.icon : '❓', sx(l.x), sy(l.y) + 5);
  for (const cr of world.crystals) if (!cr.taken) { ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(sx(cr.x), sy(cr.y), 4, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), 10, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 14px Georgia'; ctx.fillText('EMBERFALL VALE MAP', mx + mw / 2, my + mh - 8);
  // controls bar
  ctx.fillStyle = 'rgba(16,24,18,.72)'; roundRect(W / 2 - 430, H - 52, 860, 38, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '17px Georgia';
  ctx.fillText('WASD / Arrows move · Shift sprint · Space swing · E talk / ride horse · Click swing · Touch drag', W / 2, H - 27);
  if (state.dialog) { ctx.fillStyle = 'rgba(16,24,18,.88)'; roundRect(W / 2 - 430, H - 128, 860, 58, 14); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.font = '20px Georgia'; ctx.fillText(state.dialog, W / 2, H - 92); }
  if (state.toastT > 0 && state.toast) { ctx.font = 'bold 24px Georgia';
    const wdt = ctx.measureText(state.toast).width + 44;
    ctx.fillStyle = 'rgba(60,40,10,.88)'; roundRect(W / 2 - wdt / 2, 26, wdt, 48, 14); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillText(state.toast, W / 2, 58); }
  if (state.won) { ctx.fillStyle = 'rgba(20,16,40,.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 64px Georgia'; ctx.fillText('🏆 HERO OF EMBERFALL VALE', W / 2, H / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '26px Georgia'; ctx.fillText('The crystals glow, the roads are safe, the vale is yours to roam.', W / 2, H / 2 + 34); }
}
function drawAtmosphere() {
  const night = Math.max(0, Math.sin((state.dayT - 0.25) * Math.PI * 2)) * -1;
  const dusk = Math.max(0, 1 - Math.abs(state.dayT - 0.72) * 6);
  if (dusk > 0) { ctx.fillStyle = 'rgba(255,120,40,' + (dusk * 0.22) + ')'; ctx.fillRect(0, 0, W, H); }
  const dark = state.dayT > 0.78 || state.dayT < 0.18 ? 0.42 : 0;
  if (dark) { ctx.fillStyle = 'rgba(8,10,40,' + dark + ')'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f8f7ff'; for (let i = 0; i < 90; i++) { const x = (i * 173) % W, y = (i * 97) % (H * 0.6); ctx.fillRect(x, y, 2, 2); }
    ctx.beginPath(); ctx.arc(W - 130, 120, 34, 0, 7); ctx.fillStyle = '#fdf6d8'; ctx.fill(); }
  if (state.rain) { ctx.strokeStyle = 'rgba(170,210,255,.55)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 160; i++) { const x = ((i * 137 + state.t * 420) % (W + 60)) - 30, y = (i * 89 + state.t * 760) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22); } ctx.stroke(); }
  // vignette
  const vg = ctx.createRadialGradient(W/2, H/2, H * 0.42, W/2, H/2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function drawTitle() {
  drawWorld(cam()); drawAtmosphere();
  ctx.fillStyle = 'rgba(10,18,12,.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 92px Georgia';
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 18;
  ctx.fillText('EMBERFALL VALE', W / 2, H * 0.34);
  ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.font = '30px Georgia';
  ctx.fillText('An open-world adventure — 8 landmarks, 3 quests, one horse named Ember', W / 2, H * 0.34 + 58);
  ctx.font = '23px Georgia'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Collect 5 Ember Crystals · Discover the vale · Defeat the slimes', W / 2, H * 0.34 + 104);
  ctx.fillStyle = '#e4572e'; roundRect(W / 2 - 190, H * 0.62, 380, 72, 18); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 32px Georgia'; ctx.fillText('▶  START EXPLORING', W / 2, H * 0.62 + 47);
  ctx.font = '19px Georgia'; ctx.fillText('WASD move · E talk/ride · Space swing · Shift sprint', W / 2, H * 0.62 + 116);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!state.started) drawTitle();
  else { update(dt); drawWorld(cam()); drawAtmosphere(); drawHUD(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

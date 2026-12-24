// Lantern Tide — 12 landmarks, 8 deliveries, one flooded island.
// Walk the causeways at low tide, sail the lantern boat at high tide,
// and light Festival Pier before the day ends. WASD/arrows move, E boards
// the boat or delivers, Shift runs, M toggles the big map, mouse aims the lantern.
import { WORLD, LANDMARKS, ISLANDS, CAUSEWAYS, QUESTS, landmarkById, seededTrees } from "./world-data.js";
import { drawWorld, drawHud, drawMinimap, drawBigMap, drawTitle } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const trees = seededTrees(340);
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

export const state = {
  mode: shot ? "play" : "title",
  t: 0,
  dayT: 0.32,            // 0 dawn .. 1 dusk
  tide: 0.25,            // 0 low .. 1 high
  quest: 0,
  carrying: false,
  delivered: 0,
  discovered: new Set(["harbor"]),
  player: { x: 460, y: 1930, vx: 0, vy: 0, face: 1, walk: 0 },
  boat: { x: 380, y: 2080, angle: -0.4, speed: 0 },
  inBoat: false,
  mouse: { x: 900, y: 300 },
  message: "Pick up the lamp oil at Lantern Harbor (E)",
  messageT: 6,
  bigMap: false,
  won: false,
};

const keys = {};
addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (state.mode === "title" && (e.key === "Enter" || e.key === " ")) state.mode = "play";
  if (e.key.toLowerCase() === "m") state.bigMap = !state.bigMap;
  if (e.key.toLowerCase() === "e") interact();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  state.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
  state.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
});
canvas.addEventListener("click", () => { if (state.mode === "title") state.mode = "play"; });

export function onLand(x, y) {
  for (const i of ISLANDS) {
    const dx = (x - i.x) / i.rx, dy = (y - i.y) / i.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  if (state.tide < 0.55) {
    for (const c of CAUSEWAYS) if (distToSegment(x, y, c) < 46) return true;
  }
  return false;
}
function distToSegment(x, y, c) {
  const dx = c.x2 - c.x1, dy = c.y2 - c.y1;
  const t = Math.max(0, Math.min(1, ((x - c.x1) * dx + (y - c.y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (c.x1 + t * dx), y - (c.y1 + t * dy));
}

function interact() {
  if (state.mode !== "play" || state.won) return;
  const p = state.player;
  if (!state.inBoat && Math.hypot(p.x - state.boat.x, p.y - state.boat.y) < 90) {
    state.inBoat = true; say("Aboard the lantern boat — WASD sails, E steps ashore"); return;
  }
  if (state.inBoat && onLand(p.x, p.y)) {
    state.inBoat = false; say("Ashore. The causeways flood when the tide gauge turns red."); return;
  }
  const q = QUESTS[state.quest];
  if (!q) return;
  const from = landmarkById(q.from), to = landmarkById(q.to);
  if (!state.carrying && Math.hypot(p.x - from.x, p.y - from.y) < 110) {
    state.carrying = true; say(`Picked up ${q.cargo}. Follow the dotted route to ${to.name}.`);
  } else if (state.carrying && Math.hypot(p.x - to.x, p.y - to.y) < 110) {
    state.carrying = false; state.delivered++; state.quest++;
    if (state.quest >= QUESTS.length) { state.won = true; say("The First Lantern is lit. Festival night begins!"); }
    else say(`Delivered! Next: ${QUESTS[state.quest].text}`);
  }
}
function say(m) { state.message = m; state.messageT = 6; }

function update(dt) {
  state.t += dt;
  state.dayT = Math.min(1, state.dayT + dt / 420);
  state.tide = 0.5 + 0.5 * Math.sin(state.t / 55);
  if (state.messageT > 0) state.messageT -= dt;
  const p = state.player;
  let mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let my = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  const len = Math.hypot(mx, my) || 1; mx /= len; my /= len;
  if (state.inBoat) {
    const b = state.boat;
    if (mx || my) b.angle = Math.atan2(my, mx);
    b.speed += ((mx || my) ? 260 : 0 - b.speed) * dt * 1.6;
    if (!(mx || my)) b.speed *= Math.pow(0.4, dt);
    const nx = b.x + Math.cos(b.angle) * b.speed * dt;
    const ny = b.y + Math.sin(b.angle) * b.speed * dt;
    // boat floats on water and flooded causeways, beaches on dry island cores
    const deep = ISLANDS.some((i) => ((nx - i.x) / (i.rx * 0.72)) ** 2 + ((ny - i.y) / (i.ry * 0.72)) ** 2 < 1);
    if (!deep) { b.x = clamp(nx, 40, WORLD.w - 40); b.y = clamp(ny, 40, WORLD.h - 40); }
    p.x = b.x; p.y = b.y;
  } else {
    const speed = keys.shift ? 330 : 215;
    const nx = p.x + mx * speed * dt, ny = p.y + my * speed * dt;
    if (onLand(nx, p.y)) p.x = clamp(nx, 30, WORLD.w - 30);
    if (onLand(p.x, ny)) p.y = clamp(ny, 30, WORLD.h - 30);
    if (mx || my) { p.walk += dt * 10; if (mx) p.face = Math.sign(mx); }
  }
  for (const l of LANDMARKS) {
    if (Math.hypot(p.x - l.x, p.y - l.y) < 260 && !state.discovered.has(l.id)) {
      state.discovered.add(l.id); say(`Discovered ${l.name} (${state.discovered.size}/12 landmarks)`);
    }
  }
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// Screenshot staging: ?shot=cover|boat|map|festival renders a real frame of the game.
function stageShot() {
  if (shot === "cover") { state.player.x = 800; state.player.y = 1400; state.carrying = true; state.quest = 1; state.delivered = 1; state.discovered = new Set(["harbor", "market"]); state.dayT = 0.45; state.tide = 0.2; state.message = "Low tide: the causeway to Mangrove Chapel is open"; }
  if (shot === "boat") { state.inBoat = true; state.boat.x = 1980; state.boat.y = 1010; state.boat.angle = 0.5; state.player.x = 1980; state.player.y = 1010; state.quest = 5; state.delivered = 5; state.discovered = new Set(["harbor", "market", "mangrove", "lighthouse", "observatory", "orchard"]); state.carrying = true; state.dayT = 0.68; state.tide = 0.92; state.message = "High tide: only the lantern boat crosses"; }
  if (shot === "map") { state.bigMap = true; state.player.x = 1680; state.player.y = 900; state.quest = 3; state.carrying = true; state.dayT = 0.5; state.tide = 0.4; }
  if (shot === "festival") { state.player.x = 1760; state.player.y = 2020; state.quest = 7; state.carrying = true; state.delivered = 7; state.discovered = new Set(LANDMARKS.map((l) => l.id)); state.dayT = 0.93; state.tide = 0.6; state.message = "Carry the First Lantern to Festival Pier before dark"; }
  state.messageT = 99;
}
stageShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === "play" && !shot) update(dt);
  if (state.mode === "title") drawTitle(ctx, canvas, state, trees);
  else {
    drawWorld(ctx, canvas, state, trees);
    drawHud(ctx, canvas, state);
    drawMinimap(ctx, canvas, state);
    if (state.bigMap) drawBigMap(ctx, canvas, state);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

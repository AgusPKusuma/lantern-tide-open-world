// Lantern Tide renderer: top-down flooded island, dotted quest route,
// named landmarks, minimap that matches the world, day-to-dusk light.
import { WORLD, LANDMARKS, ISLANDS, CAUSEWAYS, QUESTS, landmarkById } from "./world-data.js";

function skyColors(dayT) {
  // dawn gold -> noon teal -> dusk violet
  const stops = [[0, "#f7c873", "#2a7f9e"], [0.5, "#bfe8d8", "#1b7f8e"], [1, "#3b2d5c", "#123a5c"]];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, a0, b0] = stops[i], [t1, a1, b1] = stops[i + 1];
    if (dayT >= t0 && dayT <= t1) {
      const f = (dayT - t0) / (t1 - t0);
      return [mix(a0, a1, f), mix(b0, b1, f)];
    }
  }
  return [stops[2][1], stops[2][2]];
}
function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * f)).join(",")})`;
}

export function camera(canvas, state) {
  return {
    x: clamp(state.player.x - canvas.width / 2, 0, WORLD.w - canvas.width),
    y: clamp(state.player.y - canvas.height / 2, 0, WORLD.h - canvas.height),
  };
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function drawWorld(ctx, canvas, state, trees) {
  const cam = camera(canvas, state);
  const [landTint, water] = skyColors(state.dayT);
  ctx.fillStyle = water; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // water sparkle
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 90; i++) {
    const x = ((i * 173 + Math.floor(state.t * 12)) % (canvas.width + 80)) - 40;
    const y = (i * 97) % canvas.height;
    ctx.fillRect(x, y, 26, 3);
  }
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  // causeways (flooded ones sink under translucent water)
  for (const c of CAUSEWAYS) {
    ctx.strokeStyle = state.tide < 0.55 ? "#e8d8a8" : "rgba(232,216,168,0.35)";
    ctx.lineWidth = 92; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2); ctx.stroke();
    ctx.strokeStyle = "rgba(120,90,40,0.5)"; ctx.lineWidth = 4; ctx.setLineDash([18, 22]);
    ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2); ctx.stroke(); ctx.setLineDash([]);
  }
  // islands
  for (const isl of ISLANDS) {
    ctx.fillStyle = "#e8d8a8";
    ellipse(ctx, isl.x, isl.y, isl.rx, isl.ry);
    ctx.fillStyle = state.dayT > 0.8 ? "#3d6b4f" : "#7fb069";
    ellipse(ctx, isl.x, isl.y, isl.rx * 0.86, isl.ry * 0.86);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ellipse(ctx, isl.x - isl.rx * 0.2, isl.y - isl.ry * 0.25, isl.rx * 0.5, isl.ry * 0.45);
  }
  // trees
  for (const tr of trees) {
    if (tr.x < cam.x - 60 || tr.x > cam.x + canvas.width + 60 || tr.y < cam.y - 60 || tr.y > cam.y + canvas.height + 60) continue;
    ctx.fillStyle = "#5a3d1e"; ctx.fillRect(tr.x - 3, tr.y, 6, 16 * tr.s);
    ctx.fillStyle = "#2d6a4f";
    ctx.beginPath(); ctx.arc(tr.x, tr.y - 14 * tr.s, 20 * tr.s, 0, 7); ctx.fill();
    ctx.fillStyle = "#40916c";
    ctx.beginPath(); ctx.arc(tr.x - 8 * tr.s, tr.y - 22 * tr.s, 13 * tr.s, 0, 7); ctx.fill();
  }
  drawRoute(ctx, state);
  for (const l of LANDMARKS) drawLandmark(ctx, l, state);
  drawBoat(ctx, state);
  if (!state.inBoat) drawPlayer(ctx, state);
  ctx.restore();
  // dusk vignette + lantern glow
  if (state.dayT > 0.62) {
    ctx.fillStyle = `rgba(20,16,60,${(state.dayT - 0.62) * 0.85})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const px = state.player.x - cam.x, py = state.player.y - cam.y;
    const g = ctx.createRadialGradient(px, py, 20, px, py, 300);
    g.addColorStop(0, "rgba(255,190,80,0.55)"); g.addColorStop(1, "rgba(255,190,80,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}
function ellipse(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }

function drawRoute(ctx, state) {
  const q = QUESTS[state.quest];
  if (!q) return;
  const target = landmarkById(state.carrying ? q.to : q.from);
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 6; ctx.setLineDash([4, 26]); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y);
  const midx = (state.player.x + target.x) / 2, midy = Math.min(state.player.y, target.y) - 160;
  ctx.quadraticCurveTo(midx, midy, target.x, target.y); ctx.stroke(); ctx.setLineDash([]);
  const pulse = 26 + Math.sin(state.t * 4) * 7;
  ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(target.x, target.y, pulse, 0, 7); ctx.stroke();
  ctx.fillStyle = "#ffd60a";
  ctx.font = "bold 34px system-ui"; ctx.textAlign = "center";
  ctx.fillText("!", target.x, target.y - 86);
}

function drawLandmark(ctx, l, state) {
  ctx.save(); ctx.translate(l.x, l.y);
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ellipse(ctx, 0, 34, 62, 16);
  ctx.fillStyle = "#fff8e7"; ctx.fillRect(-42, -28, 84, 62);
  ctx.fillStyle = l.color;
  ctx.beginPath(); ctx.moveTo(-54, -28); ctx.lineTo(0, -78); ctx.lineTo(54, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5a3d1e"; ctx.fillRect(-11, -2, 22, 36);
  if (l.kind === "tower") { ctx.fillStyle = "#f2e8cf"; ctx.fillRect(-16, -128, 32, 56); ctx.fillStyle = "#ffd60a"; ctx.beginPath(); ctx.arc(0, -138, 15, 0, 7); ctx.fill(); }
  if (l.kind === "windmill") { ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; for (let i = 0; i < 4; i++) { const a = state.t * 0.7 + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(Math.cos(a) * 52, -92 + Math.sin(a) * 52); ctx.stroke(); } }
  if (l.kind === "pier") { ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-90, 30, 180, 18); for (let i = -4; i <= 4; i++) { ctx.fillStyle = i % 2 ? "#ffd60a" : "#ef476f"; ctx.beginPath(); ctx.arc(i * 22, -58 - Math.abs(i) * -4, 9, 0, 7); ctx.fill(); } }
  if (l.kind === "harbor") { ctx.fillStyle = "#8a5a2b"; ctx.fillRect(-100, 34, 200, 16); }
  ctx.font = "bold 25px system-ui"; ctx.textAlign = "center";
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(10,30,45,0.85)";
  ctx.strokeText(l.name, 0, 74); ctx.fillStyle = "#ffffff"; ctx.fillText(l.name, 0, 74);
  ctx.restore();
}

function drawBoat(ctx, state) {
  const b = state.boat;
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ellipse(ctx, -46, 0, 44, 13);
  ctx.fillStyle = "#8a5a2b";
  ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(18, 24); ctx.lineTo(-44, 20); ctx.lineTo(-56, 0); ctx.lineTo(-44, -20); ctx.lineTo(18, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c98a4b"; ctx.fillRect(-34, -15, 62, 30);
  ctx.strokeStyle = "#5a3d1e"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(30, -58); ctx.stroke();
  ctx.fillStyle = "#ffd60a"; ctx.beginPath(); ctx.arc(30, -66, 14, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(30, -66, 7, 0, 7); ctx.fill();
  ctx.restore();
  if (state.inBoat) drawPlayer(ctx, state, true);
}

function drawPlayer(ctx, state, aboard = false) {
  const p = state.player;
  const bob = aboard ? 0 : Math.abs(Math.sin(p.walk)) * 5;
  ctx.save(); ctx.translate(p.x, p.y - bob);
  ctx.fillStyle = "rgba(0,0,0,0.25)"; ellipse(ctx, 0, 30 + bob, 24, 8);
  ctx.fillStyle = "#264653"; ctx.fillRect(-13, 2, 10, 28); ctx.fillRect(4, 2, 10, 28);
  ctx.fillStyle = "#e4572e"; ctx.fillRect(-17, -34, 34, 40);
  ctx.fillStyle = "#f2c29b"; ctx.beginPath(); ctx.arc(0, -48, 16, 0, 7); ctx.fill();
  ctx.fillStyle = "#f4b942"; ctx.beginPath(); ctx.ellipse(0, -58, 26, 8, 0, 0, 7); ctx.fill(); ctx.fillRect(-13, -76, 26, 18);
  // hand lantern toward the mouse
  ctx.strokeStyle = "#5a3d1e"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(16 * p.face, -22); ctx.lineTo(34 * p.face, -8); ctx.stroke();
  ctx.fillStyle = "#ffd60a"; ctx.beginPath(); ctx.arc(38 * p.face, -2, 11, 0, 7); ctx.fill();
  if (state.carrying) { ctx.fillStyle = "#fff3b0"; ctx.fillRect(-26, -30, 16, 20); ctx.strokeStyle = "#bc6c25"; ctx.strokeRect(-26, -30, 16, 20); }
  ctx.restore();
}

export function drawHud(ctx, canvas, state) {
  const q = QUESTS[state.quest];
  panel(ctx, 18, 16, 560, 108);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 27px system-ui"; ctx.textAlign = "left";
  ctx.fillText("LANTERN TIDE", 38, 52);
  ctx.fillStyle = "#ffffff"; ctx.font = "21px system-ui";
  ctx.fillText(state.won ? "Festival lit — you delivered all 8!" : q ? `Delivery ${state.quest + 1}/8: ${q.text}` : "", 38, 84);
  ctx.font = "18px system-ui"; ctx.fillStyle = "#bfe8d8";
  ctx.fillText(`Landmarks ${state.discovered.size}/12 · Delivered ${state.delivered}/8 · ${state.inBoat ? "By boat" : "On foot"}`, 38, 110);
  // tide + day gauges
  panel(ctx, canvas.width - 268, 16, 250, 108);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui";
  ctx.fillText(state.tide < 0.55 ? "TIDE: LOW — walk" : "TIDE: HIGH — sail", canvas.width - 248, 48);
  bar(ctx, canvas.width - 248, 58, 210, 14, state.tide, state.tide < 0.55 ? "#7fb069" : "#ef476f");
  ctx.fillText("DAY", canvas.width - 248, 96);
  bar(ctx, canvas.width - 248, 102, 210, 12, state.dayT, "#f4b942");
  if (state.messageT > 0) {
    ctx.font = "bold 24px system-ui"; ctx.textAlign = "center";
    const w = ctx.measureText(state.message).width + 48;
    panel(ctx, (canvas.width - w) / 2, canvas.height - 78, w, 52);
    ctx.fillStyle = "#ffffff"; ctx.fillText(state.message, canvas.width / 2, canvas.height - 44);
  }
  ctx.font = "17px system-ui"; ctx.textAlign = "left"; ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("WASD move · E boat/deliver · Shift run · M map", 22, canvas.height - 18);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(8,32,48,0.78)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,10,0.55)"; ctx.lineWidth = 2; ctx.stroke();
}
function bar(ctx, x, y, w, h, f, color) {
  ctx.fillStyle = "rgba(255,255,255,0.2)"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(f, 0, 1), h);
}

export function drawMinimap(ctx, canvas, state) {
  const w = 252, h = 178, x = canvas.width - w - 18, y = canvas.height - h - 18;
  panel(ctx, x - 8, y - 8, w + 16, h + 16);
  ctx.fillStyle = "#1b7f8e"; ctx.fillRect(x, y, w, h);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.fillStyle = "#a7c957";
  for (const isl of ISLANDS) ellipse(ctx, x + isl.x * sx, y + isl.y * sy, isl.rx * sx, isl.ry * sy);
  const q = QUESTS[state.quest];
  if (q) {
    const t = landmarkById(state.carrying ? q.to : q.from);
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 3; ctx.setLineDash([3, 6]);
    ctx.beginPath(); ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + t.x * sx, y + t.y * sy); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#ffd60a"; ctx.beginPath(); ctx.arc(x + t.x * sx, y + t.y * sy, 7, 0, 7); ctx.fill();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(l.id) ? "#ffffff" : "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 3.5, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#ef476f"; ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
}

export function drawBigMap(ctx, canvas, state) {
  ctx.fillStyle = "rgba(6,24,38,0.92)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 40px system-ui"; ctx.textAlign = "center";
  ctx.fillText("PULAU LENTERA — 12 LANDMARKS · 8 DELIVERIES", canvas.width / 2, 58);
  const x = 90, y = 86, w = canvas.width - 180, h = canvas.height - 150;
  ctx.fillStyle = "#1b7f8e"; ctx.fillRect(x, y, w, h);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.strokeStyle = state.tide < 0.55 ? "#e8d8a8" : "rgba(232,216,168,0.4)"; ctx.lineWidth = 14; ctx.lineCap = "round";
  for (const c of CAUSEWAYS) { ctx.beginPath(); ctx.moveTo(x + c.x1 * sx, y + c.y1 * sy); ctx.lineTo(x + c.x2 * sx, y + c.y2 * sy); ctx.stroke(); }
  ctx.fillStyle = "#a7c957";
  for (const isl of ISLANDS) ellipse(ctx, x + isl.x * sx, y + isl.y * sy, isl.rx * sx, isl.ry * sy);
  const q = QUESTS[state.quest];
  if (q) {
    const t = landmarkById(state.carrying ? q.to : q.from);
    ctx.strokeStyle = "#ffd60a"; ctx.lineWidth = 5; ctx.setLineDash([4, 14]);
    ctx.beginPath(); ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.quadraticCurveTo(x + (state.player.x + t.x) / 2 * sx, y + Math.min(state.player.y, t.y) * sy - 50, x + t.x * sx, y + t.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.font = "bold 19px system-ui";
  for (const l of LANDMARKS) {
    ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 9, 0, 7); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(10,30,45,0.9)";
    ctx.strokeText(l.name, x + l.x * sx, y + l.y * sy - 16);
    ctx.fillStyle = "#fff"; ctx.fillText(l.name, x + l.x * sx, y + l.y * sy - 16);
  }
  ctx.fillStyle = "#ef476f"; ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "20px system-ui";
  ctx.fillText("You are the red dot · dotted line = delivery route · M closes the map", canvas.width / 2, canvas.height - 24);
}

export function drawTitle(ctx, canvas, state, trees) {
  drawWorld(ctx, canvas, state, trees);
  ctx.fillStyle = "rgba(6,24,38,0.55)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 92px system-ui";
  ctx.fillText("LANTERN TIDE", canvas.width / 2, 240);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 34px system-ui";
  ctx.fillText("12 landmarks · 8 deliveries · one flooded island", canvas.width / 2, 300);
  ctx.font = "25px system-ui"; ctx.fillStyle = "#bfe8d8";
  ctx.fillText("Walk the causeways at low tide. Sail the lantern boat at high tide.", canvas.width / 2, 356);
  ctx.fillText("Light Festival Pier before dark.", canvas.width / 2, 394);
  ctx.fillStyle = "#ffd60a"; ctx.font = "bold 30px system-ui";
  ctx.fillText("Press Enter or click to play", canvas.width / 2, 486);
  ctx.fillStyle = "#fff"; ctx.font = "21px system-ui";
  ctx.fillText("WASD move · E boat / pick up / deliver · Shift run · M map", canvas.width / 2, 536);
}

// Lantern Tide world data: one flooded island, 12 named landmarks, 8 deliveries.
// The tide is the distinctive system: low tide opens causeways you can walk,
// high tide drowns them and only the lantern boat can cross.

export const WORLD = { w: 3400, h: 2400, name: "Pulau Lentera" };

export const LANDMARKS = [
  { id: "harbor",   name: "Lantern Harbor",   x: 420,  y: 1980, kind: "harbor",   color: "#f4b942" },
  { id: "market",   name: "Salt Market",      x: 760,  y: 1620, kind: "market",   color: "#e4572e" },
  { id: "lighthouse", name: "Dawn Lighthouse", x: 300, y: 420,  kind: "tower",    color: "#f2e8cf" },
  { id: "mangrove", name: "Mangrove Chapel",  x: 980,  y: 980,  kind: "chapel",   color: "#7fb069" },
  { id: "kiln",     name: "Clay Kiln Row",    x: 1420, y: 1760, kind: "kiln",     color: "#bc6c25" },
  { id: "observatory", name: "Tide Observatory", x: 1680, y: 640, kind: "tower", color: "#90e0ef" },
  { id: "orchard",  name: "Starfruit Orchard", x: 2050, y: 1180, kind: "orchard", color: "#ffd60a" },
  { id: "forge",    name: "Anchor Forge",     x: 2320, y: 1860, kind: "forge",    color: "#ef476f" },
  { id: "library",  name: "Flood Library",    x: 2580, y: 900,  kind: "library",  color: "#cdb4db" },
  { id: "windmill", name: "Kite Windmill",    x: 2920, y: 1500, kind: "windmill", color: "#ffafcc" },
  { id: "shrine",   name: "Moon Shrine",      x: 3060, y: 420,  kind: "shrine",   color: "#e0fbfc" },
  { id: "festival", name: "Festival Pier",    x: 1760, y: 2140, kind: "pier",     color: "#ffb703" },
];

// Land masses: ellipses of dry ground. Causeways between them flood at high tide.
export const ISLANDS = [
  { x: 620, y: 1800, rx: 470, ry: 350 },
  { x: 520, y: 760, rx: 400, ry: 470 },
  { x: 1250, y: 1300, rx: 500, ry: 420 },
  { x: 1750, y: 760, rx: 470, ry: 380 },
  { x: 2200, y: 1500, rx: 530, ry: 460 },
  { x: 2850, y: 900, rx: 470, ry: 520 },
  { x: 1750, y: 2050, rx: 450, ry: 260 },
];

export const CAUSEWAYS = [
  { x1: 700, y1: 1500, x2: 900, y2: 1250 },
  { x1: 900, y1: 1050, x2: 700, y2: 900 },
  { x1: 1450, y1: 1150, x2: 1650, y2: 900 },
  { x1: 1800, y1: 1050, x2: 2050, y2: 1250 },
  { x1: 2450, y1: 1350, x2: 2700, y2: 1100 },
  { x1: 1500, y1: 1750, x2: 1700, y2: 2000 },
  { x1: 2050, y1: 1850, x2: 1950, y2: 2050 },
];

export const QUESTS = [
  { from: "harbor", to: "market", cargo: "lamp oil", text: "Carry lamp oil to the Salt Market" },
  { from: "market", to: "mangrove", cargo: "sea salt", text: "Bring sea salt to the Mangrove Chapel" },
  { from: "mangrove", to: "lighthouse", cargo: "wick bundle", text: "Deliver wicks to the Dawn Lighthouse" },
  { from: "lighthouse", to: "observatory", cargo: "tide chart", text: "Take the tide chart to the Observatory" },
  { from: "observatory", to: "orchard", cargo: "glass lenses", text: "Carry glass lenses to the Starfruit Orchard" },
  { from: "orchard", to: "forge", cargo: "starfruit crates", text: "Haul starfruit crates to the Anchor Forge" },
  { from: "forge", to: "library", cargo: "iron lantern frames", text: "Bring iron lantern frames to the Flood Library" },
  { from: "library", to: "festival", cargo: "the First Lantern", text: "Carry the First Lantern to Festival Pier before dark" },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

export function seededTrees(count) {
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const trees = [];
  while (trees.length < count) {
    const isl = ISLANDS[Math.floor(rnd() * ISLANDS.length)];
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.82;
    trees.push({ x: isl.x + Math.cos(a) * isl.rx * r, y: isl.y + Math.sin(a) * isl.ry * r, s: 0.7 + rnd() * 0.9 });
  }
  return trees;
}

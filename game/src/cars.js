// cars.js — the three playable cars and the eight rivals. Each car is a
// different silhouette, a different colour and genuinely different numbers:
// the hatch is nimble, the pickup grips, the three-wheeler drifts.

export const PLAYER_CARS = [
  {
    id: 'kancil',
    name: 'Kancil Hatch',
    tagline: 'Lincah di tikungan sempit',
    bodyColour: '#e8443a',
    roofColour: '#f6e8d8',
    accentColour: '#ffd23f',
    length: 46,
    width: 24,
    wheels: 4,
    topSpeed: 505,
    acceleration: 700,
    steering: 3.05,
    grip: 0.94,
    drift: 0.32,
    description: 'Hatchback mungil yang beloknya cepat dan ringan. Top speed paling rendah, tapi paling lincah di hairpin.',
  },
  {
    id: 'singa',
    name: 'Singa Pickup',
    tagline: 'Grip kuat, keluar tikungan tercepat',
    bodyColour: '#2e6fd8',
    roofColour: '#dfe9f7',
    accentColour: '#ffffff',
    length: 54,
    width: 26,
    wheels: 4,
    topSpeed: 545,
    acceleration: 640,
    steering: 2.5,
    grip: 0.985,
    drift: 0.18,
    description: 'Pickup bak terbuka dengan grip paling kuat. Beloknya tenang, keluar tikungan paling cepat.',
  },
  {
    id: 'bajaj',
    name: 'Bajaj Tiga',
    tagline: 'Roda tiga yang suka nge-drift',
    bodyColour: '#f5a623',
    roofColour: '#2b2b2b',
    accentColour: '#1fa37c',
    length: 44,
    width: 26,
    wheels: 3,
    topSpeed: 525,
    acceleration: 660,
    steering: 2.85,
    grip: 0.8,
    drift: 0.58,
    description: 'Roda tiga ala bajaj: ekornya gampang melayang, drift-nya paling panjang dan paling seru.',
  },
];

export const RIVAL_DEFS = [
  { name: 'Raka', colour: '#8e44ad', car: 'hatch', skill: 0.97 },
  { name: 'Sinta', colour: '#16a085', car: 'pickup', skill: 0.95 },
  { name: 'Bimo', colour: '#c0392b', car: 'hatch', skill: 0.93 },
  { name: 'Dewi', colour: '#d35400', car: 'trike', skill: 0.91 },
  { name: 'Agus', colour: '#7f8c8d', car: 'pickup', skill: 0.89 },
  { name: 'Maya', colour: '#2980b9', car: 'hatch', skill: 0.87 },
  { name: 'Joko', colour: '#27ae60', car: 'trike', skill: 0.85 },
  { name: 'Lestari', colour: '#e84393', car: 'pickup', skill: 0.83 },
];

// Rival body shapes reuse the same three silhouettes, recoloured per driver.
export const RIVAL_SHAPES = {
  hatch: { length: 46, width: 24, wheels: 4, topSpeed: 520, acceleration: 660, steering: 2.8, grip: 0.92, drift: 0.3 },
  pickup: { length: 54, width: 26, wheels: 4, topSpeed: 540, acceleration: 630, steering: 2.5, grip: 0.97, drift: 0.18 },
  trike: { length: 44, width: 26, wheels: 3, topSpeed: 525, acceleration: 650, steering: 2.85, grip: 0.8, drift: 0.55 },
};

export function carShapeForRival(def) {
  return RIVAL_SHAPES[def.car];
}

export function playerCarById(id) {
  return PLAYER_CARS.find((car) => car.id === id) || PLAYER_CARS[0];
}

export function carDisplayName(car) {
  return car.name;
}

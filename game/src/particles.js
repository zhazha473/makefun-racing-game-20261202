// particles.js — drift smoke, grass dust, sparks and the skid marks that
// stay on the road. Skids are painted once onto a persistent canvas so they
// survive frames without costing a draw call per mark.

export function makeParticleSystem() {
  return {
    particles: [],
    skidCanvas: null,
    skidCtx: null,
    skidMarks: 0,
  };
}

export function initSkidLayer(system, worldWidth, worldHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = worldWidth;
  canvas.height = worldHeight;
  system.skidCanvas = canvas;
  system.skidCtx = canvas.getContext('2d');
}

export function spawnSmoke(system, x, y, vx, vy, strength, colour) {
  if (system.particles.length > 420) return;
  system.particles.push({
    kind: 'smoke',
    x,
    y,
    vx: vx + (Math.random() - 0.5) * 30,
    vy: vy + (Math.random() - 0.5) * 30,
    life: 0.9 + Math.random() * 0.5,
    age: 0,
    size: 7 + Math.random() * 9 + strength * 6,
    colour: colour || 'rgba(235,235,225,0.55)',
  });
}

export function spawnDust(system, x, y, vx, vy) {
  if (system.particles.length > 420) return;
  system.particles.push({
    kind: 'dust',
    x,
    y,
    vx: vx * 0.4 + (Math.random() - 0.5) * 40,
    vy: vy * 0.4 + (Math.random() - 0.5) * 40,
    life: 0.6 + Math.random() * 0.4,
    age: 0,
    size: 6 + Math.random() * 8,
    colour: 'rgba(190,160,110,0.5)',
  });
}

export function spawnSparks(system, x, y, vx, vy) {
  for (let i = 0; i < 6; i++) {
    if (system.particles.length > 420) return;
    system.particles.push({
      kind: 'spark',
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 220,
      vy: vy + (Math.random() - 0.5) * 220,
      life: 0.25 + Math.random() * 0.2,
      age: 0,
      size: 2 + Math.random() * 2,
      colour: '#ffd23f',
    });
  }
}

export function addSkidMark(system, x1, y1, x2, y2, width) {
  if (!system.skidCtx) return;
  const ctx = system.skidCtx;
  ctx.strokeStyle = 'rgba(20, 18, 16, 0.42)';
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  system.skidMarks += 1;
  // Fade the oldest marks out so the layer never turns into a black carpet.
  if (system.skidMarks % 900 === 0) {
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, system.skidCanvas.width, system.skidCanvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }
}

export function updateParticles(system, dt) {
  const alive = [];
  for (const p of system.particles) {
    p.age += dt;
    if (p.age >= p.life) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
    if (p.kind === 'smoke') p.size += 26 * dt;
    alive.push(p);
  }
  system.particles = alive;
}

export function drawParticles(ctx, system) {
  for (const p of system.particles) {
    const t = 1 - p.age / p.life;
    if (p.kind === 'smoke' || p.kind === 'dust') {
      ctx.globalAlpha = t * 0.55;
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = t;
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
  }
  ctx.globalAlpha = 1;
}

export const TOTAL_WAVES = 10;
export const QUESTIONS_PER_WAVE = 3;

export function upgradesForCorrectAnswers(correct) {
  return Math.max(0, correct - 1);
}

export const upgrades = [
  { id: "speed", name: "Thrusters", detail: "Move 18% faster", icon: "➤" },
  { id: "damage", name: "Power shot", detail: "+1 weapon damage", icon: "✦" },
  { id: "fireRate", name: "Rapid fire", detail: "Shoot 15% faster", icon: "≋" },
  { id: "dash", name: "Dash drive", detail: "Unlock the dash ability", icon: "⚡" },
  { id: "repair", name: "Hull repair", detail: "Restore 30 hull", icon: "+" }
];

export function newShip() {
  return { speed: 170, damage: 1, fireDelay: 0.55, dashLevel: 0, health: 100 };
}

export function applyUpgrade(ship, id) {
  switch (id) {
    case "speed": ship.speed *= 1.18; break;
    case "damage": ship.damage += 1; break;
    case "fireRate": ship.fireDelay = Math.max(0.13, ship.fireDelay * 0.85); break;
    case "dash": ship.dashLevel = Math.min(5, ship.dashLevel + 1); break;
    case "repair": ship.health = Math.min(100, ship.health + 30); break;
    default: throw new Error("Unknown upgrade");
  }
}

export function waveComposition(wave) {
  return { asteroids: 5 + wave * 2, enemies: wave > TOTAL_WAVES / 2 ? wave - TOTAL_WAVES / 2 + 1 : 0 };
}

export function asteroidStats(wave, size) {
  return { radius: 20 + size * 24 + wave * 0.6, hp: 3 + Math.floor(size * 5) + Math.floor(wave / 2) };
}

export function asteroidDamage(radius) {
  return Math.round(10 + radius / 3);
}

export function moveAsteroid(asteroid, dt, width, height) {
  asteroid.x += asteroid.vx * dt;
  asteroid.y += asteroid.vy * dt;
  const { radius } = asteroid;
  if (!asteroid.entered && asteroid.x >= radius && asteroid.x <= width - radius &&
      asteroid.y >= radius && asteroid.y <= height - radius) asteroid.entered = true;
  if (!asteroid.entered) return;

  if (!asteroid.bounced) {
    const hitX = (asteroid.x < radius && asteroid.vx < 0) || (asteroid.x > width - radius && asteroid.vx > 0);
    const hitY = (asteroid.y < radius && asteroid.vy < 0) || (asteroid.y > height - radius && asteroid.vy > 0);
    if (hitX || hitY) {
      if (hitX) { asteroid.x = Math.max(radius, Math.min(width - radius, asteroid.x)); asteroid.vx *= -1; }
      if (hitY) { asteroid.y = Math.max(radius, Math.min(height - radius, asteroid.y)); asteroid.vy *= -1; }
      asteroid.bounced = true;
    }
  } else {
    const margin = radius + 2;
    if (asteroid.x < -margin) asteroid.x = width + margin;
    else if (asteroid.x > width + margin) asteroid.x = -margin;
    if (asteroid.y < -margin) asteroid.y = height + margin;
    else if (asteroid.y > height + margin) asteroid.y = -margin;
  }
}

export function bounceAsteroids(a, b) {
  if (!a.entered || !b.entered) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const overlap = a.radius + b.radius - distance;
  if (overlap <= 0) return;
  const nx = distance ? dx / distance : 1;
  const ny = distance ? dy / distance : 0;
  const massA = a.radius ** 2;
  const massB = b.radius ** 2;
  const totalMass = massA + massB;
  a.x -= nx * overlap * massB / totalMass;
  a.y -= ny * overlap * massB / totalMass;
  b.x += nx * overlap * massA / totalMass;
  b.y += ny * overlap * massA / totalMass;
  const relativeSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relativeSpeed >= 0) return;
  const impulse = -2 * relativeSpeed / (1 / massA + 1 / massB);
  a.vx -= impulse * nx / massA;
  a.vy -= impulse * ny / massA;
  b.vx += impulse * nx / massB;
  b.vy += impulse * ny / massB;
}

export function rotateToward(current, target, maxStep) {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-maxStep, Math.min(maxStep, difference));
}

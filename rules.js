export const TOTAL_WAVES = 10;

export const upgrades = [
  { id: "speed", name: "Thrusters", detail: "Move 18% faster", icon: "➤" },
  { id: "damage", name: "Power shot", detail: "+1 weapon damage", icon: "✦" },
  { id: "fireRate", name: "Rapid fire", detail: "Shoot 15% faster", icon: "≋" },
  { id: "dash", name: "Dash drive", detail: "Unlock or improve your dash", icon: "⚡" },
  { id: "repair", name: "Hull repair", detail: "Restore 30 hull", icon: "+" }
];

export function newShip() {
  return { speed: 210, damage: 1, fireDelay: 0.55, dashLevel: 0, health: 100 };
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
  return { asteroids: 3 + wave, enemies: wave > TOTAL_WAVES / 2 ? Math.ceil((wave - TOTAL_WAVES / 2) / 2) : 0 };
}

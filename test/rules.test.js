import test from "node:test";
import assert from "node:assert/strict";
import { questions, shuffledQuestions } from "../questions.js";
import { TOTAL_WAVES, upgradesForCorrectAnswers, upgrades, newShip, applyUpgrade, waveComposition, asteroidStats, asteroidDamage, moveAsteroid, bounceAsteroids, rotateToward } from "../rules.js";

test("upgrade rewards depend on correct answers in the round", () => {
  assert.deepEqual([0, 1, 2, 3].map(upgradesForCorrectAnswers), [0, 0, 1, 2]);
});

test("questions cover units 1–3 with valid answers and explanations", () => {
  assert.deepEqual([...new Set(questions.map(q => q.unit))].sort(), [1, 2, 3]);
  assert.ok(questions.length >= TOTAL_WAVES);
  for (const q of questions) {
    assert.ok(q.prompt && q.topic && q.explanation);
    assert.equal(q.choices.length, 4);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length);
  }
  const first = shuffledQuestions(() => 0);
  const second = shuffledQuestions(() => 0.99);
  assert.equal(new Set(first).size, questions.length);
  assert.deepEqual(new Set(first), new Set(questions));
  assert.notDeepEqual(first, second);
});

test("asteroids bounce off a wall once after entering, then wrap", () => {
  const asteroid = { x: -11, y: 50, vx: 10, vy: 0, radius: 10, entered: false, bounced: false };
  moveAsteroid(asteroid, 1, 100, 100);
  assert.equal(asteroid.bounced, false);
  moveAsteroid(asteroid, 2, 100, 100);
  assert.equal(asteroid.entered, true);
  asteroid.x = 89;
  moveAsteroid(asteroid, 0.2, 100, 100);
  assert.equal(asteroid.x, 90);
  assert.equal(asteroid.vx, -10);
  assert.equal(asteroid.bounced, true);
  asteroid.x = -12;
  moveAsteroid(asteroid, 0.2, 100, 100);
  assert.equal(asteroid.x, 112);
  assert.equal(asteroid.vx, -10);
});

test("asteroids separate and exchange momentum only when approaching", () => {
  const a = { x: 30, y: 50, vx: 10, vy: 0, radius: 10, entered: true };
  const b = { x: 48, y: 50, vx: -10, vy: 0, radius: 10, entered: true };
  bounceAsteroids(a, b);
  assert.equal(a.vx, -10);
  assert.equal(b.vx, 10);
  assert.equal(b.x - a.x, 20);
  a.x += 1;
  bounceAsteroids(a, b);
  assert.equal(a.vx, -10);
  assert.equal(b.vx, 10);
  assert.ok(asteroidDamage(40) > asteroidDamage(20));
});

test("hostile ships appear only after the halfway wave", () => {
  for (let wave = 1; wave <= TOTAL_WAVES; wave++) {
    const composition = waveComposition(wave);
    assert.ok(composition.asteroids > 0);
    assert.equal(composition.enemies > 0, wave > TOTAL_WAVES / 2);
  }
});

test("waves have more targets and larger asteroids take more hits", () => {
  assert.ok(waveComposition(1).asteroids > 4);
  assert.ok(waveComposition(6).enemies > 1);
  assert.ok(waveComposition(10).enemies > waveComposition(6).enemies);
  const small = asteroidStats(1, 0);
  const large = asteroidStats(1, 0.99);
  assert.ok(large.radius > small.radius);
  assert.ok(large.hp > small.hp);
  assert.ok(asteroidStats(10, 0.5).hp > asteroidStats(1, 0.5).hp);
});

test("rotation takes small steps along the shortest path", () => {
  assert.equal(rotateToward(0, 1, 0.1), 0.1);
  assert.ok(Math.abs(rotateToward(0, 0.05, 0.1) - 0.05) < 1e-10);
  assert.ok(rotateToward(Math.PI - 0.1, -Math.PI + 0.1, 0.05) > Math.PI - 0.1);
});

test("all upgrades affect the ship and respect limits", () => {
  const ship = newShip();
  for (const upgrade of upgrades) applyUpgrade(ship, upgrade.id);
  assert.ok(ship.speed > 170);
  assert.equal(ship.damage, 2);
  assert.ok(ship.fireDelay < 0.55);
  assert.equal(ship.dashLevel, 1);
  assert.equal(ship.health, 100);
  ship.health = 60;
  applyUpgrade(ship, "repair");
  assert.equal(ship.health, 90);
  for (let i = 0; i < 100; i++) {
    applyUpgrade(ship, "fireRate");
    applyUpgrade(ship, "dash");
    applyUpgrade(ship, "repair");
  }
  assert.equal(ship.fireDelay, 0.13);
  assert.equal(ship.dashLevel, 5);
  assert.equal(ship.health, 100);
  assert.throws(() => applyUpgrade(ship, "unknown"));
});

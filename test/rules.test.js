import test from "node:test";
import assert from "node:assert/strict";
import { questions, questionForWave } from "../questions.js";
import { TOTAL_WAVES, upgrades, newShip, applyUpgrade, waveComposition, asteroidStats, rotateToward } from "../rules.js";

test("questions cover units 1–3 with valid answers and explanations", () => {
  assert.deepEqual([...new Set(questions.map(q => q.unit))].sort(), [1, 2, 3]);
  assert.ok(questions.length >= TOTAL_WAVES);
  for (const q of questions) {
    assert.ok(q.prompt && q.topic && q.explanation);
    assert.equal(q.choices.length, 4);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length);
  }
  const seen = new Set();
  for (let offset = 0; offset < questions.length / 3; offset++) {
    for (let wave = 1; wave <= TOTAL_WAVES; wave++) {
      const question = questionForWave(wave, offset);
      assert.equal(question.unit, (wave - 1) % 3 + 1);
      seen.add(question);
    }
  }
  assert.equal(seen.size, questions.length);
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
  assert.ok(ship.speed > 210);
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

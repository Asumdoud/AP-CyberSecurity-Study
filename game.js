import { shuffledQuestions } from "./questions.js";
import { TOTAL_WAVES, QUESTIONS_PER_WAVE, upgradesForCorrectAnswers, upgrades, newShip, applyUpgrade, waveComposition, asteroidStats, asteroidDamage, moveAsteroid, bounceAsteroids, rotateToward } from "./rules.js";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#overlay");
const panel = document.querySelector("#panel");
const status = document.querySelector("#status");
const waveLabel = document.querySelector("#wave");
const healthLabel = document.querySelector("#health");
const accuracyLabel = document.querySelector("#accuracy");
const keys = new Set();
const pointer = { x: canvas.width / 2, y: 0, firing: false, queued: false, id: null };
const width = canvas.width;
const height = canvas.height;
const stars = Array.from({ length: 85 }, () => ({ x: Math.random() * width, y: Math.random() * height, r: Math.random() * 1.4 }));
let ship, wave, correct, answered, phase, objects, shots, enemyShots, fireTimer, dashTimer, dashTime, invulnerable, angle, lastTime, picks, questionDeck, questionIndex, roundCorrect, answerHistory;

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element("button", className, text);
  node.addEventListener("click", action);
  return node;
}

function upgradeIcon(id) {
  const icons = {
    speed: [["path", { d: "M5 19 19 5m-8 0h8v8" }]],
    damage: [["circle", { cx: "12", cy: "12", r: "8" }], ["path", { d: "M12 8v8m-4-4h8" }]],
    fireRate: [["path", { d: "M4 7h16M4 12h12M4 17h8" }]],
    dash: [["path", { d: "m13 2-3 8h7l-6 12 1-9H6l7-11Z" }]],
    repair: [["path", { d: "M12 5v14m-7-7h14" }]]
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attributes] of icons[id]) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    svg.append(shape);
  }
  return svg;
}

function updateHud() {
  waveLabel.textContent = `${String(wave).padStart(2, "0")} / ${TOTAL_WAVES}`;
  healthLabel.textContent = Math.max(0, Math.ceil(ship.health));
  accuracyLabel.textContent = answered ? `${Math.round(correct / answered * 100)}%` : "—";
}

function showPanel(label, title, description) {
  keys.clear();
  pointer.firing = false;
  pointer.queued = false;
  pointer.id = null;
  overlay.hidden = false;
  overlay.scrollTop = 0;
  panel.replaceChildren();
  panel.append(element("p", "eyebrow", label), element("h2", "", title), element("p", "panel-copy", description));
}

function reset() {
  ship = { ...newShip(), x: width / 2, y: height / 2 };
  wave = 1;
  correct = 0;
  answered = 0;
  questionDeck = shuffledQuestions();
  questionIndex = 0;
  roundCorrect = 0;
  answerHistory = [];
  picks = 0;
  phase = "question";
  objects = [];
  shots = [];
  enemyShots = [];
  angle = -Math.PI / 2;
  updateHud();
  showQuestion();
}

function showQuestion() {
  phase = "question";
  status.textContent = "Knowledge check";
  if (!questionDeck.length) questionDeck = shuffledQuestions();
  const question = questionDeck.pop();
  showPanel("Knowledge check", question.prompt, `Question ${questionIndex + 1} of ${QUESTIONS_PER_WAVE}. Get two correct for one upgrade, or all three for two.`);
  const choices = element("div", "choices", "");
  question.choices.forEach((choice, index) => {
    choices.append(button(`${String.fromCharCode(65 + index)}. ${choice}`, "choice", () => {
      const isCorrect = index === question.answer;
      answerHistory.push({ question, selected: index });
      answered++;
      if (isCorrect) { correct++; roundCorrect++; }
      picks = upgradesForCorrectAnswers(roundCorrect);
      updateHud();
      choices.querySelectorAll("button").forEach((item, i) => {
        item.disabled = true;
        if (i === question.answer) item.classList.add("correct");
        else if (i === index) item.classList.add("incorrect");
      });
      const feedback = element("p", "feedback", `${isCorrect ? "Correct." : "Incorrect."} ${question.explanation}`);
      const lastQuestion = questionIndex === QUESTIONS_PER_WAVE - 1;
      const nextLabel = !lastQuestion ? "Next question" : picks ? `Continue · ${picks} upgrade${picks === 1 ? "" : "s"}` : "Start wave · no upgrades";
      choices.after(feedback, button(nextLabel, "primary", () => {
        if (lastQuestion) {
          if (picks) showUpgrades();
          else startWave();
        }
        else { questionIndex++; showQuestion(); }
      }));
    }));
  });
  panel.append(choices);
}

function showUpgrades() {
  phase = "upgrade";
  status.textContent = "Ship upgrades";
  showPanel("Loadout · Ship upgrades", "Choose an upgrade", `${picks} upgrade ${picks === 1 ? "selection" : "selections"} remaining. Two correct answers earn one upgrade; three earn two.`);
  const grid = element("div", "upgrades", "");
  upgrades.forEach(upgrade => {
    const dashUnlocked = upgrade.id === "dash" && ship.dashLevel > 0;
    const dashMaxed = dashUnlocked && ship.dashLevel === 5;
    const item = button("", "upgrade", () => {
      applyUpgrade(ship, upgrade.id);
      updateHud();
      picks--;
      if (picks) showUpgrades();
      else startWave();
    });
    item.disabled = dashMaxed;
    const name = dashUnlocked ? "Upgrade dash" : upgrade.name;
    const detail = dashMaxed ? "Dash fully upgraded" : dashUnlocked ? "Reduce dash cooldown" : upgrade.detail;
    const icon = element("span", "upgrade-icon", "");
    icon.append(upgradeIcon(upgrade.id));
    item.append(icon, element("strong", "", name), element("small", "", detail));
    grid.append(item);
  });
  panel.append(grid);
}

function edgePosition(radius = 17) {
  const margin = radius + 1;
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * width, y: -margin };
  if (side === 1) return { x: width + margin, y: Math.random() * height };
  if (side === 2) return { x: Math.random() * width, y: height + margin };
  return { x: -margin, y: Math.random() * height };
}

function startWave() {
  const composition = waveComposition(wave);
  objects = [];
  shots = [];
  enemyShots = [];
  ship.x = width / 2;
  ship.y = height / 2;
  fireTimer = 0;
  dashTimer = 0;
  dashTime = 0;
  invulnerable = 1.5;
  for (let i = 0; i < composition.asteroids; i++) {
    const stats = asteroidStats(wave, Math.random());
    const position = edgePosition(stats.radius);
    const direction = Math.atan2(height / 2 - position.y, width / 2 - position.x) + (Math.random() - 0.5);
    objects.push({ ...position, ...stats, maxHp: stats.hp, type: "asteroid", entered: false, bounced: false, vx: Math.cos(direction) * (45 + wave * 4), vy: Math.sin(direction) * (45 + wave * 4) });
  }
  for (let i = 0; i < composition.enemies; i++) {
    objects.push({ ...edgePosition(), type: "enemy", radius: 17, hp: 3 + Math.floor(wave / 3), cooldown: 1.5 + Math.random() });
  }
  status.textContent = "Wave in progress";
  overlay.hidden = true;
  phase = "playing";
  lastTime = 0;
}

function finish(won) {
  phase = "finished";
  status.textContent = won ? "Mission complete" : "Ship lost";
  showPanel(won ? "Mission complete" : "Mission ended", won ? "Orbit secured" : "Ship lost", `You answered ${correct} of ${answered} questions correctly${won ? " and cleared all 10 waves" : ` and reached wave ${wave}`}.`);
  panel.append(button("Play again", "primary", reset));
  const review = element("section", "review", "");
  review.append(element("h3", "", "Answer review"), element("p", "review-intro", "Review each question, its unit and topic, and your answer."));
  for (const { question, selected } of answerHistory) {
    const item = element("details", "review-item", "");
    const result = selected === question.answer ? "Correct" : "Incorrect";
    item.append(
      element("summary", "", `${result} · Unit ${question.unit} · ${question.topic}: ${question.prompt}`),
      element("p", "", `Your answer: ${question.choices[selected]}`),
      element("p", "", `Correct answer: ${question.choices[question.answer]}`),
      element("p", "", question.explanation)
    );
    review.append(item);
  }
  panel.append(review);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function update(dt) {
  let dx = Number(keys.has("ArrowRight") || keys.has("d")) - Number(keys.has("ArrowLeft") || keys.has("a"));
  let dy = Number(keys.has("ArrowDown") || keys.has("s")) - Number(keys.has("ArrowUp") || keys.has("w"));
  const length = Math.hypot(dx, dy);
  if (length) { dx /= length; dy /= length; }
  dashTimer = Math.max(0, dashTimer - dt);
  dashTime = Math.max(0, dashTime - dt);
  invulnerable = Math.max(0, invulnerable - dt);
  if (keys.has("Shift") && ship.dashLevel && !dashTimer && length) {
    dashTime = 0.18;
    dashTimer = Math.max(1.2, 4 - ship.dashLevel * 0.5);
    invulnerable = 0.25;
  }
  ship.x = Math.max(12, Math.min(width - 12, ship.x + dx * ship.speed * (dashTime ? 3 : 1) * dt));
  ship.y = Math.max(12, Math.min(height - 12, ship.y + dy * ship.speed * (dashTime ? 3 : 1) * dt));
  fireTimer -= dt;
  const aimX = pointer.x - ship.x;
  const aimY = pointer.y - ship.y;
  if (aimX || aimY) angle = rotateToward(angle, Math.atan2(aimY, aimX), 8 * dt);
  if ((pointer.firing || pointer.queued) && fireTimer <= 0) {
    shots.push({ x: ship.x, y: ship.y, vx: Math.cos(angle) * 500, vy: Math.sin(angle) * 500, damage: ship.damage });
    fireTimer = ship.fireDelay;
  }
  pointer.queued = false;
  for (const object of objects) {
    if (object.type === "enemy") {
      const direction = Math.atan2(ship.y - object.y, ship.x - object.x);
      const speed = distance(ship, object) > 180 ? 65 : 0;
      object.x += Math.cos(direction) * speed * dt;
      object.y += Math.sin(direction) * speed * dt;
      object.cooldown -= dt;
      if (object.cooldown <= 0) {
        enemyShots.push({ x: object.x, y: object.y, vx: Math.cos(direction) * 185, vy: Math.sin(direction) * 185 });
        object.cooldown = 2;
      }
    } else {
      moveAsteroid(object, dt, width, height);
    }
    if (!invulnerable && distance(ship, object) < object.radius + 11) {
      ship.health -= object.type === "asteroid" ? asteroidDamage(object.radius) : 15;
      invulnerable = 1;
    }
  }
  const asteroids = objects.filter(object => object.type === "asteroid");
  for (let i = 0; i < asteroids.length; i++) {
    for (let j = i + 1; j < asteroids.length; j++) bounceAsteroids(asteroids[i], asteroids[j]);
  }
  for (const shot of [...shots, ...enemyShots]) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.x < -40 || shot.x > width + 40 || shot.y < -40 || shot.y > height + 40) shot.dead = true;
  }
  for (const shot of shots) {
    const hit = objects.find(object => object.hp > 0 && distance(shot, object) < object.radius);
    if (hit && !shot.dead) { hit.hp -= shot.damage; shot.dead = true; }
  }
  for (const shot of enemyShots) {
    if (!shot.dead && !invulnerable && distance(shot, ship) < 14) {
      shot.dead = true;
      ship.health -= 10;
      invulnerable = 0.7;
    }
  }
  objects = objects.filter(object => object.hp > 0);
  shots = shots.filter(shot => !shot.dead);
  enemyShots = enemyShots.filter(shot => !shot.dead);
  updateHud();
  if (ship.health <= 0) finish(false);
  else if (!objects.length) {
    if (wave === TOTAL_WAVES) finish(true);
    else { wave++; questionIndex = 0; roundCorrect = 0; picks = 0; updateHud(); showQuestion(); }
  }
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#080e20";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#53617e";
  for (const star of stars) { ctx.globalAlpha = 0.5; ctx.fillRect(star.x, star.y, star.r, star.r); }
  ctx.globalAlpha = 1;
  for (const object of objects) {
    ctx.save();
    ctx.translate(object.x, object.y);
    ctx.strokeStyle = object.type === "enemy" ? "#ff7d91" : "#8998b4";
    ctx.lineWidth = 2;
    ctx.fillStyle = object.type === "enemy" ? "#49283c" : "#273248";
    ctx.beginPath();
    const sides = object.type === "enemy" ? 4 : 7;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides;
      const r = object.radius * (object.type === "asteroid" && i % 2 ? 0.8 : 1);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (object.type === "asteroid" && object.hp < object.maxHp) {
      const r = object.radius;
      ctx.strokeStyle = "#b3c1d6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, -r * 0.4); ctx.lineTo(-r * 0.2, -r * 0.1); ctx.lineTo(-r * 0.35, r * 0.15); ctx.lineTo(r * 0.1, r * 0.35);
      if (object.hp <= object.maxHp / 2) {
        ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(r * 0.15, -r * 0.25); ctx.lineTo(r * 0.5, -r * 0.1);
        ctx.moveTo(-r * 0.35, r * 0.15); ctx.lineTo(-r * 0.5, r * 0.5);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const shot of [...shots, ...enemyShots]) {
    ctx.fillStyle = enemyShots.includes(shot) ? "#ff8295" : "#aaffd6";
    ctx.beginPath(); ctx.arc(shot.x, shot.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (ship && (phase !== "playing" || !invulnerable || Math.floor(invulnerable * 10) % 2)) {
    ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(angle);
    ctx.fillStyle = "#b8ffe0"; ctx.strokeStyle = "#4fe6ae"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, -10); ctx.lineTo(-7, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

function frame(time) {
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  if (phase === "playing") update(dt);
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (phase === "playing" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) event.preventDefault();
  keys.add(key);
});
window.addEventListener("keyup", event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
window.addEventListener("blur", () => { keys.clear(); pointer.firing = false; pointer.queued = false; pointer.id = null; });
function aimAt(event) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = (event.clientX - bounds.left) * width / bounds.width;
  pointer.y = (event.clientY - bounds.top) * height / bounds.height;
}
canvas.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse" || event.pointerId === pointer.id) aimAt(event);
});
canvas.addEventListener("pointerdown", event => {
  if (phase !== "playing" || pointer.id !== null || (event.pointerType === "mouse" && event.button !== 0)) return;
  event.preventDefault();
  aimAt(event);
  pointer.firing = true;
  pointer.queued = true;
  pointer.id = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
});
function stopFiring(event) {
  if (event.pointerId === pointer.id) { pointer.firing = false; pointer.id = null; }
}
canvas.addEventListener("pointerup", stopFiring);
canvas.addEventListener("pointercancel", stopFiring);
canvas.addEventListener("lostpointercapture", stopFiring);
document.querySelectorAll("[data-key]").forEach(control => {
  const key = control.dataset.key;
  control.addEventListener("pointerdown", event => { event.preventDefault(); control.setPointerCapture(event.pointerId); keys.add(key); });
  control.addEventListener("pointerup", () => keys.delete(key));
  control.addEventListener("pointercancel", () => keys.delete(key));
  control.addEventListener("lostpointercapture", () => keys.delete(key));
});

reset();
requestAnimationFrame(frame);

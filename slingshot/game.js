const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const STONE_RADIUS = 13;
const MAX_PULL = 110;
const POWER = 0.022;

let W, H, groundY, sling;
let levelIndex = 0, score = 0, stonesLeft = 0;
let blocks = [], lanterns = [], stone = null, dragging = null, waitTimer = 0, finished = false;

function resize() {
  W = innerWidth;
  H = innerHeight;
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  groundY = H - 70;
  sling = { x: Math.max(110, W * 0.14), y: groundY - 120 };
}

function startLevel(i) {
  levelIndex = i;
  const level = LEVELS[i];
  ({ blocks, lanterns } = buildLevel(level, W, groundY));
  stonesLeft = level.stones;
  stone = null;
  finished = false;
  $('banner').style.display = 'none';
  updateHud();
}

function updateHud() {
  $('level').textContent = levelIndex + 1;
  $('stones').textContent = stonesLeft;
  $('score').textContent = score;
}

function showBanner(text, button, action) {
  finished = true;
  $('bannerText').textContent = text;
  $('bannerBtn').textContent = button;
  $('bannerBtn').onclick = action;
  $('banner').style.display = 'flex';
}

function pointer(e) {
  return { x: e.clientX, y: e.clientY };
}

canvas.addEventListener('pointerdown', (e) => {
  if (finished || stone || stonesLeft === 0) return;
  const p = pointer(e);
  if (Math.hypot(p.x - sling.x, p.y - sling.y) < 60) dragging = clampPull(p);
});

canvas.addEventListener('pointermove', (e) => {
  if (dragging) dragging = clampPull(pointer(e));
});

canvas.addEventListener('pointerup', () => {
  if (!dragging) return;
  const dx = sling.x - dragging.x, dy = sling.y - dragging.y;
  if (Math.hypot(dx, dy) > 15) {
    stone = { x: dragging.x, y: dragging.y, r: STONE_RADIUS, vx: dx * POWER, vy: dy * POWER, resting: false, age: 0 };
    stonesLeft -= 1;
    updateHud();
  }
  dragging = null;
});

function clampPull(p) {
  const dx = p.x - sling.x, dy = p.y - sling.y;
  const d = Math.hypot(dx, dy);
  if (d <= MAX_PULL) return p;
  return { x: sling.x + (dx / d) * MAX_PULL, y: sling.y + (dy / d) * MAX_PULL };
}

function breakLantern(l) {
  if (l.broken) return;
  l.broken = true;
  score += 500;
  updateHud();
}

function update(dt) {
  if (stone) {
    stepBody(stone, dt, groundY);
    stone.age += dt;
    for (const b of blocks) {
      const hit = circleRectHit(stone, b);
      if (!hit) continue;
      knock(b, stone.vx * 0.5, stone.vy * 0.3 - 0.05);
      score += 10;
      stone.x += hit.nx * hit.depth;
      stone.y += hit.ny * hit.depth;
      if (Math.abs(hit.nx) > Math.abs(hit.ny)) stone.vx *= -0.3; else stone.vy *= -0.3;
    }
    for (const l of lanterns) {
      if (!l.broken && Math.hypot(stone.x - l.x, stone.y - l.y) < stone.r + l.r) breakLantern(l);
    }
    const stopped = speed(stone) < 0.03 && Math.abs(stone.y + stone.r - groundY) < 2;
    if (stopped || stone.x > W + 100 || stone.x < -100 || stone.age > 9000) stone = null;
  }

  for (const b of blocks) {
    if (b.resting && !isSupported(b, blocks, groundY)) b.resting = false;
    if (b.resting) continue;
    stepBody(b, dt, groundY);
    landOnBlocks(b, blocks);
    for (const l of lanterns) {
      if (!l.broken && circleRectHit(l, b) && speed(b) > 0.15) breakLantern(l);
    }
    settle(b);
  }

  for (const l of lanterns) {
    if (l.broken) continue;
    if (l.resting && !isSupported(l, blocks, groundY)) l.resting = false;
    if (l.resting) continue;
    stepBody(l, dt, groundY);
    for (const b of blocks) {
      const hit = circleRectHit(l, b);
      if (hit && b.resting && hit.ny < -0.5 && l.vy > 0) {
        l.y += hit.ny * hit.depth;
        l.landingSpeed = l.vy;
        l.vy = 0;
      }
    }
    // A lantern survives a short drop but not a fall.
    if (l.landingSpeed > 0.45) breakLantern(l);
    l.landingSpeed = 0;
    settle(l);
  }

  checkEnd(dt);
}

function checkEnd(dt) {
  if (finished) return;
  const moving = stone || blocks.some((b) => !b.resting) || lanterns.some((l) => !l.broken && !l.resting);
  waitTimer = moving ? 0 : waitTimer + dt;
  if (waitTimer < 600) return;

  if (lanterns.every((l) => l.broken)) {
    score += stonesLeft * 1000;
    updateHud();
    const last = levelIndex === LEVELS.length - 1;
    showBanner(last ? `You won! Score ${score}` : 'Level cleared!', last ? 'Play again' : 'Next level', () => {
      if (last) score = 0;
      startLevel(last ? 0 : levelIndex + 1);
    });
  } else if (stonesLeft === 0) {
    showBanner('Out of stones', 'Try again', () => startLevel(levelIndex));
  }
}

function draw() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#6ec3f2');
  sky.addColorStop(1, '#d4f0ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#5aa64a';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#4b8f3d';
  ctx.fillRect(0, groundY, W, 6);

  // Slingshot frame.
  ctx.strokeStyle = '#6b3f1d';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sling.x, groundY);
  ctx.lineTo(sling.x, sling.y + 30);
  ctx.lineTo(sling.x - 18, sling.y);
  ctx.moveTo(sling.x, sling.y + 30);
  ctx.lineTo(sling.x + 18, sling.y);
  ctx.stroke();

  if (dragging) {
    drawAim();
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sling.x - 18, sling.y);
    ctx.lineTo(dragging.x, dragging.y);
    ctx.lineTo(sling.x + 18, sling.y);
    ctx.stroke();
    drawStone(dragging.x, dragging.y);
  } else if (!stone && stonesLeft > 0 && !finished) {
    drawStone(sling.x, sling.y);
  }

  for (const b of blocks) {
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  }

  for (const l of lanterns) {
    if (l.broken) continue;
    const glow = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
    glow.addColorStop(0, '#fff6b0');
    glow.addColorStop(1, '#f0a020');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a3e00';
    ctx.fillRect(l.x - 5, l.y - l.r - 4, 10, 5);
  }

  if (stone) drawStone(stone.x, stone.y);
}

function drawStone(x, y) {
  ctx.fillStyle = '#6d7480';
  ctx.beginPath();
  ctx.arc(x, y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9aa1ac';
  ctx.beginPath();
  ctx.arc(x - 4, y - 4, 4, 0, Math.PI * 2);
  ctx.fill();
}

// Dotted preview of the flight path for the current pull.
function drawAim() {
  let x = dragging.x, y = dragging.y;
  let vx = (sling.x - x) * POWER, vy = (sling.y - y) * POWER;
  ctx.fillStyle = 'rgb(255 255 255 / .8)';
  for (let i = 0; i < 18; i++) {
    for (let s = 0; s < 4; s++) {
      vy += GRAVITY * 16;
      x += vx * 16;
      y += vy * 16;
    }
    if (y > groundY) break;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

let last = performance.now();
function frame(now) {
  // Fixed small steps keep fast stones from passing through thin blocks.
  let elapsed = Math.min(100, now - last);
  last = now;
  while (elapsed > 0) {
    const dt = Math.min(4, elapsed);
    update(dt);
    elapsed -= dt;
  }
  draw();
  requestAnimationFrame(frame);
}

addEventListener('resize', () => {
  resize();
  startLevel(levelIndex);
});

resize();
startLevel(0);
requestAnimationFrame(frame);

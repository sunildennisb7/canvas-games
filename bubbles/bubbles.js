const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');

const bubbles = [];
const sparks = [];
const mouse = { x: -999, y: -999 };
let popped = 0;

function resize() {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

function makeBubble(x = Math.random() * innerWidth, y = innerHeight + 60) {
  const r = 8 + Math.random() * 38;
  const rise = -(0.3 + Math.random() * 0.9) * (40 / r) ** 0.4; // small bubbles rise faster
  return {
    x, y, r, rise,
    vy: rise,
    vx: 0,
    phase: Math.random() * Math.PI * 2,
    hue: 180 + Math.random() * 80,
  };
}

function pop(b) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    sparks.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.5, life: 1, hue: b.hue });
  }
  popped += 1;
  scoreEl.textContent = popped;
}

function update(dt) {
  if (bubbles.length < Math.min(120, innerWidth / 10) && Math.random() < 0.3) bubbles.push(makeBubble());

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.phase += dt * 0.002;
    b.vx += Math.sin(b.phase) * 0.004 * dt; // gentle wobble

    // The cursor pushes bubbles away instead of popping them.
    const dx = b.x - mouse.x, dy = b.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < b.r + 70 && dist > 0) {
      const force = (b.r + 70 - dist) / (b.r + 70);
      b.vx += (dx / dist) * force * 0.6;
      b.vy += (dy / dist) * force * 0.3;
    }
    b.vx *= 0.96;
    b.x += b.vx * dt * 0.06;
    b.y += b.vy * dt * 0.06;
    b.vy += (b.rise - b.vy) * 0.02; // settle back to its own rising speed

    if (b.y < -b.r - 20 || b.x < -100 || b.x > innerWidth + 100) bubbles.splice(i, 1);
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * dt * 0.06;
    s.y += s.vy * dt * 0.06;
    s.life -= dt * 0.002;
    if (s.life <= 0) sparks.splice(i, 1);
  }
}

function drawBubble(b) {
  const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
  g.addColorStop(0, `hsla(${b.hue}, 90%, 95%, 0.9)`);
  g.addColorStop(0.35, `hsla(${b.hue}, 80%, 70%, 0.25)`);
  g.addColorStop(1, `hsla(${b.hue}, 80%, 55%, 0.55)`);
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = `hsla(${b.hue}, 90%, 85%, 0.6)`;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function draw() {
  const bg = ctx.createLinearGradient(0, 0, 0, innerHeight);
  bg.addColorStop(0, '#061a33');
  bg.addColorStop(1, '#0b3d6b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, innerWidth, innerHeight);
  bubbles.forEach(drawBubble);
  sparks.forEach((s) => {
    ctx.fillStyle = `hsla(${s.hue}, 90%, 80%, ${s.life})`;
    ctx.fillRect(s.x, s.y, 3, 3);
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

addEventListener('resize', resize);
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
addEventListener('pointerdown', (e) => {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (Math.hypot(b.x - e.clientX, b.y - e.clientY) <= b.r) {
      pop(b);
      bubbles.splice(i, 1);
      return;
    }
  }
});
addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  e.preventDefault();
  const x = mouse.x > 0 ? mouse.x : innerWidth / 2;
  for (let i = 0; i < 25; i++) bubbles.push(makeBubble(x + (Math.random() - 0.5) * 80, innerHeight + Math.random() * 80));
});

resize();
requestAnimationFrame(frame);

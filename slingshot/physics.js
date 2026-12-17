// Small, game-sized physics: circles (stones, lanterns) and axis-aligned
// blocks under gravity. Blocks stay still until something knocks them or
// the block under them goes, which keeps towers stable until they're hit.

const GRAVITY = 0.0016;          // px per ms²
const GROUND_FRICTION = 0.8;
const BOUNCE = 0.35;

function circleRectHit(c, r) {
  const nx = Math.max(r.x, Math.min(c.x, r.x + r.w));
  const ny = Math.max(r.y, Math.min(c.y, r.y + r.h));
  const dx = c.x - nx, dy = c.y - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 > c.r * c.r) return null;
  const d = Math.sqrt(d2) || 0.0001;
  return { nx: dx / d, ny: dy / d, depth: c.r - d };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function speed(body) {
  return Math.hypot(body.vx, body.vy);
}

// A resting block or lantern needs the ground or a resting block under it.
function isSupported(body, blocks, groundY) {
  const bottom = body.r ? body.y + body.r : body.y + body.h;
  if (Math.abs(bottom - groundY) < 1.5) return true;
  const left = body.r ? body.x - body.r * 0.5 : body.x;
  const right = body.r ? body.x + body.r * 0.5 : body.x + body.w;
  return blocks.some((b) => b !== body && b.resting && !b.broken &&
    Math.abs(b.y - bottom) < 1.5 && b.x < right && b.x + b.w > left);
}

function stepBody(body, dt, groundY) {
  body.vy += GRAVITY * dt;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  const bottom = body.r ? body.y + body.r : body.y + body.h;
  if (bottom > groundY) {
    body.y -= bottom - groundY;
    body.landingSpeed = Math.abs(body.vy);
    body.vy = -body.vy * BOUNCE;
    body.vx *= GROUND_FRICTION;
    if (Math.abs(body.vy) < 0.05) body.vy = 0;
  }
}

// A moving block lands on top of another block instead of passing through it,
// and is pushed out sideways when it runs into one.
function landOnBlocks(block, blocks) {
  for (const other of blocks) {
    if (other === block || other.broken || !rectsOverlap(block, other)) continue;
    const fromAbove = block.y + block.h - other.y;
    if (block.vy >= 0 && fromAbove < 20 && block.y < other.y) {
      block.y = other.y - block.h;
      block.landingSpeed = block.vy;
      block.vy = other.resting ? 0 : other.vy;
      block.vx *= 0.7;
      continue;
    }
    const pushRight = other.x + other.w - block.x;
    const pushLeft = block.x + block.w - other.x;
    block.x += pushRight < pushLeft ? pushRight : -pushLeft;
    if (other.resting && Math.abs(block.vx) > 0.05) knock(other, block.vx * 0.6, block.vy * 0.4);
    block.vx *= -0.3;
  }
}

function knock(body, vx, vy) {
  body.resting = false;
  body.vx += vx;
  body.vy += vy;
}

function settle(body) {
  if (!body.resting && speed(body) < 0.02 && body.vy === 0) {
    body.vx = 0;
    body.resting = true;
  }
}

/**
 * AABB and swept-collision utilities.
 * Prevents tunneling at high speeds by testing intermediate sub-steps
 * between (prevX, prevY) and (x, y).
 */

export function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Swept box overlap test for a moving actor against a static or slower box.
 * Uses sub-stepping whenever movement exceeds half the actor's smallest dimension.
 */
export function sweptBoxOverlap(prevBox, nextBox, targetBox) {
  const dx = nextBox.x - prevBox.x;
  const dy = nextBox.y - prevBox.y;
  const dist = Math.hypot(dx, dy);
  const stepLimit = Math.max(4, Math.min(nextBox.width, nextBox.height) * 0.45);
  const steps = Math.max(1, Math.ceil(dist / stepLimit));

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const sample = {
      x: prevBox.x + dx * t,
      y: prevBox.y + dy * t,
      width: nextBox.width,
      height: nextBox.height
    };
    if (boxesOverlap(sample, targetBox)) {
      return true;
    }
  }
  return false;
}

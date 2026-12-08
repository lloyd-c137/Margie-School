import { describe, it, expect } from 'vitest';
import { boxesOverlap, sweptBoxOverlap } from '../../src/engine/collision.js';

describe('Collision & Anti-Tunneling', () => {
  it('detects standard AABB overlap and non-overlap', () => {
    const a = { x: 100, y: 0, width: 32, height: 40 };
    const b = { x: 120, y: 0, width: 24, height: 40 };
    const c = { x: 200, y: 0, width: 24, height: 40 };

    expect(boxesOverlap(a, b)).toBe(true);
    expect(boxesOverlap(a, c)).toBe(false);
  });

  it('detects high-speed swept collision without tunneling through thin walls', () => {
    const wall = { x: 500, y: 0, width: 16, height: 100 };
    // Dino moves 200px in a single step, jumping completely over wall's x range if only endpoints are checked
    const prevBox = { x: 350, y: 0, width: 32, height: 40 };
    const nextBox = { x: 560, y: 0, width: 32, height: 40 };

    expect(boxesOverlap(prevBox, wall)).toBe(false);
    expect(boxesOverlap(nextBox, wall)).toBe(false);
    expect(sweptBoxOverlap(prevBox, nextBox, wall)).toBe(true);
  });
});

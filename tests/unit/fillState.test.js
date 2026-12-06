import { describe, it, expect } from 'vitest';
import { evaluate, metric, classify } from '../../src/domain/fillState.js';

const base = { nearPct: 70, urgentPct: 90, confirm: 3, hysteresis: 5 };

// [number, prev, metrics (newest first), expected state, expected collected]
const cases = [
  [1, 'UNKNOWN', [10], 'OK', false],
  [2, 'OK', [75], 'OK', false],
  [3, 'OK', [75, 72, 71], 'NEAR_FULL', false],
  [4, 'OK', [95, 72, 71], 'NEAR_FULL', false],
  [5, 'NEAR_FULL', [92, 91, 90], 'URGENT', false],
  [6, 'URGENT', [101, 100, 99], 'URGENT', false],
  [7, 'URGENT', [101, 100, 100], 'FULL', false],
  [8, 'FULL', [96, 99, 100], 'FULL', false],
  [9, 'FULL', [94, 99, 100], 'URGENT', false],
  [10, 'URGENT', [80, 92, 95], 'NEAR_FULL', false],
  [11, 'NEAR_FULL', [60, 62, 64], 'OK', true],
  [12, 'NEAR_FULL', [60, 80, 85], 'NEAR_FULL', false],
  [13, 'NEAR_FULL', [null], 'UNKNOWN', false],
  [14, 'URGENT', [null, 92, 91], 'UNKNOWN', false],
  [15, 'OK', [75, 72], 'OK', false],
  [16, 'UNKNOWN', [75, 72, 71], 'NEAR_FULL', false],
  [17, 'NEAR_FULL', [66, 66, 66], 'NEAR_FULL', false],
  [18, 'OK', [100, 100, 100], 'FULL', false],
];

describe('evaluate', () => {
  it.each(cases)('case %i: prev=%s metrics=%j -> %s (collected %s)', (_n, prev, metrics, state, collected) => {
    expect(evaluate({ ...base, prev, metrics })).toEqual({ state, collected });
  });


  it('uses the limits of the container', () => {
    // with near 50 and urgent 60, three readings of 55 are near full
    const r = evaluate({ ...base, nearPct: 50, urgentPct: 60, prev: 'OK', metrics: [55, 55, 55] });
    expect(r.state).toBe('NEAR_FULL');
  });
});

describe('metric', () => {
  it('uses the level when it is larger', () => {
    expect(metric({ levelPct: 80, weightKg: 2, quality: 'ok' }, 5)).toBe(80);
  });
  it('uses the weight when it is larger', () => {
    expect(metric({ levelPct: 10, weightKg: 4.5, quality: 'ok' }, 5)).toBeCloseTo(90);
  });
  it('ignores a level from a failed sensor', () => {
    expect(metric({ levelPct: 99, weightKg: 1, quality: 'no_echo' }, 5)).toBeCloseTo(20);
  });
  it('weight alone can make a container full', () => {
    expect(metric({ levelPct: null, weightKg: 5, quality: 'ok' }, 5)).toBeCloseTo(100);
  });
  it('is null when nothing is usable', () => {
    expect(metric({ levelPct: 50, weightKg: null, quality: 'stuck' }, 5)).toBeNull();
  });
  it('clamps the level to 150', () => {
    expect(metric({ levelPct: 400, weightKg: null, quality: 'ok' }, 5)).toBe(150);
  });
});

describe('classify', () => {
  it.each([
    [69.9, 'OK'],
    [70, 'NEAR_FULL'],

    [89.9, 'NEAR_FULL'],
    [90, 'URGENT'],
    [99.9, 'URGENT'],
    [100, 'FULL'],
  ])('%f -> %s', (m, state) => {
    expect(classify(m, 70, 90)).toBe(state);
  });
});
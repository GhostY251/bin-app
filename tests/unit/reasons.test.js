import { describe, it, expect } from 'vitest';
import { reasonFor, reasonsForBin } from '../../src/domain/reasons.js';

describe('reasonFor', () => {
  it('shows the level in %', () => {
    expect(reasonFor({ type: 'GLASS', levelPct: 92.4, weightKg: 3, weightLimitKg: 8, quality: 'ok' })).toBe('Glass 92%');
  });
  it('shows the weight when it is the bigger problem', () => {
    expect(reasonFor({ type: 'PLASTIC', levelPct: 40, weightKg: 4.6, weightLimitKg: 5, quality: 'ok' })).toBe(
      'Plastic 4.6/5 kg',
    );
  });
  it('uses the weight when the level sensor failed', () => {
    expect(reasonFor({ type: 'ORGANIC', levelPct: 99, weightKg: 4, weightLimitKg: 5, quality: 'no_echo' })).toBe(
      'Organic 4/5 kg',
    );
  });
  it('shows only the name when there is nothing usable', () => {
    expect(reasonFor({ type: 'UNSORTED', levelPct: null, weightKg: null, weightLimitKg: 5, quality: 'ok' })).toBe('Unsorted');
  });
});

describe('reasonsForBin', () => {
  it('lists only the containers that are near full or worse', () => {
    const list = reasonsForBin([
      { type: 'ORGANIC', fillState: 'OK', levelPct: 20, weightKg: 1, weightLimitKg: 5, quality: 'ok' },
      { type: 'GLASS', fillState: 'URGENT', levelPct: 92, weightKg: 3, weightLimitKg: 8, quality: 'ok' },
      { type: 'PLASTIC', fillState: 'FULL', levelPct: 40, weightKg: 4.6, weightLimitKg: 5, quality: 'ok' },
    ]);
    expect(list).toEqual(['Glass 92%', 'Plastic 4.6/5 kg']);
  });
});
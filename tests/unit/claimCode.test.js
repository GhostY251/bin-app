import { describe, it, expect } from 'vitest';
import { claimCodeFor, isValidBinId, normalizeClaimCode } from '../../src/domain/claimCode.js';

describe('claim code', () => {
  it('is the last 6 characters in upper case', () => {
    expect(claimCodeFor('10000000a1b2c3d4')).toBe('B2C3D4');
  });
  it('can be 8 characters when the 6-character code is already taken', () => {
    expect(claimCodeFor('10000000a1b2c3d4', 8)).toBe('A1B2C3D4');
  });
  it('is normalized when typed by hand', () => {
    expect(normalizeClaimCode('  b2c3d4 ')).toBe('B2C3D4');
  });
});

describe('bin id', () => {
  it('accepts 8 to 32 lower-case letters or digits', () => {
    expect(isValidBinId('simbin0001')).toBe(true);
    expect(isValidBinId('a'.repeat(32))).toBe(true);
  });
  it('rejects bad ids', () => {
    expect(isValidBinId('short')).toBe(false);
    expect(isValidBinId('UPPERCASE1234')).toBe(false);
    expect(isValidBinId('has-dash-1234')).toBe(false);
    expect(isValidBinId('a'.repeat(33))).toBe(false);
    expect(isValidBinId(null)).toBe(false);
  });
});
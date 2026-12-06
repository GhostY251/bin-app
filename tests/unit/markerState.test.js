import { describe, it, expect } from 'vitest';
import { markerState } from '../../src/domain/markerState.js';

const comps = (...states) => states.map((fillState) => ({ fillState }));

// A healthy active bin, changed by each test.
const bin = (over = {}) => ({
  status: 'ACTIVE',
  serviceState: 'NORMAL',
  online: true,
  inletState: 'ready',
  hasOpenFault: false,
  compartments: comps('OK', 'OK', 'OK', 'OK'),
  ...over,
});

describe('markerState', () => {
  it('1 retired', () => expect(markerState(bin({ status: 'RETIRED' }))).toBe('retired'));
  it('2 out of service', () => expect(markerState(bin({ serviceState: 'OUT_OF_SERVICE' }))).toBe('out_of_service'));
  it('3 maintenance', () => expect(markerState(bin({ serviceState: 'MAINTENANCE' }))).toBe('maintenance'));
  it('4 offline', () => expect(markerState(bin({ online: false }))).toBe('offline'));
  it('5 fault', () => expect(markerState(bin({ hasOpenFault: true }))).toBe('fault'));
  it('6 full: inlet locked', () => expect(markerState(bin({ inletState: 'locked_full' }))).toBe('full'));
  it('6 full: all four containers full', () =>
    expect(markerState(bin({ compartments: comps('FULL', 'FULL', 'FULL', 'FULL') }))).toBe('full'));
  it('7 urgent: one urgent container', () =>
    expect(markerState(bin({ compartments: comps('OK', 'URGENT', 'OK', 'OK') }))).toBe('urgent'));
  it('7 urgent: one full container is not a full bin', () =>
    expect(markerState(bin({ compartments: comps('OK', 'FULL', 'OK', 'OK') }))).toBe('urgent'));
  it('8 near full', () =>
    expect(markerState(bin({ compartments: comps('OK', 'OK', 'NEAR_FULL', 'OK') }))).toBe('near_full'));
  it('9 unknown', () =>

    expect(markerState(bin({ compartments: comps('UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN') }))).toBe('unknown'));
  it('10 ok', () => expect(markerState(bin())).toBe('ok'));

  it('the admin choice beats the connection state', () =>
    expect(markerState(bin({ serviceState: 'MAINTENANCE', online: false }))).toBe('maintenance'));
  it('offline beats a fault', () => expect(markerState(bin({ online: false, hasOpenFault: true }))).toBe('offline'));
  it('a fault beats the fill state', () =>
    expect(markerState(bin({ hasOpenFault: true, compartments: comps('FULL', 'FULL', 'FULL', 'FULL') }))).toBe('fault'));
});
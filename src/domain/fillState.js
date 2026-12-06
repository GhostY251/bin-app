// Rank of each state. A higher rank is a fuller container.
export const RANK = { OK: 0, NEAR_FULL: 1, URGENT: 2, FULL: 3 };
const STATE_BY_RANK = ['OK', 'NEAR_FULL', 'URGENT', 'FULL'];

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// One reading becomes one number from 0 to 150 (or null): how full is the container?
// It is the larger of the level % and the weight as a % of the weight limit.
export function metric({ levelPct, weightKg, quality }, weightLimitKg) {
  // The level is only trusted when the sensor is fine ("disagree" is kept: worst case wins).
  const levelUsable = levelPct != null && (quality == null || quality === 'ok' || quality === 'disagree');
  const level = levelUsable ? clamp(levelPct, 0, 150) : null;
  const weight = weightKg != null && weightLimitKg > 0 ? (Math.max(0, weightKg) / weightLimitKg) * 100 : null;
  if (level == null && weight == null) return null;
  return Math.max(level ?? -Infinity, weight ?? -Infinity);
}

// A number becomes a state, using the container's own limits.
export function classify(m, nearPct, urgentPct) {
  if (m >= 100) return 'FULL';
  if (m >= urgentPct) return 'URGENT';
  if (m >= nearPct) return 'NEAR_FULL';
  return 'OK';
}

// The number a state starts at. Used for the hysteresis.
function thresholdOf(rank, nearPct, urgentPct) {
  if (rank === 3) return 100;
  if (rank === 2) return urgentPct;
  if (rank === 1) return nearPct;
  return -Infinity;
}


// The new state of a container.
//  prev     the stored state
//  metrics  newest first; metrics[0] is the current reading (null if it has no usable value)
//  confirm  readings in a row needed before the state gets worse
//  hysteresis  points below a limit before the state gets better
// Returns { state, collected }. "collected" = it went from near full or worse back to OK.
export function evaluate({ prev, metrics, nearPct, urgentPct, confirm = 3, hysteresis = 5 }) {
  const current = metrics[0];
  if (current == null) return { state: 'UNKNOWN', collected: false };

  const prevRank = prev == null || prev === 'UNKNOWN' ? 0 : RANK[prev];
  const targetRank = RANK[classify(current, nearPct, urgentPct)];
  const lastN = metrics.slice(0, confirm);
  const haveN = lastN.length >= confirm && lastN.every((m) => m != null);

  let newRank;
  if (targetRank > prevRank) {
    // Getting fuller: believe it only when the last N readings agree (a hand over the sensor is one reading).
    if (haveN) {
      const minRank = Math.min(...lastN.map((m) => RANK[classify(m, nearPct, urgentPct)]));
      newRank = Math.min(targetRank, Math.max(minRank, prevRank));
    } else {
      newRank = prevRank;
    }
  } else if (targetRank < prevRank) {
    // Getting emptier: drop only when the value is 'hysteresis' points under the limit (no flapping).
    newRank = prevRank;
    while (newRank > 0 && current < thresholdOf(newRank, nearPct, urgentPct) - hysteresis) newRank -= 1;
    // Back to OK needs N low readings in a row. That also means "it was emptied".
    if (newRank === 0 && prevRank >= 1) {
      const allLow = haveN && lastN.every((m) => m < nearPct - hysteresis);

      if (!allLow) newRank = 1;
    }
  } else {
    newRank = prevRank;
  }

  return { state: STATE_BY_RANK[newRank], collected: prevRank >= 1 && newRank === 0 };
}
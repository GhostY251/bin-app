import { TYPE_LABEL } from './defaults.js';

// 4.60 -> "4.6", 5 -> "5"
const num = (n) => String(Number(n.toFixed(1)));

// Why is this container a problem? "Glass 92%" or "Plastic 4.6/5 kg".
// The admin sees which container is full, and the team sees why a stop is on its route.
export function reasonFor({ type, levelPct, weightKg, weightLimitKg, quality }) {
  const label = TYPE_LABEL[type] ?? type;
  const levelUsable = levelPct != null && (quality == null || quality === 'ok' || quality === 'disagree');
  const levelRatio = levelUsable ? levelPct : -Infinity;
  const weightRatio = weightKg != null && weightLimitKg > 0 ? (weightKg / weightLimitKg) * 100 : -Infinity;

  if (weightRatio > levelRatio) return `${label} ${num(weightKg)}/${num(weightLimitKg)} kg`;
  if (levelRatio === -Infinity) return label;
  return `${label} ${Math.round(levelPct)}%`;
}

// The reasons of a whole bin: only the containers that are near full or worse.
export function reasonsForBin(compartments) {
  return compartments
    .filter((c) => c.fillState === 'NEAR_FULL' || c.fillState === 'URGENT' || c.fillState === 'FULL')
    .map(reasonFor);
}
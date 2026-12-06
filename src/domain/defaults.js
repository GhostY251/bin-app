// The four containers of every bin. The slot number is fixed, forever.
// The weight limits are placeholders: the real values are set per bin by the admin.
export const SLOTS = [
  { slot: 0, type: 'ORGANIC', weightLimitKg: 5 },
  { slot: 1, type: 'GLASS', weightLimitKg: 8 },
  { slot: 2, type: 'PLASTIC', weightLimitKg: 4 },
  { slot: 3, type: 'UNSORTED', weightLimitKg: 5 },
];

export const DEFAULT_NEAR_PCT = 70;
export const DEFAULT_URGENT_PCT = 90;

// The AI model says organic / glass / plastic / other. "other" goes to the unsorted container.
const SLOT_BY_PREDICTED = { organic: 0, glass: 1, plastic: 2, other: 3 };

// Which container (slot) does an AI class belong to?
export function slotForPredicted(predicted) {
  return SLOT_BY_PREDICTED[predicted] ?? 3;
}

// Readable name of a container type, used in alert texts.
export const TYPE_LABEL = {
  ORGANIC: 'Organic',
  GLASS: 'Glass',
  PLASTIC: 'Plastic',
  UNSORTED: 'Unsorted',
};
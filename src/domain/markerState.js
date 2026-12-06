// The one word the apps show for a bin. The first rule that matches wins.
// compartments: [{ fillState }] with fillState in UNKNOWN | OK | NEAR_FULL | URGENT | FULL
export function markerState({ status, serviceState, online, inletState, compartments, hasOpenFault }) {
  if (status === 'RETIRED') return 'retired';
  if (serviceState === 'OUT_OF_SERVICE') return 'out_of_service';
  if (serviceState === 'MAINTENANCE') return 'maintenance';
  if (!online) return 'offline';
  if (hasOpenFault) return 'fault';

  const states = compartments.map((c) => c.fillState);
  const allFull = states.length === 4 && states.every((s) => s === 'FULL');
  if (inletState === 'locked_full' || allFull) return 'full';
  if (states.some((s) => s === 'URGENT' || s === 'FULL')) return 'urgent';
  if (states.some((s) => s === 'NEAR_FULL')) return 'near_full';
  if (states.length === 0 || states.every((s) => s === 'UNKNOWN')) return 'unknown';
  return 'ok';
}

// States that need a collection. The planner only picks bins in these states.
export const NEEDS_COLLECTION = ['near_full', 'urgent', 'full'];
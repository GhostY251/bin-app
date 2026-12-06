// A bin id is the Pi serial number in lower case: 8 to 32 letters or digits.
export const BIN_ID_RE = /^[a-z0-9]{8,32}$/;

// Is this text a valid bin id? Used before trusting a topic or a URL.
export function isValidBinId(id) {
  return typeof id === 'string' && BIN_ID_RE.test(id);
}

// The code printed on the bin label: the last characters of its id, in upper case.
// "length" goes to 8 only if two bins end with the same 6 characters.
export function claimCodeFor(binId, length = 6) {
  return binId.slice(-length).toUpperCase();
}

// People type the code by hand: ignore case and spaces around it.
export function normalizeClaimCode(code) {
  return String(code).trim().toUpperCase();
}
const VALID_ULBS = ['Bhubaneswar', 'Cuttack', 'Puri', 'Sambalpur', 'Rourkela'];
const VALID_ROLES = ['admin', 'municipal_officer', 'veterinarian', 'ngo_rescue', 'citizen'];

function requireFields(body, fields) {
  const missing = fields.filter((f) => {
    const val = body?.[f];
    return val === undefined || val === null || String(val).trim() === '';
  });
  return missing;
}

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function sanitizeText(val, maxLen = 500) {
  if (val === undefined || val === null) return '';
  return String(val).trim().slice(0, maxLen);
}

function parseCoords(lat, lng, fallback = { lat: 20.2961, lng: 85.8245 }) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (Number.isFinite(nLat) && Number.isFinite(nLng) && nLat >= 17 && nLat <= 23 && nLng >= 81 && nLng <= 88) {
    return { lat: Number(nLat.toFixed(6)), lng: Number(nLng.toFixed(6)) };
  }
  return fallback;
}

module.exports = {
  VALID_ULBS,
  VALID_ROLES,
  requireFields,
  isValidEmail,
  sanitizeText,
  parseCoords
};

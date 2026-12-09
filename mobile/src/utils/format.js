const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const numbers = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export function formatDate(value) {
  if (!value) return 'Tanggal belum tersedia';
  // FastAPI provides a calendar date for logs. Keep it in the device's local calendar.
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : 'Tanggal belum tersedia';
}

export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function formatNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? numbers.format(value) : '—';
}

export function titleCase(value = '') {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// The wellbeing endpoint appends readiness to the facility name used by the directory.
export function suggestedFacilityName(label) {
  return (label || '').replace(/\s+\([^()]* - Skor \d+(?:[.,]\d+)?\)$/, '').trim();
}

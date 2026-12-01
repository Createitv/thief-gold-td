export function formatNumber(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);

  if (abs < 10_000) {
    return sign + Math.floor(abs).toLocaleString('en-US');
  }
  if (abs < 1e8) {
    const val = abs / 1e4;
    return sign + trimDecimals(val, val >= 1000 ? 0 : decimals) + '万';
  }
  if (abs < 1e12) {
    const val = abs / 1e8;
    return sign + trimDecimals(val, val >= 1000 ? 0 : decimals) + '亿';
  }
  if (abs < 1e16) {
    const val = abs / 1e12;
    return sign + trimDecimals(val, val >= 1000 ? 0 : decimals) + '兆';
  }
  const val = abs / 1e16;
  return sign + trimDecimals(val, decimals) + '京';
}

export function formatExactCost(n: number): string {
  if (n < 10_000) return Math.floor(n).toLocaleString('en-US');
  if (n < 1e8) {
    const val = n / 1e4;
    return trimDecimals(val, Number.isInteger(val) ? 0 : 1) + '万';
  }
  if (n < 1e12) {
    const val = n / 1e8;
    return trimDecimals(val, Number.isInteger(val) ? 0 : 2) + '亿';
  }
  const val = n / 1e12;
  return trimDecimals(val, 2) + '兆';
}

function trimDecimals(val: number, maxDec: number): string {
  const fixed = val.toFixed(maxDec);
  if (!fixed.includes('.')) return fixed;
  return fixed.replace(/\.?0+$/, '');
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatRate(n: number): string {
  if (n === 0) return '0';
  if (Math.abs(n) < 10) return trimDecimals(n, 1);
  return formatNumber(n, 1);
}

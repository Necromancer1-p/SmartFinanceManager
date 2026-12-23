/**
 * Format a numeric value as Indian Rupees (e.g. ₹1,24,500.00).
 * Falls back to ₹0.00 if the input is null, undefined, or NaN.
 */
export function formatINR(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) {
    console.warn('[formatINR] Received non-numeric amount:', amount);
    return '₹0.00';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

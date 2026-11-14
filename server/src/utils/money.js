/**
 * Monetary calculations avoiding IEEE-754 floating point imprecision.
 * Operates in integer cents (or smallest currency unit).
 */

const SCALE = 100;

export function toCents(amount) {
  if (typeof amount === "string") {
    amount = parseFloat(amount.trim());
  }
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * SCALE);
}

export function fromCents(cents) {
  return cents / SCALE;
}

export function addMoney(a, b) {
  return fromCents(toCents(a) + toCents(b));
}

export function subtractMoney(a, b) {
  return fromCents(toCents(a) - toCents(b));
}

export function calculateRemaining(amount, paidAmount) {
  const rem = toCents(amount) - toCents(paidAmount);
  return Math.max(0, fromCents(rem));
}

export function sumMoney(amounts) {
  const totalCents = amounts.reduce((acc, curr) => acc + toCents(curr), 0);
  return fromCents(totalCents);
}

export function validatePositiveMoney(amount) {
  const num = Number(amount);
  return Number.isFinite(num) && num > 0;
}

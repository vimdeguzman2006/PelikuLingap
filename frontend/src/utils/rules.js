// The youngest age allowed for each film rating, on the show date
export const RATING_MIN_AGE = { G: 0, PG: 0, "R-13": 13, "R-16": 16, "R-18": 18 };

// Age in whole years on a given day. Both dates are "YYYY-MM-DD" text.
export function ageOn(birthDate, onDate) {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = onDate.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

// Can this birthdate watch this rating on the show date?
export function canWatch(rating, birthDate, onDate) {
  const min = RATING_MIN_AGE[rating] ?? 0;
  if (min === 0) return true;
  if (!birthDate) return false;
  return ageOn(birthDate, onDate) >= min;
}

// True when a card's "MM/YY" expiry has passed
export function isExpired(expiry) {
  if (!expiry) return false;
  const month = Number(expiry.slice(0, 2));
  const year = 2000 + Number(expiry.slice(3));
  const now = new Date();
  return year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
}
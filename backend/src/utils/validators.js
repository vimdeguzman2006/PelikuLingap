const MIN_AGE = 13;   // youngest age allowed to create an account
const MAX_AGE = 120;

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 16;

function todayText() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

// Age in whole years on a given day. Both dates are "YYYY-MM-DD" text.
function ageOn(birthDate, onDate) {
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = onDate.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

// Returns an error message, or null when the birthdate is fine
function checkBirthDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Enter your birthdate.";
  }
  const [y, m, d] = value.split("-").map(Number);
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) {
    return "Enter a real birthdate.";
  }
  const age = ageOn(value, todayText());
  if (age < 0) return "Your birthdate can't be in the future.";
  if (age < MIN_AGE) return `You must be at least ${MIN_AGE} years old to create an account.`;
  if (age > MAX_AGE) return "Enter a valid birthdate.";
  return null;
}

// Phone is optional. When given, it must look like 09171234567.
function checkPhone(value) {
  if (!value) return null;
  return /^09\d{9}$/.test(value) ? null : "Phone number must look like 09171234567.";
}

// The youngest age allowed for each film rating, on the show date
const RATING_MIN_AGE = { G: 0, PG: 0, "R-13": 13, "R-16": 16, "R-18": 18 };

// True when a card's "MM/YY" expiry has passed. Wallets and banks have no expiry.
function isExpired(expiry) {
  if (!expiry) return false;
  const month = Number(expiry.slice(0, 2));
  const year = 2000 + Number(expiry.slice(3));
  const now = new Date();
  return year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
}

// ---------- Passwords ----------

// Words that make a password too easy to guess, even with numbers or symbols added
const COMMON_WORDS = [
  "password", "qwerty", "asdfgh", "zxcvbn", "letmein",
  "welcome", "iloveyou", "pelikulingap", "cashier", "admin"
];

// Turns "P@ssw0rd!" into "password" so simple tricks don't get past the check
function lookalikeLetters(password) {
  const swaps = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s" };
  return password
    .toLowerCase()
    .split("")
    .map((char) => swaps[char] || char)
    .join("")
    .replace(/[^a-z]/g, "");
}

// Returns an error message, or null when the password is strong enough
function checkPassword(password) {
  if (typeof password !== "string" || password === "") {
    return "Enter a password.";
  }
  if (/\s/.test(password)) {
    return "The password can't contain spaces.";
  }
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    return `The password must be ${MIN_PASSWORD} to ${MAX_PASSWORD} characters long.`;
  }

  const missing = [];
  if (!/[A-Z]/.test(password)) missing.push("an uppercase letter");
  if (!/[a-z]/.test(password)) missing.push("a lowercase letter");
  if (!/\d/.test(password)) missing.push("a digit");
  if (!/[^A-Za-z0-9]/.test(password)) missing.push("a special character");
  if (missing.length > 0) {
    return `The password also needs ${missing.join(", ")}.`;
  }

  const letters = lookalikeLetters(password);
  if (COMMON_WORDS.some((word) => letters.includes(word))) {
    return "That password is too common. Choose a less predictable one.";
  }

  return null;
}

module.exports = {
  MIN_AGE,
  MIN_PASSWORD,
  MAX_PASSWORD,
  RATING_MIN_AGE,
  todayText,
  ageOn,
  isExpired,
  checkBirthDate,
  checkPhone,
  checkPassword
};
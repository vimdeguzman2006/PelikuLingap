export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 16;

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

// The five rules shown as a checklist, and whether each is met right now
export function passwordChecks(password) {
  return [
    {
      label: `${MIN_PASSWORD} to ${MAX_PASSWORD} characters`,
      ok: password.length >= MIN_PASSWORD && password.length <= MAX_PASSWORD
    },
    { label: "An uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "A lowercase letter", ok: /[a-z]/.test(password) },
    { label: "A digit", ok: /\d/.test(password) },
    { label: "A special character", ok: /[^A-Za-z0-9\s]/.test(password) }
  ];
}

// Two extra rules that only show up when they are broken
export function passwordExtraProblem(password) {
  if (/\s/.test(password)) return "The password can't contain spaces.";
  const letters = lookalikeLetters(password);
  if (COMMON_WORDS.some((word) => letters.includes(word))) {
    return "That password is too common. Choose a less predictable one.";
  }
  return null;
}

// Returns an error message, or null when the password is strong enough
export function passwordProblem(password) {
  if (!password) return "Enter a password.";
  if (passwordChecks(password).some((check) => !check.ok)) {
    return "The password must meet every rule in the list.";
  }
  return passwordExtraProblem(password);
}
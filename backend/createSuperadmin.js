require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./src/config/db");
const { checkPassword } = require("./src/utils/validators");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const [fullName, email, password] = process.argv.slice(2);

async function main() {
  if (!fullName || !email || !password) {
    console.log("Usage: node createSuperadmin.js 'Full Name' 'email@example.com' 'Password'");
    return;
  }
  if (!EMAIL_PATTERN.test(email)) {
    console.log("That email doesn't look right.");
    return;
  }
  const problem = checkPassword(password);
  if (problem) {
    console.log(problem);
    return;
  }

  const cleanEmail = email.trim().toLowerCase();
  const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [cleanEmail]);
  if (existing.length > 0) {
    console.log("That email already has an account.");
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.query(
    `INSERT INTO users (full_name, email, password_hash, role, terms_accepted_at)
     VALUES (?, ?, ?, 'superadmin', NOW())`,
    [fullName.trim(), cleanEmail, passwordHash]
  );
  console.log(`Superadmin created: ${fullName.trim()} (${cleanEmail})`);
}

main()
  .catch((error) => console.error("Failed:", error.message))
  .finally(() => db.end());
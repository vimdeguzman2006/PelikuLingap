require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./src/config/db");

const accounts = [
  { full_name: "System Admin", email: "admin@pelikulingap.com", password: "Admin123!", role: "admin" },
  { full_name: "Counter Cashier", email: "cashier@pelikulingap.com", password: "Cashier123!", role: "cashier" }
];

async function seed() {
  for (const account of accounts) {
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [account.email]);
    if (existing.length > 0) {
      console.log(`Skipped (already exists): ${account.email}`);
      continue;
    }
    const hash = await bcrypt.hash(account.password, 10);
    await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, terms_accepted_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [account.full_name, account.email, hash, account.role]
    );
    console.log(`Created ${account.role}: ${account.email}`);
  }
  process.exit();
}

seed();
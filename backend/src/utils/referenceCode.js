const crypto = require("crypto");

// No 0, O, 1, I or L, so codes are easy to read out loud
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const TABLES = ["reservations", "sales"];

function dateText() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}${month}${day}`;
}

function randomPart(length) {
  let text = "";
  for (let i = 0; i < length; i++) {
    text += LETTERS[crypto.randomInt(LETTERS.length)];
  }
  return text;
}

// Makes a code like TKT-20261119-K7M2 that no other row in the table has
async function makeReference(conn, table, prefix) {
  if (!TABLES.includes(table)) throw new Error("Unknown table");

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = `${prefix}-${dateText()}-${randomPart(4)}`;
    const [rows] = await conn.query(`SELECT id FROM ${table} WHERE reference_code = ?`, [code]);
    if (rows.length === 0) return code;
  }
  throw new Error("Could not make a unique reference code");
}

module.exports = makeReference;
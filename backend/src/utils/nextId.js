const db = require("../config/db");

// Returns the highest existing id plus 1 (or 1 if the table is empty)
async function nextId(table) {
  const [rows] = await db.query(
    `SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM ${table}`
  );
  return rows[0].next_id;
}

module.exports = nextId;
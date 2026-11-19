const db = require("../config/db");

async function logActivity(userId, action, details = "") {
  try {
    await db.query(
      "INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)",
      [userId, action, details]
    );
  } catch (error) {
    console.error("Failed to write activity log:", error);
  }
}

module.exports = logActivity;
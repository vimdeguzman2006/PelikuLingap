const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { checkPassword } = require("../utils/validators");
const { requireLogin, requireRole } = require("../middleware/auth");

router.use(requireLogin, requireRole("admin"));

const EMAIL_DOMAIN = "pelikulingap.com";

// How each cashier station is named. A new Snack Bar cashier becomes "Snack Bar 2" and snackbar2@...
const STATIONS = {
  counter: { prefix: "Counter", emailPrefix: "counter" },
  snack: { prefix: "Snack Bar", emailPrefix: "snackbar" },
  usher: { prefix: "Usher", emailPrefix: "usher" }
};

// Loads a user, but only if they are a cashier. Returns null otherwise.
async function loadCashier(id) {
  const [rows] = await db.query(
    "SELECT id, full_name, email, status FROM users WHERE id = ? AND role = 'cashier'",
    [id]
  );
  return rows[0] || null;
}

// GET: Everyone (the page filters by role and status)
router.get("/", async (req, res) => {
  try {
    // The password hash, birthdate, and phone are never sent.
    // record_count is how many bookings and sales belong to the user.
    const [users] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.role, u.station, u.status, u.created_at,
             (SELECT MAX(l.created_at) FROM activity_logs l
              WHERE l.user_id = u.id AND l.action = 'LOGIN') AS last_login,
             ((SELECT COUNT(*) FROM reservations r
               WHERE r.user_id = u.id OR r.sold_by = u.id)
              + (SELECT COUNT(*) FROM sales s WHERE s.cashier_id = u.id)) AS record_count
      FROM users u
      ORDER BY FIELD(u.role, 'superadmin', 'admin', 'cashier', 'customer'),
               u.station, CHAR_LENGTH(u.full_name), u.full_name
    `);
    res.json(users);
  } catch (error) {
    console.error("Error loading users:", error);
    res.status(500).json({ message: "Failed to load users" });
  }
});

// POST: Create the next cashier for a station. The name and email are made automatically.
router.post("/", async (req, res) => {
  try {
    const { password, station } = req.body;

    const info = STATIONS[station];
    if (!info) {
      return res.status(400).json({ message: "Choose a station: Counter, Snack Bar, or Usher." });
    }

    const passwordProblem = checkPassword(password);
    if (passwordProblem) {
      return res.status(400).json({ message: passwordProblem });
    }

    // The next number after the highest name for this station
    const [rows] = await db.query(
      `SELECT COALESCE(MAX(CAST(SUBSTRING(full_name, ?) AS UNSIGNED)), 0) AS highest
       FROM users
       WHERE role = 'cashier' AND station = ? AND full_name REGEXP ?`,
      [info.prefix.length + 2, station, `^${info.prefix} [0-9]+$`]
    );
    let number = Number(rows[0].highest) + 1;

    // Skip ahead if that email is somehow already taken
    let email = `${info.emailPrefix}${number}@${EMAIL_DOMAIN}`;
    for (let tries = 0; tries < 50; tries++) {
      const [taken] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
      if (taken.length === 0) break;
      number += 1;
      email = `${info.emailPrefix}${number}@${EMAIL_DOMAIN}`;
    }

    const fullName = `${info.prefix} ${number}`;
    const passwordHash = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, station, terms_accepted_at)
       VALUES (?, ?, ?, 'cashier', ?, NOW())`,
      [fullName, email, passwordHash, station]
    );

    await logActivity(req.user.id, "CREATE_USER", `${fullName} (${email})`);
    res.status(201).json({
      message: "Cashier created",
      full_name: fullName,
      email,
      station
    });
  } catch (error) {
    console.error("Error creating cashier:", error);
    res.status(500).json({ message: "Failed to create the cashier" });
  }
});

// PUT: Change my own (admin) password. This must come before the /:id routes.
router.put("/me/password", async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    const [rows] = await db.query("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
    const matches =
      typeof current_password === "string" &&
      (await bcrypt.compare(current_password, rows[0].password_hash));
    if (!matches) {
      return res.status(400).json({ message: "Your current password is incorrect." });
    }

    const problem = checkPassword(new_password);
    if (problem) {
      return res.status(400).json({ message: problem });
    }
    if (new_password === current_password) {
      return res.status(400).json({
        message: "The new password must be different from the current one."
      });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    await db.query(
      "UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?",
      [passwordHash, req.user.id]
    );

    await logActivity(req.user.id, "PASSWORD_CHANGED", "Admin changed their own password");
    res.json({ message: "Your password was changed." });
  } catch (error) {
    console.error("Error changing admin password:", error);
    res.status(500).json({ message: "Failed to change the password" });
  }
});

// PUT: Reset a cashier's password
router.put("/:id/password", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { new_password } = req.body;

    const problem = checkPassword(new_password);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    const cashier = await loadCashier(id);
    if (!cashier) {
      return res.status(403).json({ message: "Only cashier accounts can be managed here." });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    await db.query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, id]);

    await logActivity(req.user.id, "PASSWORD_RESET", `${cashier.full_name} (${cashier.email})`);
    res.json({ message: `${cashier.full_name}'s password was reset.` });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ message: "Failed to reset the password" });
  }
});

// PUT: Deactivate or reactivate a cashier
router.put("/:id/status", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body;

    if (status !== "active" && status !== "deactivated") {
      return res.status(400).json({ message: "Invalid status." });
    }

    const cashier = await loadCashier(id);
    if (!cashier) {
      return res.status(403).json({ message: "Only cashier accounts can be managed here." });
    }

    await db.query("UPDATE users SET status = ? WHERE id = ?", [status, id]);

    await logActivity(
      req.user.id,
      status === "deactivated" ? "USER_DEACTIVATED" : "USER_REACTIVATED",
      `${cashier.full_name} (${cashier.email})`
    );
    res.json({
      message:
        status === "deactivated"
          ? `${cashier.full_name} was deactivated and can no longer log in.`
          : `${cashier.full_name} was reactivated.`
    });
  } catch (error) {
    console.error("Error changing status:", error);
    res.status(500).json({ message: "Failed to change the status" });
  }
});

// DELETE: Remove a cashier who has no bookings or sales.
// Their activity log entries stay, but are detached from the account.
router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);

  const cashier = await loadCashier(id);
  if (!cashier) {
    return res.status(403).json({ message: "Only cashier accounts can be managed here." });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query("UPDATE activity_logs SET user_id = NULL WHERE user_id = ?", [id]);
    await conn.query("DELETE FROM users WHERE id = ?", [id]);

    await conn.commit();
    await logActivity(req.user.id, "DELETE_USER", `${cashier.full_name} (${cashier.email})`);
    res.json({ message: "Cashier deleted successfully" });
  } catch (error) {
    await conn.rollback();
    // A cashier with sales can't be deleted (the log change is undone too)
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({
        message: "This cashier already has bookings or sales, so deactivate the account instead."
      });
    }
    console.error("Error deleting cashier:", error);
    res.status(500).json({ message: "Failed to delete the cashier" });
  } finally {
    conn.release();
  }
});

module.exports = router;
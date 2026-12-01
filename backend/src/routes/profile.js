const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { checkBirthDate, checkPhone, checkPassword } = require("../utils/validators");
const { requireLogin, requireRole } = require("../middleware/auth");
const { sendPasswordChangedEmail } = require("../utils/notifications");

// Customers only
router.use(requireLogin, requireRole("customer"));

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function passwordMatches(userId, password) {
  if (typeof password !== "string" || password === "") return false;
  const [rows] = await db.query("SELECT password_hash FROM users WHERE id = ?", [userId]);
  return rows.length > 0 && (await bcrypt.compare(password, rows[0].password_hash));
}

// GET: My details
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, full_name, email, birth_date, phone, created_at FROM users WHERE id = ?",
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (error) {
    console.error("Error loading profile:", error);
    res.status(500).json({ message: "Failed to load your details" });
  }
});

// PUT: Update name, birthdate, and phone
router.put("/", async (req, res) => {
  try {
    const { full_name, birth_date } = req.body;
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";

    if (typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 100) {
      return res.status(400).json({ message: "Enter your name." });
    }
    const birthProblem = checkBirthDate(birth_date);
    if (birthProblem) {
      return res.status(400).json({ message: birthProblem });
    }
    const phoneProblem = checkPhone(phone);
    if (phoneProblem) {
      return res.status(400).json({ message: phoneProblem });
    }

    const [rows] = await db.query(
      "SELECT full_name, birth_date, phone FROM users WHERE id = ?",
      [req.user.id]
    );
    const before = rows[0];

    await db.query(
      "UPDATE users SET full_name = ?, birth_date = ?, phone = ? WHERE id = ?",
      [full_name.trim(), birth_date, phone || null, req.user.id]
    );

    // The log says a birthdate changed, but never the date itself
    if (before.birth_date !== birth_date) {
      await logActivity(req.user.id, "BIRTHDATE_CHANGED", "Birthdate was changed");
    }
    if (before.full_name !== full_name.trim() || (before.phone || "") !== phone) {
      await logActivity(req.user.id, "PROFILE_UPDATED", "Name or phone was updated");
    }

    res.json({
      message: "Your details were saved.",
      user: { full_name: full_name.trim(), birth_date, phone: phone || null }
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ message: "Failed to save your details" });
  }
});

// PUT: Change email (needs the current password)
router.put("/email", async (req, res) => {
  try {
    const { new_email, current_password } = req.body;

    if (typeof new_email !== "string" || !EMAIL_PATTERN.test(new_email.trim())) {
      return res.status(400).json({ message: "Enter a valid email." });
    }
    if (!(await passwordMatches(req.user.id, current_password))) {
      return res.status(400).json({ message: "Your current password is incorrect." });
    }

    const cleanEmail = new_email.trim().toLowerCase();
    const [rows] = await db.query("SELECT email FROM users WHERE id = ?", [req.user.id]);
    if (rows[0].email === cleanEmail) {
      return res.status(400).json({ message: "That is already your email." });
    }

    const [taken] = await db.query("SELECT id FROM users WHERE email = ? AND id <> ?", [
      cleanEmail,
      req.user.id
    ]);
    if (taken.length > 0) {
      return res.status(409).json({ message: "That email is already registered." });
    }

    await db.query("UPDATE users SET email = ? WHERE id = ?", [cleanEmail, req.user.id]);
    await logActivity(req.user.id, "EMAIL_CHANGED", `${rows[0].email} to ${cleanEmail}`);
    res.json({ message: "Your email was changed.", email: cleanEmail });
  } catch (error) {
    console.error("Error changing email:", error);
    res.status(500).json({ message: "Failed to change your email" });
  }
});

// PUT: Change password (needs the current password)
router.put("/password", async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!(await passwordMatches(req.user.id, current_password))) {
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
    await logActivity(req.user.id, "PASSWORD_CHANGED", "Password was changed");
    sendPasswordChangedEmail(req.user.id).catch((error) =>
      console.error("Could not send the password alert:", error.message)
    );
    res.json({ message: "Your password was changed." });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ message: "Failed to change your password" });
  }
});

// DELETE: Delete my account (soft delete)
// Records stay. Payment methods and phone are wiped. Blocked while a booked show is still ahead.
router.delete("/", async (req, res) => {
  const id = req.user.id;

  try {
    if (!(await passwordMatches(id, req.body?.password))) {
      return res.status(400).json({ message: "Your password is incorrect." });
    }

    const [upcoming] = await db.query(
      `SELECT COUNT(*) AS n
       FROM reservations r
       JOIN showtimes st ON st.id = r.showtime_id
       JOIN films f ON f.id = st.film_id
       WHERE r.user_id = ? AND r.status = 'Booked'
         AND DATE_ADD(TIMESTAMP(st.show_date, st.show_time),
                      INTERVAL f.duration_minutes MINUTE) > NOW()`,
      [id]
    );
    if (upcoming[0].n > 0) {
      return res.status(400).json({
        message: "You still have upcoming bookings. You can delete your account after your last show ends."
      });
    }
  } catch (error) {
    console.error("Error checking account deletion:", error);
    return res.status(500).json({ message: "Failed to delete your account" });
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM payment_methods WHERE user_id = ?", [id]);
    await conn.query(
      "UPDATE users SET status = 'deleted', deleted_at = NOW(), phone = NULL WHERE id = ?",
      [id]
    );
    await conn.commit();

    await logActivity(id, "ACCOUNT_DELETED", "Customer deleted their account");
    res.json({ message: "Your account was deleted." });
  } catch (error) {
    await conn.rollback();
    console.error("Error deleting account:", error);
    res.status(500).json({ message: "Failed to delete your account" });
  } finally {
    conn.release();
  }
});

module.exports = router;

const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { checkBirthDate, checkPhone, checkPassword } = require("../utils/validators");
const { requireLogin } = require("../middleware/auth");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST: Customer registration
router.post("/register", async (req, res) => {
  try {
    const { full_name, email, password, birth_date, accepted_terms } = req.body;
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";

    if (
      typeof full_name !== "string" || !full_name.trim() || full_name.trim().length > 100 ||
      typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())
    ) {
      return res.status(400).json({ message: "Enter your name and a valid email." });
    }

    const passwordProblem = checkPassword(password);
    if (passwordProblem) {
      return res.status(400).json({ message: passwordProblem });
    }
    const birthProblem = checkBirthDate(birth_date);
    if (birthProblem) {
      return res.status(400).json({ message: birthProblem });
    }
    const phoneProblem = checkPhone(phone);
    if (phoneProblem) {
      return res.status(400).json({ message: phoneProblem });
    }
    if (accepted_terms !== true) {
      return res.status(400).json({ message: "You must agree to the Terms and Conditions." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);

    const [existing] = await db.query(
      "SELECT id, status, role FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (existing.length > 0) {
      const old = existing[0];

      if (old.status !== "deleted" || old.role !== "customer") {
        return res.status(409).json({ message: "That email is already registered." });
      }

      // A deleted customer is coming back: same account, so bookings and logs reconnect
      await db.query(
        `UPDATE users
         SET full_name = ?, password_hash = ?, birth_date = ?, phone = ?,
             status = 'active', deleted_at = NULL, must_change_password = 0,
             terms_accepted_at = NOW()
         WHERE id = ?`,
        [full_name.trim(), passwordHash, birth_date, phone || null, old.id]
      );
      await logActivity(old.id, "ACCOUNT_RESTORED", `Account restored: ${cleanEmail}`);
      return res.status(201).json({
        message: "Welcome back! Your account and past bookings were restored. You can log in now."
      });
    }

    const [result] = await db.query(
      `INSERT INTO users (full_name, email, password_hash, role, birth_date, phone, terms_accepted_at)
       VALUES (?, ?, ?, 'customer', ?, ?, NOW())`,
      [full_name.trim(), cleanEmail, passwordHash, birth_date, phone || null]
    );

    await logActivity(result.insertId, "REGISTER", `New customer: ${cleanEmail}`);
    res.status(201).json({ message: "Account created. You can log in now." });
  } catch (error) {
    console.error("Error registering:", error);
    res.status(500).json({ message: "Failed to create account" });
  }
});

// Wrong password tracking, kept in memory. A server restart clears it.
const MAX_TRIES = 5;
const LOCK_MINUTES = 15;
const failures = new Map();

// How many minutes are left on a lock (0 when the email is not locked)
function minutesLocked(email) {
  const entry = failures.get(email);
  if (!entry || !entry.lockedUntil) return 0;
  const left = entry.lockedUntil - Date.now();
  if (left <= 0) {
    failures.delete(email);
    return 0;
  }
  return Math.ceil(left / 60000);
}

// Counts a wrong password. Returns true when this one locked the email.
function recordFailure(email) {
  const entry = failures.get(email) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_TRIES) {
    entry.lockedUntil = Date.now() + LOCK_MINUTES * 60 * 1000;
  }
  failures.set(email, entry);
  return entry.lockedUntil > 0;
}

// POST: Login (all roles)
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "Enter your email and password." });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Too many wrong tries? Wait before trying again
    const waiting = minutesLocked(cleanEmail);
    if (waiting > 0) {
      return res.status(429).json({
        message: `Too many wrong tries. Try again in ${waiting} minute${waiting === 1 ? "" : "s"}.`
      });
    }

    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [cleanEmail]);
    const user = users[0];

    // Same message for wrong email and wrong password, on purpose
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      if (recordFailure(cleanEmail)) {
        return res.status(429).json({
          message: `Too many wrong tries. Try again in ${LOCK_MINUTES} minutes.`
        });
      }
      return res.status(401).json({ message: "Incorrect email or password." });
    }

    // A correct password clears the count
    failures.delete(cleanEmail);

    // Only someone with the right password learns the account's status
    if (user.status === "deactivated") {
      return res.status(403).json({
        message: "This account has been deactivated. Please contact the cinema."
      });
    }
    if (user.status === "deleted") {
      return res.status(403).json({
        message: "This account was deleted. Register again with the same email to restore it."
      });
    }

    // The password strength check can only happen now, while we have the real password
    const weak = checkPassword(password) !== null;

    // Cashiers can't change their own password, so a weak one is refused.
    // The admin resets it to a strong one.
    if (weak && user.role === "cashier") {
      return res.status(403).json({
        message: "Your password is too weak. Ask the admin to reset it."
      });
    }

    // A weak password flags the account. A temporary password set by someone
    // else stays flagged until the person changes it.
    let mustChange = Boolean(user.must_change_password);
    if (weak && !mustChange) {
      await db.query("UPDATE users SET must_change_password = 1 WHERE id = ?", [user.id]);
      mustChange = true;
    }

    const token = jwt.sign(
      { id: user.id, full_name: user.full_name, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await logActivity(user.id, "LOGIN", `${user.role} logged in`);
    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        birth_date: user.birth_date,
        phone: user.phone,
        station: user.station,
        must_change_password: mustChange
      }
    });
  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Failed to log in" });
  }
});

// GET: Who am I (fresh from the database)
router.get("/me", requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, full_name, email, role, station, birth_date, phone, must_change_password
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    res.json(rows[0]);
  } catch (error) {
    console.error("Error loading account:", error);
    res.status(500).json({ message: "Failed to load account" });
  }
});

// PUT: Existing customers add their birthdate (and optional phone) once
router.put("/complete-profile", requireLogin, async (req, res) => {
  try {
    if (req.user.role !== "customer") {
      return res.status(403).json({ message: "This is for customer accounts." });
    }

    const { birth_date } = req.body;
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";

    const birthProblem = checkBirthDate(birth_date);
    if (birthProblem) {
      return res.status(400).json({ message: birthProblem });
    }
    const phoneProblem = checkPhone(phone);
    if (phoneProblem) {
      return res.status(400).json({ message: phoneProblem });
    }

    const [rows] = await db.query("SELECT birth_date FROM users WHERE id = ?", [req.user.id]);
    if (rows[0].birth_date) {
      return res.status(400).json({ message: "Your birthdate is already saved." });
    }

    await db.query("UPDATE users SET birth_date = ?, phone = ? WHERE id = ?", [
      birth_date,
      phone || null,
      req.user.id
    ]);

    await logActivity(req.user.id, "ADD_BIRTHDATE", "Birthdate added to the account");
    res.json({
      message: "Thanks! Your details are saved.",
      user: { birth_date, phone: phone || null }
    });
  } catch (error) {
    console.error("Error completing profile:", error);
    res.status(500).json({ message: "Failed to save your details" });
  }
});

module.exports = router;
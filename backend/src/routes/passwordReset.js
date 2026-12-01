
const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const router = express.Router();
const db = require("../config/db");
const logActivity = require("../utils/logActivity");
const { sendMail } = require("../utils/mailer");
const { otpEmail } = require("../utils/emailTemplates");
const { sendPasswordChangedEmail } = require("../utils/notifications");
const { checkPassword } = require("../utils/validators");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_MINUTES = 10;       // how long a code works
const MAX_ATTEMPTS = 5;        // wrong guesses allowed per code
const COOLDOWN_SECONDS = 60;   // wait before another code can be sent

// The same answer whether or not the email exists, so strangers can't find out who has an account
const REQUEST_MESSAGE =
  "If that email belongs to a customer account, we sent a 6 digit code. It expires in 10 minutes.";
const BAD_CODE_MESSAGE = "That code is invalid or has expired.";

// POST: Ask for a code. Only customer accounts can use this.
router.post("/request", async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email." });
    }
    const cleanEmail = email.trim().toLowerCase();

    // Old, used-up codes are cleared out so the table stays tiny
    await db.query(
      "DELETE FROM password_resets WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)"
    );

    const [users] = await db.query(
      `SELECT id, full_name FROM users
       WHERE email = ? AND role = 'customer' AND status = 'active'`,
      [cleanEmail]
    );
    const user = users[0];

    if (user) {
      // A second request within a minute is quietly ignored
      const [recent] = await db.query(
        `SELECT id FROM password_resets
         WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL ? SECOND)
         LIMIT 1`,
        [user.id, COOLDOWN_SECONDS]
      );

      if (recent.length === 0) {
        const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
        const codeHash = await bcrypt.hash(code, 10);

        // Any earlier code stops working
        await db.query("UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0", [
          user.id
        ]);
        await db.query(
          `INSERT INTO password_resets (user_id, code_hash, expires_at)
           VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
          [user.id, codeHash, CODE_MINUTES]
        );

        try {
          await sendMail({
            to: cleanEmail,
            ...otpEmail({ name: user.full_name, code, minutes: CODE_MINUTES })
          });
        } catch (mailError) {
          // The person still gets the same answer. The real problem is shown here.
          console.error("Could not send the reset email:", mailError.message);
        }

        await logActivity(user.id, "PASSWORD_RESET_REQUESTED", "A password reset code was requested");
      }
    }

    res.json({ message: REQUEST_MESSAGE });
  } catch (error) {
    console.error("Error requesting a reset code:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

// POST: Check the code and set a new password
router.post("/confirm", async (req, res) => {
  try {
    const { email, code, new_password } = req.body;

    if (typeof email !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Enter the 6 digit code." });
    }
    const cleanEmail = email.trim().toLowerCase();

    const [users] = await db.query(
      `SELECT id, password_hash FROM users
       WHERE email = ? AND role = 'customer' AND status = 'active'`,
      [cleanEmail]
    );
    const user = users[0];
    if (!user) {
      return res.status(400).json({ message: BAD_CODE_MESSAGE });
    }

    // The newest code that is unused and not expired
    const [resets] = await db.query(
      `SELECT id, code_hash, attempts FROM password_resets
       WHERE user_id = ? AND used = 0 AND expires_at > NOW()
       ORDER BY id DESC LIMIT 1`,
      [user.id]
    );
    const reset = resets[0];
    if (!reset) {
      return res.status(400).json({ message: BAD_CODE_MESSAGE });
    }

    if (!(await bcrypt.compare(code, reset.code_hash))) {
      const attempts = reset.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        await db.query("UPDATE password_resets SET attempts = ?, used = 1 WHERE id = ?", [
          attempts,
          reset.id
        ]);
        return res.status(400).json({ message: "Too many wrong tries. Ask for a new code." });
      }
      await db.query("UPDATE password_resets SET attempts = ? WHERE id = ?", [attempts, reset.id]);
      return res.status(400).json({
        message: `That code is not right. ${MAX_ATTEMPTS - attempts} tries left.`
      });
    }

    // The code is right. A weak password doesn't use it up, so they can try again.
    const problem = checkPassword(new_password);
    if (problem) {
      return res.status(400).json({ message: problem });
    }
    if (await bcrypt.compare(new_password, user.password_hash)) {
      return res.status(400).json({
        message: "The new password must be different from your current one."
      });
    }

    const passwordHash = await bcrypt.hash(new_password, 10);
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();
      await conn.query(
        "UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?",
        [passwordHash, user.id]
      );
      await conn.query("UPDATE password_resets SET used = 1 WHERE id = ?", [reset.id]);
      await conn.commit();
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }

    await logActivity(user.id, "PASSWORD_RESET_DONE", "Password was reset with an emailed code");
    sendPasswordChangedEmail(user.id).catch((error) =>
      console.error("Could not send the password alert:", error.message)
    );

    res.json({ message: "Your password was changed. You can log in now." });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

module.exports = router;
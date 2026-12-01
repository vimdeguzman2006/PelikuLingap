const nodemailer = require("nodemailer");

function mailIsSetUp() {
  return Boolean(process.env.MAIL_USER && process.env.MAIL_PASS);
}

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.MAIL_USER.trim(),
        // Google shows app passwords with spaces. They are removed here.
        pass: process.env.MAIL_PASS.replace(/\s/g, "")
      }
    });
  }
  return transporter;
}

// Sends an email. If the mail settings are missing, the text is printed in the terminal instead.
async function sendMail({ to, subject, text, html, attachments }) {
  if (!mailIsSetUp()) {
    console.log("---- EMAIL (mail is not set up, so it is shown here instead) ----");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log("");
    console.log(text);
    if (attachments && attachments.length > 0) {
      console.log(`(${attachments.length} attachment skipped)`);
    }
    console.log("-------------------------------------------------------------------");
    return { sent: false };
  }

  await getTransporter().sendMail({
    from: `"PelikuLingap" <${process.env.MAIL_USER.trim()}>`,
    to,
    subject,
    text,
    html,
    attachments
  });
  return { sent: true };
}

module.exports = { sendMail, mailIsSetUp };
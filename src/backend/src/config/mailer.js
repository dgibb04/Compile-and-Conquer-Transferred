import nodemailer from 'nodemailer';

const smtpConfigured =
  !!process.env.SMTP_HOST &&
  !!process.env.SMTP_USER &&
  !!process.env.SMTP_PASS;

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendMfaEmail(to, code) {
  if (!smtpConfigured) {
    console.warn(
      "[mailer] SMTP not configured; skipping email send. Use the fallback code from the response/logs."
    );
    return { sent: false, fallbackCode: code, error: "SMTP not configured" };
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject: "Your Compile&Conquer 2FA Code",
      html: `<p>Your verification code is:</p>
             <h2>${code}</h2>`,
    });
    return { sent: true };
  } catch (err) {
    console.error("[mailer] Failed to send email:", err);
    return { sent: false, fallbackCode: code, error: err.message };
  }
}

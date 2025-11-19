import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export async function sendMfaEmail(to, code) {
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: 'Your Compile&Conquer 2FA Code',
    html: `<p>Your verification code is:</p>
           <h2>${code}</h2>`
  });
}

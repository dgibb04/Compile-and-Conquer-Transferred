import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const isDevelopment = process.env.NODE_ENV === 'development';

const smtpConfigured =
    !!process.env.SMTP_HOST &&
    !!process.env.SMTP_PORT &&
    !!process.env.SMTP_USER &&
    !!process.env.SMTP_PASS;

const resendConfigured = !!process.env.RESEND_API_KEY;

// Initialize the client (only if the key exists to avoid crash)
const resend = resendConfigured ? new Resend(process.env.RESEND_API_KEY) : null;
const smtpTransport = smtpConfigured
    ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
          },
      })
    : null;

async function sendEmail({ to, subject, html, text, fallbackCode }) {
    if (isDevelopment) {
        if (!smtpConfigured) {
            console.warn(
                "[mailer] SMTP not configured; skipping email send. Use the fallback code from the response/logs."
            );
            return { sent: false, fallbackCode, error: "SMTP not configured" };
        }

        try {
            await smtpTransport.sendMail({
                from:
                    process.env.SMTP_FROM ||
                    process.env.EMAIL_FROM ||
                    'no-reply@local.dev',
                to,
                subject,
                html,
                ...(text ? { text } : {}),
            });

            return { sent: true };
        } catch (err) {
            console.error("[mailer] Failed to send SMTP email:", err);
            return { sent: false, fallbackCode, error: err.message };
        }
    }

    if (!resendConfigured) {
        console.warn(
            "[mailer] Resend API key not configured; skipping email send. Use the fallback code from the response/logs."
        );
        return { sent: false, fallbackCode, error: "Resend API key not configured" };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
            to,
            subject,
            html,
            ...(text ? { text } : {}),
        });

        if (error) {
            console.error("[mailer] Resend API returned error:", error);
            return { sent: false, fallbackCode, error: error.message };
        }

        return { sent: true, data };
    } catch (err) {
        console.error("[mailer] Failed to send email:", err);
        return { sent: false, fallbackCode, error: err.message };
    }
}

export async function sendMfaEmail(to, code) {
    return sendEmail({
        to,
        subject: "Your StudyShare 2FA Code",
        html: `<p>Your verification code is:</p>
             <h2>${code}</h2>`,
        fallbackCode: code,
    });
}

export async function sendGroupInviteEmail({ to, inviterName, groupName, inviteUrl }) {
    const subject = `${inviterName || "Someone"} invited you to join ${groupName}`;
    const text = `${inviterName || "Someone"} invited you to join the group ${groupName}.\n` +
        `Accept the invite: ${inviteUrl}\n\n` +
        `If you did not expect this, you can ignore this email.`;
    const html = `
        <p>${inviterName || "Someone"} invited you to join the group <strong>${groupName}</strong>.</p>
        <p>Click this link to accept the invite:</p>
        <p><a href="${inviteUrl}">${inviteUrl}</a></p>
        <p>If you did not expect this, you can ignore this email.</p>
    `;
    return sendEmail({ to, subject, html, text });
}

import { Resend } from 'resend';

const resendConfigured = !!process.env.RESEND_API_KEY;

// Initialize the client (only if the key exists to avoid crash)
const resend = resendConfigured ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendMfaEmail(to, code) {
    // Safety check: If no API key, log warning and return fallback
    if (!resendConfigured) {
        console.warn(
            "[mailer] Resend API key not configured; skipping email send. Use the fallback code from the response/logs."
        );
        return { sent: false, fallbackCode: code, error: "Resend API key not configured" };
    }

    try {
        // Use the Resend 'send' method
        const { data, error } = await resend.emails.send({
            from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
            to,
            subject: "Your StudyShare 2FA Code",
            html: `<p>Your verification code is:</p>
             <h2>${code}</h2>`,
        });

        if (error) {
            console.error("[mailer] Resend API returned error:", error);
            return { sent: false, fallbackCode: code, error: error.message };
        }

        return { sent: true, data };

    } catch (err) {
        console.error("[mailer] Failed to send email:", err);
        return { sent: false, fallbackCode: code, error: err.message };
    }
}
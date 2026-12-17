import nodemailer from "nodemailer";

const escapeHtml = (text) =>
    String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Sends the app's emails. With SMTP settings (e.g. Gmail + App Password) it sends real email;
// without them it prints the email's link in the server terminal, so the app still works offline.
export function makeMailer(smtp, { transport } = {}) {
    if (!smtp) {
        return {
            describe: () => "not configured, so reset links are printed here",
            async verify() {},
            async sendPasswordReset({ to, link }) {
                console.log(`[email not configured] Password reset link for ${to}:\n  ${link}`);
            },
        };
    }

    const sender =
        transport ??
        nodemailer.createTransport({
            host: smtp.host,
            port: smtp.port,
            secure: smtp.port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
            auth: { user: smtp.user, pass: smtp.pass },
        });

    return {
        describe: () => `sending as ${smtp.user} through ${smtp.host}`,
        // Logs in to the SMTP server without sending anything, to catch a wrong App Password early.
        async verify() {
            await sender.verify();
        },
        async sendPasswordReset({ to, firstname, link }) {
            const name = firstname || "there";
            await sender.sendMail({
                from: smtp.from,
                to,
                subject: "Reset your CampusConnect password",
                text:
                    `Hi ${name},\n\n` +
                    `Someone asked to reset the password for your CampusConnect account.\n` +
                    `Open this link to choose a new password. It works once and expires in 15 minutes:\n\n` +
                    `${link}\n\n` +
                    `If this wasn't you, ignore this email. Your password won't change.\n`,
                html:
                    `<p>Hi ${escapeHtml(name)},</p>` +
                    `<p>Someone asked to reset the password for your CampusConnect account.</p>` +
                    `<p><a href="${escapeHtml(link)}" style="display:inline-block;padding:10px 20px;` +
                    `background:#22c55e;color:#fff;border-radius:999px;text-decoration:none;font-weight:600">` +
                    `Choose a new password</a></p>` +
                    `<p>The link works once and expires in 15 minutes.</p>` +
                    `<p style="color:#6b7280">If this wasn't you, ignore this email. Your password won't change.</p>`,
            });
        },
    };
}

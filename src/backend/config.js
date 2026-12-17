import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Load src/backend/.env no matter which folder the server is started from.
dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)), quiet: true });

const MIN_SECRET_LENGTH = 32;

// Reads settings from environment variables and refuses to start with unsafe values.
export function loadConfig(env = process.env) {
    if (!env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing. Add it to src/backend/.env (see .env.example).");
    }
    if (!env.JWT_SECRET || env.JWT_SECRET.length < MIN_SECRET_LENGTH) {
        throw new Error(
            `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters. Generate one with: ` +
            `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
        );
    }
    return {
        mongoUri: env.MONGODB_URI,
        jwtSecret: env.JWT_SECRET,
        port: Number(env.PORT) || 3001,
        clientOrigin: env.CLIENT_ORIGIN || "http://localhost:5173",
        smtp: loadSmtp(env),
    };
}

// Email settings for password-reset emails. Without them, reset links are printed in the terminal.
// Gmail: SMTP_USER is the Gmail address, SMTP_PASS is a Google "App Password" (not the normal password).
function loadSmtp(env) {
    if (!env.SMTP_USER && !env.SMTP_PASS) return null;
    if (!env.SMTP_USER || !env.SMTP_PASS) {
        throw new Error("Set both SMTP_USER and SMTP_PASS in src/backend/.env, or neither.");
    }
    return {
        host: env.SMTP_HOST || "smtp.gmail.com",
        port: Number(env.SMTP_PORT) || 465,
        user: env.SMTP_USER,
        pass: env.SMTP_PASS.replace(/\s+/g, ""), // Google shows App Passwords as "abcd efgh ijkl mnop"
        from: env.MAIL_FROM || `CampusConnect <${env.SMTP_USER}>`,
    };
}

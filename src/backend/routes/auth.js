import crypto from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import z from "zod";
import { User } from "../models/User.js";

const BCRYPT_ROUNDS = 10;

// Emails are trimmed and lowercased, so "Test@Example.com" and "test@example.com" are the same account.
const email = z.string().trim().toLowerCase().email();

// bcrypt only uses the first 72 bytes of a password, so longer ones are refused.
const newPassword = z.string().min(6).max(72).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/);
const PASSWORD_RULES_MESSAGE =
    "Invalid inputs! Password should be min 6 character long along with at least one lowercase, uppercase and number.";

const signupSchema = z.object({
    username: email,
    password: newPassword,
    firstname: z.string().trim().min(3),
    mobile: z.string().regex(/^\d{10}$/),
});

const signinSchema = z.object({
    username: email,
    password: z.string().min(1),
});

// Forgot password
const RESET_LINK_MINUTES = 15;
const resetToken = z.string().regex(/^[0-9a-f]{64}$/); // 32 random bytes as hex
const FORGOT_REPLY = { message: "If that email has an account, we've sent a reset link to it." };
const BAD_LINK = { message: "This reset link is invalid or has expired" };
// The database keeps only this hash, so someone who reads the database can't use a pending reset link.
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Compared against when the email doesn't exist, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync("no-such-user-password", BCRYPT_ROUNDS);

export function authRoutes({ jwtSecret, requireAuth, mailer, clientOrigin }) {
    const router = express.Router();

    // At most 5 reset emails per 15 minutes from one address, so the form can't be used to spam inboxes.
    const forgotLimiter = rateLimit({
        windowMs: RESET_LINK_MINUTES * 60 * 1000,
        limit: 5,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { message: "Too many reset requests. Please try again in 15 minutes." },
    });

    const signToken = (userId) => jwt.sign({ userId: String(userId) }, jwtSecret, { expiresIn: "1d" });

    router.post("/signup", async (req, res) => {
        const parsed = signupSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: PASSWORD_RULES_MESSAGE });
        }
        // Only the validated fields are saved; anything else in the request body is dropped.
        const { username, password, firstname, mobile } = parsed.data;
        if (await User.exists({ username })) {
            return res.status(409).json({ message: "Email already taken" });
        }
        const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        try {
            const user = await User.create({ username, password: hash, firstname, mobile });
            res.status(201).json({ message: "User created successfully", token: signToken(user._id) });
        } catch (err) {
            // Two signups with the same email at the same moment: the unique index stops the second.
            if (err.code === 11000) return res.status(409).json({ message: "Email already taken" });
            throw err;
        }
    });

    router.post("/signin", async (req, res) => {
        const parsed = signinSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: "Please enter a valid email and password" });
        }
        const { username, password } = parsed.data;
        const user = await User.findOne({ username });
        const passwordOk = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
        // Same answer for "no such email" and "wrong password", so nobody can probe which emails exist.
        if (!user || !passwordOk) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        res.json({ token: signToken(user._id) });
    });

    // Step 1 of forgot password: email a one-time reset link. The reply is the same whether or not
    // the email has an account, so the form can't be used to find out who is registered.
    router.post("/forgot-password", forgotLimiter, async (req, res) => {
        const parsed = z.object({ username: email }).safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: "Please enter a valid email" });
        }
        const user = await User.findOne({ username: parsed.data.username });
        if (user) {
            const token = crypto.randomBytes(32).toString("hex");
            user.passwordResetHash = hashToken(token); // a new request replaces any older link
            user.passwordResetExpires = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);
            await user.save();
            const link = `${clientOrigin}/reset-password?token=${token}`;
            // Not awaited: replying straight away keeps real accounts from answering slower than unknown emails.
            mailer
                .sendPasswordReset({ to: user.username, firstname: user.firstname, link })
                .catch((err) => console.error("Could not send the password reset email:", err.message));
        }
        res.json(FORGOT_REPLY);
    });

    // Step 2: the link's token plus a new password. The token is used up in the same database update
    // that sets the password, so a link can never work twice.
    router.post("/reset-password", async (req, res) => {
        const token = resetToken.safeParse(req.body?.token);
        if (!token.success) return res.status(400).json(BAD_LINK);
        const password = newPassword.safeParse(req.body?.password);
        if (!password.success) return res.status(400).json({ message: PASSWORD_RULES_MESSAGE });

        const hash = await bcrypt.hash(password.data, BCRYPT_ROUNDS);
        const user = await User.findOneAndUpdate(
            { passwordResetHash: hashToken(token.data), passwordResetExpires: { $gt: new Date() } },
            {
                $set: { password: hash, passwordChangedAt: new Date() },
                $unset: { passwordResetHash: 1, passwordResetExpires: 1 },
            }
        );
        if (!user) return res.status(400).json(BAD_LINK);
        res.json({ message: "Password updated. You can log in now." });
    });

    router.get("/me", requireAuth, async (req, res) => {
        const user = mongoose.isValidObjectId(req.userId) ? await User.findById(req.userId).lean() : null;
        if (!user) return res.status(401).json({ message: "Please log in" });
        res.json({ firstname: user.firstname, username: user.username });
    });

    return router;
}

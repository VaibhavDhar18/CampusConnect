import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true }, // the email address, stored lowercase
    password: { type: String, required: true }, // bcrypt hash, never the plain password
    firstname: String,
    mobile: String,
    savedOpportunities: [{ type: mongoose.Schema.Types.ObjectId, ref: "Opportunity" }],
    // Forgot password: a SHA-256 hash of the emailed reset token (never the token itself) and its expiry.
    passwordResetHash: String,
    passwordResetExpires: Date,
    // Login tokens issued before this moment are refused (see middleware/auth.js).
    passwordChangedAt: Date,
});

export const User = mongoose.model("User", userSchema);

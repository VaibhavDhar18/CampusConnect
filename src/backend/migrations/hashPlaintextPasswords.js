import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

const BCRYPT_HASH = /^\$2[aby]\$\d{2}\$/;

// Accounts created before passwords were hashed still store the plain password.
// This replaces each one with its bcrypt hash (same cost as signup), so those users can log in again.
// Safe to run more than once: passwords that are already hashed are skipped.
export async function hashPlaintextPasswords() {
    const users = await User.find({}, { password: 1 });
    let changed = 0;
    for (const user of users) {
        if (BCRYPT_HASH.test(user.password)) continue;
        user.password = await bcrypt.hash(user.password, 10);
        await user.save();
        changed++;
    }
    return changed;
}

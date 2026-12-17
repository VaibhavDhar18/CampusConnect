import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/User.js";

// Returns a middleware that only lets requests through when they carry a valid login token.
// The token comes from the "Authorization: Bearer <token>" header.
export function makeRequireAuth(jwtSecret) {
    return async function requireAuth(req, res, next) {
        const [scheme, token] = (req.headers.authorization ?? "").split(" ");
        if (scheme !== "Bearer" || !token) {
            return res.status(401).json({ message: "Please log in" });
        }
        let payload;
        try {
            // verify() checks the signature and the expiry date.
            payload = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });
        } catch {
            return res.status(401).json({ message: "Please log in" });
        }
        // The account must still exist, and the token must be newer than the last password reset,
        // so resetting a password logs out every old session. JWT "iat" is in whole seconds.
        const user = mongoose.isValidObjectId(payload.userId)
            ? await User.findById(payload.userId).select("passwordChangedAt").lean()
            : null;
        const changedAt = user?.passwordChangedAt ? Math.floor(user.passwordChangedAt.getTime() / 1000) : 0;
        if (!user || payload.iat < changedAt) {
            return res.status(401).json({ message: "Please log in" });
        }
        req.userId = payload.userId;
        next();
    };
}

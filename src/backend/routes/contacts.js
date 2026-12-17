import express from "express";
import { Contact } from "../models/Contact.js";

// Makes characters like ( . * search for themselves instead of acting as regex syntax.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toResponse = ({ _id, name, role, department, email, phone, office }) => ({
    _id, name, role, department, email, phone, office,
});

export function contactsRoutes() {
    const router = express.Router();

    router.get("/", async (req, res) => {
        const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
        if (q.length > 50) return res.status(400).json({ message: "Search is too long" });

        const pattern = { $regex: escapeRegex(q), $options: "i" };
        const filter = q ? { $or: [{ name: pattern }, { department: pattern }, { role: pattern }] } : {};
        const contacts = await Contact.find(filter).sort({ name: 1 }).lean();
        res.json(contacts.map(toResponse));
    });

    return router;
}

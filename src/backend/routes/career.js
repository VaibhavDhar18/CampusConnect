import express from "express";
import mongoose from "mongoose";
import { Opportunity, CATEGORIES } from "../models/Opportunity.js";
import { User } from "../models/User.js";

const toResponse = (o, savedIds) => ({
    _id: o._id,
    title: o.title,
    company: o.company,
    category: o.category,
    location: o.location,
    pay: o.pay,
    deadline: o.deadline,
    description: o.description,
    saved: savedIds.has(String(o._id)),
});

export function careerRoutes() {
    const router = express.Router();

    // ?category=Internship|Placement narrows by type; ?saved=1 shows only the user's bookmarks.
    router.get("/", async (req, res) => {
        const { category, saved } = req.query;
        if (category !== undefined && !CATEGORIES.includes(category)) {
            return res.status(400).json({ message: "Unknown category" });
        }
        const user = await User.findById(req.userId).lean();
        if (!user) return res.status(401).json({ message: "Please log in" });

        const filter = {};
        if (category) filter.category = category;
        if (saved === "1") filter._id = { $in: user.savedOpportunities };

        const items = await Opportunity.find(filter).sort({ deadline: 1, _id: 1 }).lean();
        const savedIds = new Set(user.savedOpportunities.map(String));
        res.json(items.map((o) => toResponse(o, savedIds)));
    });

    async function requireOpportunity(req, res, next) {
        const exists = mongoose.isValidObjectId(req.params.id) && (await Opportunity.exists({ _id: req.params.id }));
        if (!exists) return res.status(404).json({ message: "Opportunity not found" });
        next();
    }

    router.put("/:id/save", requireOpportunity, async (req, res) => {
        // $addToSet adds the id only if it isn't already there.
        await User.updateOne({ _id: req.userId }, { $addToSet: { savedOpportunities: req.params.id } });
        res.status(204).end();
    });

    router.delete("/:id/save", requireOpportunity, async (req, res) => {
        await User.updateOne({ _id: req.userId }, { $pull: { savedOpportunities: req.params.id } });
        res.status(204).end();
    });

    return router;
}

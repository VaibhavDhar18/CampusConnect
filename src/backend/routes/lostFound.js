import express from "express";
import mongoose from "mongoose";
import z from "zod";
import { LostItem } from "../models/LostItem.js";
import { User } from "../models/User.js";

// A 1 MB file becomes about 1.37 million characters once encoded as a data URL.
const MAX_IMAGE_CHARS = 1_400_000;

const AVATARS = { lost: "/images/wolf.svg", found: "/images/salman.svg" };

const postSchema = z.object({
    section: z.enum(["lost", "found"]),
    message: z.string().trim().min(1).max(500),
    image: z.string().startsWith("data:image/").max(MAX_IMAGE_CHARS).optional(),
});

const ERROR_FOR_FIELD = {
    section: "Choose Lost or Found",
    message: "Message is required",
    image: "Photo must be an image under 1 MB",
};

// What the browser gets: the post plus "mine", but never the author's account id.
function toResponse(item, userId) {
    return {
        _id: item._id,
        section: item.section,
        message: item.message,
        image: item.image,
        authorName: item.authorName,
        avatar: item.avatar,
        createdAt: item.createdAt,
        mine: item.author != null && String(item.author) === userId,
    };
}

export function lostFoundRoutes() {
    const router = express.Router();

    router.get("/", async (req, res) => {
        const items = await LostItem.find().sort({ createdAt: 1, _id: 1 }).lean();
        res.json(items.map((item) => toResponse(item, req.userId)));
    });

    router.post("/", async (req, res) => {
        const parsed = postSchema.safeParse(req.body);
        if (!parsed.success) {
            const field = parsed.error.issues[0].path[0];
            return res.status(400).json({ message: ERROR_FOR_FIELD[field] ?? "Invalid post" });
        }
        const user = await User.findById(req.userId).lean();
        if (!user) return res.status(401).json({ message: "Please log in" });

        const { section, message, image } = parsed.data;
        const item = await LostItem.create({
            section,
            message,
            image,
            author: user._id,
            authorName: user.firstname,
            avatar: AVATARS[section],
        });
        res.status(201).json(toResponse(item, req.userId));
    });

    router.delete("/:id", async (req, res) => {
        const item = mongoose.isValidObjectId(req.params.id) ? await LostItem.findById(req.params.id) : null;
        if (!item) return res.status(404).json({ message: "Post not found" });
        if (String(item.author) !== req.userId) {
            return res.status(403).json({ message: "You can only delete your own posts" });
        }
        await item.deleteOne();
        res.status(204).end();
    });

    return router;
}

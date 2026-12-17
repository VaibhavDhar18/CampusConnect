import express from "express";
import z from "zod";
import { Timetable, DAYS, SLOT_COUNT } from "../models/Timetable.js";

const bodySchema = z.object({
    entries: z
        .array(
            z.object({
                day: z.enum(DAYS),
                slot: z.number().int().min(0).max(SLOT_COUNT - 1),
                subject: z.string().trim().max(40),
            })
        )
        .max(DAYS.length * SLOT_COUNT),
});

const toResponse = (entries) => entries.map(({ day, slot, subject }) => ({ day, slot, subject }));

export function timetableRoutes() {
    const router = express.Router();

    router.get("/", async (req, res) => {
        const timetable = await Timetable.findOne({ user: req.userId }).lean();
        res.json({ entries: toResponse(timetable?.entries ?? []) });
    });

    // Saves the whole grid at once. Empty cells are simply left out.
    router.put("/", async (req, res) => {
        const parsed = bodySchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: "Each class needs a day (Mon-Sat), a period and a subject up to 40 characters" });
        }
        const entries = parsed.data.entries.filter((e) => e.subject !== "");
        const cells = new Set(entries.map((e) => `${e.day}-${e.slot}`));
        if (cells.size !== entries.length) {
            return res.status(400).json({ message: "Two classes are in the same period" });
        }
        const timetable = await Timetable.findOneAndUpdate(
            { user: req.userId },
            { entries },
            { upsert: true, new: true, runValidators: true }
        ).lean();
        res.json({ entries: toResponse(timetable.entries) });
    });

    return router;
}

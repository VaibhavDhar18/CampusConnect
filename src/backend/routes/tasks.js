import express from "express";
import mongoose from "mongoose";
import z from "zod";
import { Task } from "../models/Task.js";

const taskSchema = z.object({
    day: z.number().int().min(1).max(7),
    text: z.string().trim().min(1).max(200),
});

const toResponse = (task) => ({ _id: task._id, day: task.day, text: task.text });

export function tasksRoutes() {
    const router = express.Router();

    router.get("/", async (req, res) => {
        const tasks = await Task.find({ user: req.userId }).sort({ createdAt: 1, _id: 1 }).lean();
        res.json(tasks.map(toResponse));
    });

    router.post("/", async (req, res) => {
        const parsed = taskSchema.safeParse(req.body);
        if (!parsed.success) {
            return res.status(400).json({ message: "A task needs a day (1-7) and up to 200 characters of text" });
        }
        const task = await Task.create({ user: req.userId, ...parsed.data });
        res.status(201).json(toResponse(task));
    });

    router.delete("/:id", async (req, res) => {
        // Deleting by id AND user means another user's task is simply "not found".
        const deleted = mongoose.isValidObjectId(req.params.id)
            ? await Task.findOneAndDelete({ _id: req.params.id, user: req.userId })
            : null;
        if (!deleted) return res.status(404).json({ message: "Task not found" });
        res.status(204).end();
    });

    return router;
}

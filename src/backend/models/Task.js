import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        day: { type: Number, min: 1, max: 7, required: true }, // matches a row in the calendar's "Recent" list
        text: { type: String, required: true, maxlength: 200 },
    },
    { timestamps: true }
);

export const Task = mongoose.model("Task", taskSchema);

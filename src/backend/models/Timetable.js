import mongoose from "mongoose";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const SLOT_COUNT = 6; // 9:00, 10:00, 11:00, 12:00, 2:00, 3:00

const entrySchema = new mongoose.Schema(
    {
        day: { type: String, enum: DAYS, required: true },
        slot: { type: Number, min: 0, max: SLOT_COUNT - 1, required: true },
        subject: { type: String, maxlength: 40, required: true },
    },
    { _id: false }
);

const timetableSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    entries: [entrySchema],
});

export const Timetable = mongoose.model("Timetable", timetableSchema);

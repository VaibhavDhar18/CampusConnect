import mongoose from "mongoose";

const lostItemSchema = new mongoose.Schema(
    {
        section: { type: String, enum: ["lost", "found"], required: true },
        message: { type: String, required: true, maxlength: 500 },
        image: String, // optional photo, stored as a data URL
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // null for sample posts
        authorName: String,
        avatar: String,
    },
    { timestamps: true }
);

export const LostItem = mongoose.model("LostItem", lostItemSchema);

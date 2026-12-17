import mongoose from "mongoose";

export const CATEGORIES = ["Internship", "Placement"];

const opportunitySchema = new mongoose.Schema({
    title: { type: String, required: true },
    company: { type: String, required: true },
    category: { type: String, enum: CATEGORIES, required: true },
    location: String,
    pay: String,
    deadline: Date,
    description: String,
});

export const Opportunity = mongoose.model("Opportunity", opportunitySchema);

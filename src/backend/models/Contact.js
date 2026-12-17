import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
    name: { type: String, required: true },
    role: String,
    department: String,
    email: String,
    phone: String,
    office: String,
});

export const Contact = mongoose.model("Contact", contactSchema);

import React, { useEffect, useRef, useState } from "react";

import { api } from "../api.js";
import { AppShell } from "../components/AppShell.jsx";

const MAX_PHOTO_BYTES = 1024 * 1024; // 1 MB

const EMPTY_FORM = { message: "", section: "lost", imagePreview: null };

export function LostAndFound() {
    // Posts come from the server: GET /api/lost-found
    const [items, setItems] = useState([]);
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState(""); // filters the posts by message or name
    const fileInput = useRef(null); // the hidden file picker, so we can clear it
    const photoPick = useRef(0); // counts photo choices, so a slow earlier read can't overwrite a newer one

    // Forget the chosen photo: clear the preview and the file picker.
    function clearPhoto() {
        photoPick.current += 1;
        setForm((f) => ({ ...f, imagePreview: null }));
        if (fileInput.current) fileInput.current.value = "";
    }

    useEffect(() => {
        api.get("/lost-found")
            .then((res) => setItems(res.data))
            .catch((err) => setError(err.response?.data?.message || "Could not load posts"));
    }, []);

    // Handle form input changes
    function handleChange(e) {
        const { name, value, files } = e.target;
        if (name === "image") {
            const file = files[0];
            if (!file) return;
            if (file.size > MAX_PHOTO_BYTES) {
                setError("Photo must be under 1 MB");
                clearPhoto(); // don't keep an earlier photo when the new one is rejected
                return;
            }
            setError("");
            // FileReader turns the photo into a data URL, used for the preview and sent to the server.
            const pick = ++photoPick.current;
            const reader = new FileReader();
            reader.onload = () => {
                if (pick === photoPick.current) setForm((f) => ({ ...f, imagePreview: reader.result }));
            };
            reader.readAsDataURL(file);
        } else {
            setForm((f) => ({ ...f, [name]: value }));
        }
    }

    // Handle form submission: POST /api/lost-found. The name comes from your account.
    async function handleSubmit(e) {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            const res = await api.post("/lost-found", {
                section: form.section,
                message: form.message,
                image: form.imagePreview ?? undefined,
            });
            setItems((list) => [...list, res.data]);
            setForm(EMPTY_FORM);
            clearPhoto(); // also empties the file picker
        } catch (err) {
            setError(err.response?.data?.message || "Could not save your post");
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(id) {
        setError("");
        try {
            await api.delete(`/lost-found/${id}`);
            setItems((list) => list.filter((item) => item._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete the post");
        }
    }

    const query = search.trim().toLowerCase();
    const shown = query
        ? items.filter((item) => `${item.message} ${item.authorName}`.toLowerCase().includes(query))
        : items;
    const lostItems = shown.filter((item) => item.section === "lost");
    const foundItems = shown.filter((item) => item.section === "found");
    const emptyText = query ? `No posts match "${search.trim()}"` : "No posts yet";

    return (
        <AppShell greeting="We've got you covered!">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">Lost &amp; Found</h1>
                <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search lost and found posts"
                    placeholder="Search posts by message or name..."
                    className="bg-white px-5 py-2 rounded-full w-96 shadow focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
            </div>

            {/* Add Post Form */}
            <div className="flex justify-center">
                <form
                    className="bg-white rounded-xl shadow-lg p-6 flex flex-col gap-4 w-[500px]"
                    onSubmit={handleSubmit}
                >
                    {error && <p className="text-red-600 text-sm font-medium">{error}</p>}
                    <select
                        name="section"
                        value={form.section}
                        onChange={handleChange}
                        className="bg-gray-100 px-3 py-2 rounded w-full"
                    >
                        <option value="lost">Lost</option>
                        <option value="found">Found</option>
                    </select>
                    <textarea
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        placeholder="Enter your message..."
                        className="bg-gray-100 px-3 py-2 rounded h-20"
                        maxLength={500}
                        required
                    />
                    <label className="text-blue-600 underline cursor-pointer font-medium w-fit">
                        Upload Photo (max 1 MB)
                        <input
                            type="file"
                            name="image"
                            accept="image/*"
                            ref={fileInput}
                            onChange={handleChange}
                            className="hidden"
                        />
                    </label>
                    {form.imagePreview && (
                        <div className="flex items-end gap-3">
                            <img
                                src={form.imagePreview}
                                alt="Preview"
                                className="rounded-lg w-32 h-24 object-cover border"
                            />
                            <button
                                type="button"
                                onClick={clearPhoto}
                                className="text-sm text-red-600 hover:underline"
                            >
                                Remove photo
                            </button>
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-blue-500 text-white px-6 py-2 rounded font-bold hover:bg-blue-600 disabled:opacity-60"
                    >
                        {saving ? "Adding..." : "Add"}
                    </button>
                </form>
            </div>

            {/* Main Content */}
            <div className="flex justify-center gap-8 py-10">
                <PostColumn title="LOST" items={lostItems} onDelete={handleDelete} emptyText={emptyText} />
                <PostColumn title="FOUND" items={foundItems} onDelete={handleDelete} emptyText={emptyText} />
            </div>
        </AppShell>
    );
}

function PostColumn({ title, items, onDelete, emptyText }) {
    return (
        <div className="bg-white rounded-3xl shadow-lg w-[380px] p-6">
            <div className="flex justify-center mb-4">
                <div className="bg-black rounded-full px-8 py-2">
                    <span className="text-white text-xl font-bold tracking-wider">{title}</span>
                </div>
            </div>
            {items.length === 0 && <p className="text-center text-gray-500 text-sm">{emptyText}</p>}
            {items.map((item) => (
                <div key={item._id} className="mb-8">
                    <div className="flex items-center mb-2">
                        <img
                            src={item.avatar}
                            alt={item.authorName}
                            className="w-8 h-8 rounded-full mr-2"
                        />
                        <span className="font-semibold text-gray-700 flex-1">{item.authorName}</span>
                        {item.mine && (
                            <button
                                type="button"
                                onClick={() => onDelete(item._id)}
                                className="text-xs text-red-600 hover:underline"
                            >
                                Delete
                            </button>
                        )}
                    </div>
                    <div className="bg-gray-100 rounded-lg shadow px-4 py-2 mb-2 text-gray-700 whitespace-pre-line">
                        {item.message}
                    </div>
                    {item.image && (
                        <img
                            src={item.image}
                            alt={`${title.toLowerCase()} item`}
                            className="rounded-lg w-full h-40 object-cover border"
                        />
                    )}
                </div>
            ))}
        </div>
    );
}

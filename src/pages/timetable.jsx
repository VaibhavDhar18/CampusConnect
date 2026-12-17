import { Fragment, useEffect, useState } from "react";
import { AppShell } from "../components/AppShell.jsx";
import { api } from "../api.js";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SLOTS = ["9:00", "10:00", "11:00", "12:00", "2:00", "3:00"];
const FIRST_AFTER_LUNCH = 4; // lunch break sits between 12:00 and 2:00

// The server stores a list of { day, slot, subject }. The page works with a map keyed "Mon-0".
const cellKey = (day, slot) => `${day}-${slot}`;
const toGrid = (entries) => Object.fromEntries(entries.map((e) => [cellKey(e.day, e.slot), e.subject]));
const toEntries = (grid) =>
    DAYS.flatMap((day) =>
        SLOTS.map((_, slot) => ({ day, slot, subject: (grid[cellKey(day, slot)] ?? "").trim() }))
    ).filter((e) => e.subject !== "");

export function Timetable() {
    const [saved, setSaved] = useState({}); // what the server has
    const [draft, setDraft] = useState({}); // what you are editing
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    // Edit stays off until the saved grid has arrived, so saving can never wipe a grid you haven't seen.
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        api.get("/timetable")
            .then((res) => {
                setSaved(toGrid(res.data.entries));
                setLoaded(true);
            })
            .catch((err) => setError(err.response?.data?.message || "Could not load your timetable"));
    }, []);

    function startEditing() {
        setDraft(saved);
        setEditing(true);
        setError("");
    }

    function cancel() {
        setEditing(false);
        setError("");
    }

    async function save() {
        setSaving(true);
        setError("");
        try {
            const res = await api.put("/timetable", { entries: toEntries(draft) });
            setSaved(toGrid(res.data.entries));
            setEditing(false);
        } catch (err) {
            setError(err.response?.data?.message || "Could not save your timetable");
        } finally {
            setSaving(false);
        }
    }

    const grid = editing ? draft : saved;

    return (
        <AppShell greeting="Plan your week!">
            <div className="flex items-center justify-between mb-4">
                <h1 className="text-3xl font-bold">Timetable</h1>
                <div className="flex gap-2">
                    {editing ? (
                        <>
                            <button
                                type="button"
                                onClick={save}
                                disabled={saving}
                                className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-2 rounded-lg shadow disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save"}
                            </button>
                            <button
                                type="button"
                                onClick={cancel}
                                disabled={saving}
                                className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-6 py-2 rounded-lg"
                            >
                                Cancel
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={startEditing}
                            disabled={!loaded}
                            className="bg-green-500 hover:bg-green-600 text-white font-semibold px-6 py-2 rounded-lg shadow disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {loaded || error ? "Edit" : "Loading..."}
                        </button>
                    )}
                </div>
            </div>

            {error && <p className="text-red-600 text-sm font-medium mb-3">{error}</p>}

            <div className="bg-white rounded-2xl shadow p-4 overflow-x-auto">
                <table className="w-full border-separate border-spacing-2 text-sm">
                    <thead>
                        <tr>
                            <th className="w-16" />
                            {DAYS.map((day) => (
                                <th key={day} className="font-semibold text-gray-600">{day}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {SLOTS.map((time, slot) => (
                            <Fragment key={time}>
                                {slot === FIRST_AFTER_LUNCH && (
                                    <tr>
                                        <td colSpan={DAYS.length + 1} className="text-center text-xs text-gray-400 py-1">
                                            — Lunch —
                                        </td>
                                    </tr>
                                )}
                                <tr>
                                    <td className="text-gray-500 font-semibold whitespace-nowrap">{time}</td>
                                    {DAYS.map((day) => {
                                        const key = cellKey(day, slot);
                                        return (
                                            <td key={key} className="min-w-24">
                                                {editing ? (
                                                    <input
                                                        value={draft[key] ?? ""}
                                                        maxLength={40}
                                                        aria-label={`${day} ${time}`}
                                                        onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                                                        className="w-full h-10 px-2 rounded-lg bg-gray-100 focus:outline-none focus:ring-2 focus:ring-green-400"
                                                    />
                                                ) : (
                                                    <div
                                                        className={`h-10 px-2 rounded-lg flex items-center ${
                                                            grid[key] ? "bg-green-100 text-green-800 font-medium" : "bg-gray-50"
                                                        }`}
                                                    >
                                                        {grid[key]}
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            </Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </AppShell>
    );
}

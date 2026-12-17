import { useEffect, useRef, useState } from "react";
import { AppShell } from "../components/AppShell.jsx";
import { api } from "../api.js";

// Each tab is just a different query to GET /api/opportunities.
const TABS = [
    { label: "All", params: {} },
    { label: "Internship", params: { category: "Internship" } },
    { label: "Placement", params: { category: "Placement" } },
    { label: "Saved ★", params: { saved: 1 } },
];

const formatDeadline = (date) =>
    new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function Career() {
    const [tab, setTab] = useState(0);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    // Listings with a save/unsave request still on its way. The ref blocks a fast double-click
    // straight away; the state greys out the button.
    const busyIds = useRef(new Set());
    const [busy, setBusy] = useState(() => new Set());
    const onSavedTab = "saved" in TABS[tab].params;

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        api.get("/opportunities", { params: TABS[tab].params })
            .then((res) => {
                if (cancelled) return;
                setItems(res.data);
                setError("");
            })
            .catch((err) => {
                if (!cancelled) setError(err.response?.data?.message || "Could not load listings");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [tab]);

    // Bookmark or un-bookmark a listing: PUT or DELETE /api/opportunities/:id/save
    async function toggleSave(item) {
        if (busyIds.current.has(item._id)) return;
        busyIds.current.add(item._id);
        setBusy(new Set(busyIds.current));
        setError("");
        try {
            if (item.saved) {
                await api.delete(`/opportunities/${item._id}/save`);
            } else {
                await api.put(`/opportunities/${item._id}/save`);
            }
            setItems((list) =>
                onSavedTab && item.saved
                    ? list.filter((o) => o._id !== item._id)
                    : list.map((o) => (o._id === item._id ? { ...o, saved: !item.saved } : o))
            );
        } catch (err) {
            setError(err.response?.data?.message || "Could not update your saved listings");
        } finally {
            busyIds.current.delete(item._id);
            setBusy(new Set(busyIds.current));
        }
    }

    return (
        <AppShell greeting="Your next step starts here!">
            <h1 className="text-3xl font-bold mb-4">Career</h1>

            <div className="flex flex-wrap gap-2 mb-6" role="tablist">
                {TABS.map((t, i) => (
                    <button
                        key={t.label}
                        type="button"
                        role="tab"
                        aria-selected={tab === i}
                        onClick={() => setTab(i)}
                        className={`px-5 py-2 rounded-full font-semibold shadow ${
                            tab === i ? "bg-green-500 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {error && <p className="text-red-600 text-sm font-medium mb-3">{error}</p>}
            {!loading && !error && items.length === 0 && (
                <p className="text-gray-500">{onSavedTab ? "No saved listings yet." : "No listings right now."}</p>
            )}

            <div className="space-y-4 max-w-3xl">
                {items.map((item) => (
                    <div key={item._id} className="bg-white rounded-2xl shadow p-5">
                        <div className="font-bold text-lg">
                            {item.title} — {item.company}
                        </div>
                        <div className="text-sm text-gray-500">
                            {item.category} · {item.location} · {item.pay}
                        </div>
                        <div className="text-sm text-orange-600 font-medium mt-1">
                            Apply by {formatDeadline(item.deadline)}
                        </div>
                        <div className="flex items-end gap-4 mt-3">
                            <p className="text-sm text-gray-700 flex-1">{item.description}</p>
                            <button
                                type="button"
                                onClick={() => toggleSave(item)}
                                disabled={busy.has(item._id)}
                                aria-pressed={item.saved}
                                className={`shrink-0 px-4 py-1 rounded-full text-sm font-semibold border disabled:opacity-60 ${
                                    item.saved
                                        ? "bg-amber-100 border-amber-300 text-amber-800"
                                        : "border-gray-300 text-gray-700 hover:bg-gray-50"
                                }`}
                            >
                                {item.saved ? "★ Saved" : "☆ Save"}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}

import { useEffect, useState } from "react";
import { AppShell } from "../components/AppShell.jsx";
import { api } from "../api.js";

const SEARCH_DELAY_MS = 300;

export function Contacts() {
    const [query, setQuery] = useState("");
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Ask the server once typing pauses, instead of on every key press.
    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(() => {
            api.get("/contacts", { params: { q: query } })
                .then((res) => {
                    if (cancelled) return;
                    setContacts(res.data);
                    setError("");
                })
                .catch((err) => {
                    if (!cancelled) setError(err.response?.data?.message || "Could not load contacts");
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
        }, query ? SEARCH_DELAY_MS : 0);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query]);

    return (
        <AppShell greeting="Who do you need to reach?">
            <h1 className="text-3xl font-bold mb-4">Contacts</h1>
            <input
                type="search"
                value={query}
                maxLength={50}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, department or role…"
                aria-label="Search contacts"
                className="w-full max-w-xl px-4 py-2 mb-6 rounded-full bg-white shadow focus:outline-none focus:ring-2 focus:ring-blue-400"
            />

            {error && <p className="text-red-600 text-sm font-medium mb-3">{error}</p>}
            {!loading && !error && contacts.length === 0 && (
                <p className="text-gray-500">No contacts match “{query.trim()}”.</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {contacts.map((contact) => (
                    <div key={contact._id} className="bg-white rounded-2xl shadow p-5">
                        <div className="font-bold text-lg">{contact.name}</div>
                        <div className="text-sm text-gray-500 mb-3">
                            {contact.role} · {contact.department}
                        </div>
                        <a href={`mailto:${contact.email}`} className="block text-sm text-blue-600 hover:underline">
                            ✉ {contact.email}
                        </a>
                        <div className="text-sm text-gray-700 mt-1">
                            ☎ {contact.phone} · {contact.office}
                        </div>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}

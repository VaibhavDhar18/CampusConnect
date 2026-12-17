import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";

// Everything the search box can take you to. "words" are extra terms people might type.
const DESTINATIONS = [
    { label: "Dashboard", to: "/dashboard", words: "home blogs" },
    { label: "Book Shelf", to: "/books", words: "books library notes study" },
    { label: "Committee", to: "/committee", words: "clubs committees societies events" },
    { label: "Calendar", to: "/calendar", words: "tasks todo to-do reminders deadlines" },
    { label: "Lost & Found", to: "/lostAfound", words: "lost found missing items" },
    { label: "Timetable", to: "/timetable", words: "classes schedule lectures periods" },
    { label: "Contacts", to: "/contacts", words: "faculty staff teachers phone email department" },
    { label: "Career", to: "/career", words: "jobs internships placements opportunities" },
    { label: "Blog: Want to improve your CGPA? Tips from the pros!", to: "/blogs", words: "cgpa grades marks study tips" },
    { label: "Blog: Why attending your classes is more important than ever!", to: "/blogs2", words: "attendance classes" },
];

const MAX_RESULTS = 6;

// A result matches when every word you typed appears in its name or extra terms.
function search(query) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    return DESTINATIONS.filter((d) => {
        const text = `${d.label} ${d.words}`.toLowerCase();
        return words.every((w) => text.includes(w));
    }).slice(0, MAX_RESULTS);
}

// Search box for the top bar: type a page or blog name, then click a result or press Enter.
// className sizes the box (it fills the top bar by default).
export function SiteSearch({ placeholder = "Search CampusConnect", className = "flex-1" }) {
    const navigate = useNavigate();
    const listId = useId();
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0); // which result the arrow keys are on

    const results = search(query);
    const showList = open && query.trim() !== "";

    function go(destination) {
        setQuery("");
        setOpen(false);
        navigate(destination.to);
    }

    function handleKeyDown(e) {
        if (e.key === "ArrowDown" && results.length > 0) {
            e.preventDefault();
            setOpen(true);
            setActive((i) => (i + 1) % results.length);
        } else if (e.key === "ArrowUp" && results.length > 0) {
            e.preventDefault();
            setActive((i) => (i - 1 + results.length) % results.length);
        } else if (e.key === "Enter" && results.length > 0) {
            e.preventDefault();
            go(results[Math.min(active, results.length - 1)]);
        } else if (e.key === "Escape") {
            setQuery("");
            setOpen(false);
        }
    }

    return (
        <div className={`relative ${className}`}>
            <input
                type="search"
                role="combobox"
                aria-label="Search pages and blogs"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={showList && results.length > 0 ? `${listId}-${active}` : undefined}
                value={query}
                placeholder={placeholder}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={handleKeyDown}
                className="w-full px-4 py-2 rounded-full bg-gray-200 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-400"
            />
            {showList && (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute z-20 left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border py-1"
                >
                    {results.length === 0 ? (
                        <li className="px-4 py-2 text-sm text-gray-500">No pages match "{query.trim()}"</li>
                    ) : (
                        results.map((d, i) => (
                            <li
                                key={d.to}
                                id={`${listId}-${i}`}
                                role="option"
                                aria-selected={i === active}
                                // mousedown fires before the input's blur, so the click isn't lost
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    go(d);
                                }}
                                onMouseEnter={() => setActive(i)}
                                className={`px-4 py-2 text-sm cursor-pointer ${
                                    i === active ? "bg-green-100 text-green-800" : "text-gray-700"
                                }`}
                            >
                                {d.label}
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}

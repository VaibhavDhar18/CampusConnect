import { NavLink, useNavigate } from "react-router-dom";
import { clearToken } from "../auth.js";

const LINKS = [
    { to: "/dashboard", icon: "🏠", label: "Home" },
    { to: "/books", icon: "📚", label: "Book Shelf" },
    { to: "/committee", icon: "🤝", label: "Committee" },
    { to: "/calendar", icon: "📅", label: "Calendar" },
    { to: "/lostAfound", icon: "🔎", label: "Lost & Found" },
    { to: "/timetable", icon: "🗓️", label: "Timetable" },
    { to: "/contacts", icon: "📇", label: "Contacts" },
    { to: "/career", icon: "💼", label: "Career" },
];

// sticky + h-screen: the sidebar stays in view while the page scrolls, so Logout is always on screen.
const DEFAULT_CLASS =
    "rounded-2xl bg-white border border-amber-300 flex flex-col py-6 px-4 w-64 h-screen sticky top-0 self-start overflow-y-auto shadow-lg mr-8 items-center justify-between shrink-0";

// The sidebar shared by every page. The current page is highlighted.
export function Sidebar({ className = DEFAULT_CLASS }) {
    const navigate = useNavigate();

    function logout() {
        clearToken();
        navigate("/signin", { replace: true });
    }

    return (
        <aside className={className}>
            <nav className="w-full space-y-2">
                <div className="mb-10 mt-8 text-orange-300 text-2xl font-bold hover:animate-pulse">Side Bar</div>
                {LINKS.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        className={({ isActive }) =>
                            `flex items-center space-x-3 px-4 py-3 rounded-lg cursor-pointer ${
                                isActive ? "bg-gray-200 font-bold" : "hover:bg-gray-100"
                            }`
                        }
                    >
                        <span className="text-xl">{link.icon}</span>
                        <span>{link.label}</span>
                    </NavLink>
                ))}
            </nav>
            <button
                type="button"
                onClick={logout}
                className="w-full mt-6 flex items-center space-x-3 px-4 py-3 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
            >
                <span className="text-xl">🚪</span>
                <span>Logout</span>
            </button>
        </aside>
    );
}

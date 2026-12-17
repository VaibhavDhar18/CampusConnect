import { useEffect, useState } from "react";
import { api } from "../api.js";
import { Sidebar } from "./Sidebar.jsx";
import { Link } from "react-router-dom";
import { SiteSearch } from "./SiteSearch.jsx";

// Layout for every section: the sidebar on the left; the top bar (logo, search, greeting) and the page on the right.
export function AppShell({ greeting, children }) {
    const [firstname, setFirstname] = useState("");

    useEffect(() => {
        let cancelled = false;
        api.get("/me")
            .then((res) => { if (!cancelled) setFirstname(res.data.firstname); })
            .catch(() => { /* a 401 is handled by api.js; anything else just leaves the name blank */ });
        return () => { cancelled = true; };
    }, []);

    return (
        <div className="min-h-screen bg-gray-100 flex">
            <Sidebar />
            <div className="flex-1 flex flex-col min-w-0">
                <header className="flex items-center gap-6 px-8 py-4 bg-white rounded-2xl shadow mb-8 mt-4 w-[95%] mx-auto">
                    <Link to="/dashboard" title="Go to Dashboard" className="shrink-0">
                        <img src="/images/logo.svg" alt="CampusConnect home" className="w-10 h-10" />
                    </Link>
                    <SiteSearch placeholder={`${greeting} Search pages...`} />
                    <div className="flex items-center space-x-6">
                        {firstname && <span className="font-semibold text-gray-700">Hi, {firstname}</span>}
                    </div>
                </header>
                <main className="flex-1 w-[95%] mx-auto pb-8">{children}</main>
            </div>
        </div>
    );
}

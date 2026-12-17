import { Link } from "react-router-dom";

// Top bar of the blog posts. Home opens the dashboard; Blog opens the dashboard's list of posts.
export function BlogNav({ colorClass }) {
    return (
        <nav className={`w-full ${colorClass} text-white flex space-x-8 px-8 py-2 font-medium rounded-b`}>
            <Link to="/dashboard" className="hover:underline">Home</Link>
            <Link to="/dashboard#blogs" className="hover:underline">Blog</Link>
            <a href="#" className="hover:underline">Subscribe</a>
        </nav>
    );
}

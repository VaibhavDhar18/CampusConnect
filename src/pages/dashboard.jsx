import React, { useEffect } from "react";
import blog1 from "/images/blog1.svg";
import blog2 from "/images/blog2.svg";
import { useLocation, useNavigate } from "react-router-dom";
import { AppShell } from "../components/AppShell.jsx";

export function Dashboard() {
    const navigate=useNavigate()
    const location = useLocation();

    // The blog pages' "Blog" link opens /dashboard#blogs: scroll to the list of posts.
    useEffect(() => {
        if (location.hash === "#blogs") document.getElementById("blogs")?.scrollIntoView({ behavior: "smooth" });
    }, [location.hash]);
    return (
        <AppShell greeting="Welcome!">
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <h2 id="blogs" className="text-lg font-semibold mb-4 scroll-mt-4">Blogs</h2>
            <div className="flex space-x-6">
                <BlogCard
                    image={blog1}
                    onClick={()=>navigate("/blogs")}
                    title="Want to improve your CGPA? Tips from the pros!"
                />
                <BlogCard
                    image={blog2}
                    onClick={()=>navigate("/blogs2")}
                    title="Why attending your classes is more important than ever!"
                />
            </div>
        </AppShell>
    );
}

function BlogCard({ image, title,onClick }) {
    return (
        <div className="bg-white rounded-xl shadow p-4 w-72 flex flex-col">
            <img
                src={image}
                alt={title}
                className="w-full h-40 object-cover rounded-lg mb-4"
            />
            <div className="font-semibold mb-2">{title}</div>
            <div className="flex justify-end">
                <span onClick={onClick} className="text-2xl text-gray-400 transition-transform duration-200 hover:scale-105 cursor-pointer">↗️</span>
            </div>
        </div>
    );
}

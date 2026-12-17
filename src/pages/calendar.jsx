import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { AppShell } from "../components/AppShell.jsx";

function TaskList({ tasks, onDelete }) {
    if (tasks.length === 0) return null;
    return (
        <ol className="ml-12 mt-1 list-decimal">
            {tasks.map((task) => (
                <li key={task._id} className="text-black text-sm">
                    {task.text}
                    <button
                        type="button"
                        onClick={() => onDelete(task._id)}
                        className="ml-2 text-gray-400 hover:text-red-600"
                        aria-label={`Delete task ${task.text}`}
                    >
                        ×
                    </button>
                </li>
            ))}
        </ol>
    );
}


const recentEvents = [
    { day: 1, weekday: "Monday", title: "Crytography AAT" },
    { day: 2, weekday: "Tuesday", title: "TFCS Quiz" },
    { day: 3, weekday: "Wednesday", title: "Maths AAT" },
    { day: 4, weekday: "Thursday", title: "UHV Submission" },
    { day: 5, weekday: "Friday", title: "PAPERS" },
    { day: 6, weekday: "Saturday", title: "Rotaract Event" },
    { day: 7, weekday: "Sunday", title: "" },
];

// Calendar weekday headers
const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Example calendar data: true = green, false = orange (for Sundays)
const september = [
    false, false, false, false, true, true, false,
    true, false, true, false, true, true, false,
    false, true, false, true, false, false, true,
    true, false, true, false, false, true, true, false
];
const october = [
    true, false, false, true, true, false, false,
    true, false, true, false, true, true, false,
    false, true, false, true, false, false, true,
    true, false, true, false, false, true, true, false
];

function CalendarGrid({ month, data }) {
    return (
        <div className="bg-white rounded-xl p-4 shadow w-72 mb-4">
            <div className="font-semibold mb-2">{month}</div>
            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-2 mb-2 text-xs font-bold text-center">
                {weekDays.map((d, i) => (
                    <div key={i} className={d === "Sun" ? "text-orange-500" : ""}>{d}</div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
                {data.map((isGreen, idx) => {
                    const dayNum = idx + 1;
                    const weekdayIdx = idx % 7;
                    const isSunday = weekdayIdx === 6;
                    return (
                        <div
                            key={idx}
                            className={`relative w-10 h-10 flex items-center justify-center rounded 
                                ${isSunday ? "bg-orange-400" : "bg-green-400"} 
                                text-white font-bold`}
                        >
                            {dayNum}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export function Calendar() {
    // Tasks are saved on the server, each tied to a day (1-7) of the "Recent" list.
    const [tasks, setTasks] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get("/tasks")
            .then((res) => setTasks(res.data))
            .catch((err) => setError(err.response?.data?.message || "Could not load tasks"));
    }, []);

    // Handler for Add Task button in recent section: POST /api/tasks
    async function handleAddTask(idx) {
        const text = prompt(`Add a task for ${recentEvents[idx].weekday}:`);
        if (!text || !text.trim()) return;
        setError("");
        try {
            const res = await api.post("/tasks", { day: recentEvents[idx].day, text });
            setTasks((list) => [...list, res.data]);
        } catch (err) {
            setError(err.response?.data?.message || "Could not save the task");
        }
    }

    async function handleDeleteTask(id) {
        setError("");
        try {
            await api.delete(`/tasks/${id}`);
            setTasks((list) => list.filter((task) => task._id !== id));
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete the task");
        }
    }
    return (
        <AppShell greeting="Great to see you!">
            <div className="flex items-center justify-between w-full mb-4">
                <h1 className="text-3xl font-bold">Calendar</h1>
                {/* Opens your class schedule (the Timetable page). */}
                <Link
                    to="/timetable"
                    className="bg-green-500 hover:bg-green-600 text-white font-semibold px-8 py-2 rounded-lg shadow ml-4">
                    Schedule
                </Link>
            </div>
            <div className="flex gap-8">
                <div>
                    <CalendarGrid month="September" data={september}/>
                    <CalendarGrid month="October" data={october}/>
                </div>
                <div className="bg-white rounded-xl shadow p-6 w-80">
                    <div className="text-xl font-bold mb-4">Recent</div>
                    {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
                    {recentEvents.map((event, idx) => (
                        <div key={idx} className="flex flex-col py-2 border-b last:border-b-0">
                            <div className="flex items-center">
                                <div className="w-8 text-2xl font-bold">{event.day}</div>
                                <div className="flex-1">
                                    <div className="text-xs text-gray-500">{event.weekday}</div>
                                    <div className="font-medium">{event.title}</div>
                                </div>
                                <button
                                    className="ml-2 bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs"
                                    onClick={() => handleAddTask(idx)}
                                >
                                    Add Task
                                </button>
                            </div>
                            {/* List of tasks below the event title */}
                            <TaskList
                                tasks={tasks.filter((task) => task.day === event.day)}
                                onDelete={handleDeleteTask}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </AppShell>
    );
}

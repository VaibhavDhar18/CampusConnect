import express from "express";
import cors from "cors";
import { makeRequireAuth } from "./middleware/auth.js";
import { makeMailer } from "./mailer.js";
import { authRoutes } from "./routes/auth.js";
import { lostFoundRoutes } from "./routes/lostFound.js";
import { tasksRoutes } from "./routes/tasks.js";
import { timetableRoutes } from "./routes/timetable.js";
import { contactsRoutes } from "./routes/contacts.js";
import { careerRoutes } from "./routes/career.js";

// Builds the Express app without starting it, so tests can call it directly.
export function createApp({ jwtSecret, clientOrigin, smtp = null, mailer = makeMailer(smtp) }) {
    const app = express();
    app.use(cors({ origin: clientOrigin }));
    app.use(express.json({ limit: "2mb" }));

    // Opening the server address in a browser shows this instead of "Cannot GET /".
    app.get("/", (req, res) => {
        res.json({ message: "CampusConnect API is running", app: clientOrigin });
    });

    // One login check, created once. Every feature route below is mounted behind it.
    const requireAuth = makeRequireAuth(jwtSecret);

    // Signup, signin and the two forgot-password routes are open; /api/me uses requireAuth inside the router.
    app.use("/api", authRoutes({ jwtSecret, requireAuth, mailer, clientOrigin }));

    app.use("/api/lost-found", requireAuth, lostFoundRoutes());
    app.use("/api/tasks", requireAuth, tasksRoutes());
    app.use("/api/timetable", requireAuth, timetableRoutes());
    app.use("/api/contacts", requireAuth, contactsRoutes());
    app.use("/api/opportunities", requireAuth, careerRoutes());

    app.use("/api", (req, res) => {
        res.status(404).json({ message: "Not found" });
    });

    // Every error becomes a JSON { message }. Details of unexpected errors stay in the server log.
    // eslint-disable-next-line no-unused-vars
    app.use((err, req, res, next) => {
        const status = err.status ?? err.statusCode ?? 500;
        if (status >= 500) console.error(err);
        res.status(status).json({ message: err.expose ? err.message : "Something went wrong" });
    });

    return app;
}

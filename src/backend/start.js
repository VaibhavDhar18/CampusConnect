import { connectDb } from "./db.js";
import { seedIfEmpty } from "./seed.js";
import { createApp } from "./app.js";
import { makeMailer } from "./mailer.js";

// Connects to MongoDB, adds sample data if the database is empty, and starts listening.
export async function startServer(config) {
    await connectDb(config.mongoUri);
    await seedIfEmpty();
    const mailer = makeMailer(config.smtp);
    const app = createApp({ ...config, mailer });
    return new Promise((resolve, reject) => {
        const server = app.listen(config.port, (err) => {
            if (err) return reject(err);
            console.log(`Server running on http://localhost:${config.port}`);
            console.log(`Password reset emails: ${mailer.describe()}`);
            // A wrong Gmail App Password shows up now instead of on the first "Forgot password".
            mailer.verify().catch((err) =>
                console.error(`Could not log in to the email server, so reset emails will fail: ${err.message}`)
            );
            resolve(server);
        });
    });
}

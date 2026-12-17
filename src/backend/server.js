// Entry point: `npm run server`. Settings come from src/backend/.env (see .env.example).
import { loadConfig } from "./config.js";
import { startServer } from "./start.js";

let config;
try {
    config = loadConfig();
} catch (err) {
    console.error(`Config error: ${err.message}`);
    process.exit(1);
}

try {
    await startServer(config);
} catch (err) {
    console.error(`Could not start the server: ${err.message}`);
    process.exit(1);
}

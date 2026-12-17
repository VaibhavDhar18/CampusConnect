// `npm run server:memory`: runs the API on a temporary in-memory MongoDB, so you can try the app without Atlas.
import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";
import { loadConfig } from "../src/backend/config.js";
import { startServer } from "../src/backend/start.js";

const mem = await MongoMemoryServer.create();
const config = loadConfig({
    ...process.env,
    MONGODB_URI: mem.getUri(),
    JWT_SECRET: process.env.JWT_SECRET ?? randomBytes(32).toString("hex"),
});

console.log("Using a temporary in-memory database — data is lost when you stop the server");
await startServer(config);

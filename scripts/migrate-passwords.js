// `npm run migrate:passwords`: run once on a database created before passwords were hashed.
import { loadConfig } from "../src/backend/config.js";
import { connectDb, disconnectDb } from "../src/backend/db.js";
import { hashPlaintextPasswords } from "../src/backend/migrations/hashPlaintextPasswords.js";

try {
    const config = loadConfig();
    await connectDb(config.mongoUri);
    const changed = await hashPlaintextPasswords();
    console.log(`Hashed ${changed} plain-text password(s).`);
    await disconnectDb();
} catch (err) {
    console.error(`Migration failed: ${err.message}`);
    process.exit(1);
}

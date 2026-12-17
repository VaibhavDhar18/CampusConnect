import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { hashPlaintextPasswords } from "../migrations/hashPlaintextPasswords.js";
import { startTestDb, clearDb, makeApp } from "./helpers.js";

let stopDb;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

// Accounts created before this change stored the password as plain text.
const oldAccount = { username: "old@campus.edu", password: "OldPass1", firstname: "Old", mobile: "9876543210" };

test("hashes plain-text passwords and leaves bcrypt hashes alone", async () => {
    const existingHash = await bcrypt.hash("NewPass1", 10);
    await User.create(oldAccount);
    await User.create({ ...oldAccount, username: "new@campus.edu", password: existingHash });

    assert.equal(await hashPlaintextPasswords(), 1);

    const migrated = await User.findOne({ username: "old@campus.edu" });
    assert.notEqual(migrated.password, "OldPass1");
    assert.ok(await bcrypt.compare("OldPass1", migrated.password));
    assert.equal((await User.findOne({ username: "new@campus.edu" })).password, existingHash);
});

test("running it twice changes nothing the second time", async () => {
    await User.create(oldAccount);
    await hashPlaintextPasswords();
    assert.equal(await hashPlaintextPasswords(), 0);
});

test("an old account can log in after the migration", async () => {
    await User.create(oldAccount);
    await hashPlaintextPasswords();
    const res = await request(app)
        .post("/api/signin")
        .send({ username: oldAccount.username, password: oldAccount.password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
});

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, clearDb, makeApp, signupAndLogin, auth } from "./helpers.js";

let stopDb;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

const get = (token) => auth(request(app).get("/api/timetable"), token);
const put = (token, entries) => auth(request(app).put("/api/timetable"), token).send({ entries });

test("requires a token", async () => {
    assert.equal((await request(app).get("/api/timetable")).status, 401);
});

test("a new user gets an empty timetable", async () => {
    const { token } = await signupAndLogin(app);
    const res = await get(token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { entries: [] });
});

test("saved entries come back", async () => {
    const { token } = await signupAndLogin(app);
    const entries = [{ day: "Mon", slot: 0, subject: "Maths" }];
    const saved = await put(token, entries);
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body, { entries });
    assert.deepEqual((await get(token)).body, { entries });
});

test("a second save replaces the first", async () => {
    const { token } = await signupAndLogin(app);
    await put(token, [{ day: "Mon", slot: 0, subject: "Maths" }]);
    await put(token, [{ day: "Wed", slot: 2, subject: "OS" }]);
    assert.deepEqual((await get(token)).body, { entries: [{ day: "Wed", slot: 2, subject: "OS" }] });
});

test("subjects are trimmed and blank ones dropped", async () => {
    const { token } = await signupAndLogin(app);
    const res = await put(token, [
        { day: "Mon", slot: 0, subject: "  Maths " },
        { day: "Tue", slot: 1, subject: "   " },
    ]);
    assert.deepEqual(res.body, { entries: [{ day: "Mon", slot: 0, subject: "Maths" }] });
});

test("invalid entries give 400", async () => {
    const { token } = await signupAndLogin(app);
    const bad = [
        [{ day: "Sun", slot: 0, subject: "Maths" }],
        [{ day: "Mon", slot: 6, subject: "Maths" }],
        [{ day: "Mon", slot: 1.5, subject: "Maths" }],
        [{ day: "Mon", slot: 0, subject: "x".repeat(41) }],
        [{ day: "Mon", slot: 0, subject: "A" }, { day: "Mon", slot: 0, subject: "B" }],
        Array.from({ length: 37 }, () => ({ day: "Mon", slot: 0, subject: "x" })),
    ];
    for (const entries of bad) {
        const res = await put(token, entries);
        assert.equal(res.status, 400, JSON.stringify(entries).slice(0, 80));
        assert.equal(typeof res.body.message, "string");
    }
});

test("each user has their own timetable", async () => {
    const a = await signupAndLogin(app);
    const b = await signupAndLogin(app, { username: "ravi@campus.edu" });
    await put(a.token, [{ day: "Mon", slot: 0, subject: "Maths" }]);
    assert.deepEqual((await get(b.token)).body, { entries: [] });
});

import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { seedIfEmpty } from "../seed.js";
import { startTestDb, clearDb, makeApp, signupAndLogin, auth } from "./helpers.js";

let stopDb;
let token;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => {
    await clearDb();
    await seedIfEmpty();
    ({ token } = await signupAndLogin(app));
});

const search = (q) => auth(request(app).get("/api/contacts"), token).query(q === undefined ? {} : { q });

test("requires a token", async () => {
    assert.equal((await request(app).get("/api/contacts")).status, 401);
});

test("lists all seeded contacts sorted by name", async () => {
    const res = await search();
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 10);
    const names = res.body.map((c) => c.name);
    assert.deepEqual(names, [...names].sort());
    for (const field of ["name", "role", "department", "email", "phone", "office"]) {
        assert.equal(typeof res.body[0][field], "string", field);
    }
});

test("search matches department, ignoring case", async () => {
    const res = await search("math");
    assert.equal(res.body.length, 2);
    assert.ok(res.body.every((c) => c.department === "Mathematics"));
});

test("search matches role", async () => {
    const res = await search("counsellor");
    assert.deepEqual(res.body.map((c) => c.role), ["Counsellor"]);
});

test("regex characters are searched literally", async () => {
    for (const q of ["(", ".*", "[", "\\"]) {
        const res = await search(q);
        assert.equal(res.status, 200, q);
        assert.deepEqual(res.body, [], q);
    }
});

test("a blank search lists everyone", async () => {
    assert.equal((await search("   ")).body.length, 10);
});

test("a search over 50 characters gives 400", async () => {
    assert.equal((await search("x".repeat(51))).status, 400);
});

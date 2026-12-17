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

const list = (query = {}, as = token) => auth(request(app).get("/api/opportunities"), as).query(query);
const save = (id, as = token) => auth(request(app).put(`/api/opportunities/${id}/save`), as);
const unsave = (id, as = token) => auth(request(app).delete(`/api/opportunities/${id}/save`), as);

test("requires a token", async () => {
    assert.equal((await request(app).get("/api/opportunities")).status, 401);
});

test("lists all 8 listings, earliest deadline first, none saved", async () => {
    const res = await list();
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 8);
    assert.ok(res.body.every((o) => o.saved === false));
    const deadlines = res.body.map((o) => new Date(o.deadline).getTime());
    assert.deepEqual(deadlines, [...deadlines].sort((a, b) => a - b));
});

test("filters by category", async () => {
    const res = await list({ category: "Internship" });
    assert.equal(res.body.length, 4);
    assert.ok(res.body.every((o) => o.category === "Internship"));
});

test("an unknown category gives 400", async () => {
    assert.equal((await list({ category: "Bogus" })).status, 400);
});

test("save, list saved, then unsave", async () => {
    const [first] = (await list()).body;
    assert.equal((await save(first._id)).status, 204);
    assert.equal((await save(first._id)).status, 204, "saving twice is harmless");

    const saved = await list({ saved: "1" });
    assert.deepEqual(saved.body.map((o) => o._id), [first._id]);
    assert.equal(saved.body[0].saved, true);

    assert.equal((await unsave(first._id)).status, 204);
    assert.deepEqual((await list({ saved: "1" })).body, []);
});

test("saved listings are per user", async () => {
    const other = await signupAndLogin(app, { username: "ravi@campus.edu" });
    const [first] = (await list()).body;
    await save(first._id);
    assert.deepEqual((await list({ saved: "1" }, other.token)).body, []);
});

test("saving a malformed or unknown id gives 404", async () => {
    for (const id of ["not-an-id", "64b7f0c2a1b2c3d4e5f60718"]) {
        const res = await save(id);
        assert.equal(res.status, 404, id);
        assert.equal(res.body.message, "Opportunity not found");
    }
});

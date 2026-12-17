import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, clearDb, makeApp, signupAndLogin, auth } from "./helpers.js";

let stopDb;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

const add = (token, body) => auth(request(app).post("/api/tasks"), token).send(body);
const list = (token) => auth(request(app).get("/api/tasks"), token);

test("requires a token", async () => {
    assert.equal((await request(app).get("/api/tasks")).status, 401);
});

test("create then list returns the task", async () => {
    const { token } = await signupAndLogin(app);
    const created = await add(token, { day: 2, text: "Revise automata" });
    assert.equal(created.status, 201);
    assert.equal(created.body.day, 2);
    assert.equal(created.body.text, "Revise automata");

    const res = await list(token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map(({ day, text }) => ({ day, text })), [{ day: 2, text: "Revise automata" }]);
    assert.ok(res.body[0]._id);
});

test("each user only sees their own tasks", async () => {
    const a = await signupAndLogin(app);
    const b = await signupAndLogin(app, { username: "ravi@campus.edu" });
    await add(a.token, { day: 1, text: "A's task" });
    assert.deepEqual((await list(b.token)).body, []);
});

test("another user's task cannot be deleted", async () => {
    const a = await signupAndLogin(app);
    const b = await signupAndLogin(app, { username: "ravi@campus.edu" });
    const created = await add(a.token, { day: 1, text: "A's task" });
    const res = await auth(request(app).delete(`/api/tasks/${created.body._id}`), b.token);
    assert.equal(res.status, 404);
    assert.equal(res.body.message, "Task not found");
    assert.equal((await list(a.token)).body.length, 1);
});

test("owner can delete a task", async () => {
    const { token } = await signupAndLogin(app);
    const created = await add(token, { day: 1, text: "Done soon" });
    const res = await auth(request(app).delete(`/api/tasks/${created.body._id}`), token);
    assert.equal(res.status, 204);
    assert.deepEqual((await list(token)).body, []);
});

test("malformed id gives 404", async () => {
    const { token } = await signupAndLogin(app);
    const res = await auth(request(app).delete("/api/tasks/not-an-id"), token);
    assert.equal(res.status, 404);
});

test("day outside 1-7 gives 400", async () => {
    const { token } = await signupAndLogin(app);
    for (const day of [0, 8, 2.5, "3"]) {
        assert.equal((await add(token, { day, text: "x" })).status, 400, `day ${day}`);
    }
});

test("empty or too long text gives 400", async () => {
    const { token } = await signupAndLogin(app);
    assert.equal((await add(token, { day: 1, text: "   " })).status, 400);
    assert.equal((await add(token, { day: 1, text: "x".repeat(201) })).status, 400);
});

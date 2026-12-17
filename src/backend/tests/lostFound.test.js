import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { startTestDb, clearDb, makeApp, signupAndLogin, auth } from "./helpers.js";

let stopDb;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

const post = (token, body) => auth(request(app).post("/api/lost-found"), token).send(body);
const list = (token) => auth(request(app).get("/api/lost-found"), token);
const remove = (token, id) => auth(request(app).delete(`/api/lost-found/${id}`), token);

const secondUser = { username: "ravi@campus.edu", firstname: "Ravi" };

test("requires a token", async () => {
    const res = await request(app).get("/api/lost-found");
    assert.equal(res.status, 401);
});

test("create then list shows the post with author name and mine", async () => {
    const { token } = await signupAndLogin(app);
    const created = await post(token, { section: "found", message: "Blue bottle near the library" });
    assert.equal(created.status, 201);
    assert.equal(created.body.mine, true);

    const res = await list(token);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].authorName, "Asha");
    assert.equal(res.body[0].mine, true);
    assert.equal(res.body[0].section, "found");
    assert.equal(res.body[0].avatar, "/images/salman.svg");
    assert.equal(res.body[0].author, undefined, "the author's id is not sent to the browser");
});

test("lost posts get the lost avatar and keep their photo", async () => {
    const { token } = await signupAndLogin(app);
    const image = "data:image/png;base64,iVBORw0KGgo=";
    const created = await post(token, { section: "lost", message: "Black umbrella", image });
    assert.equal(created.body.avatar, "/images/wolf.svg");
    assert.equal(created.body.image, image);
});

test("posts are listed oldest first", async () => {
    const { token } = await signupAndLogin(app);
    await post(token, { section: "lost", message: "first" });
    await post(token, { section: "lost", message: "second" });
    const res = await list(token);
    assert.deepEqual(res.body.map((p) => p.message), ["first", "second"]);
});

test("another user sees mine:false and cannot delete (403)", async () => {
    const owner = await signupAndLogin(app);
    const other = await signupAndLogin(app, secondUser);
    const created = await post(owner.token, { section: "lost", message: "Calculator" });

    const seen = await list(other.token);
    assert.equal(seen.body[0].mine, false);

    const res = await remove(other.token, created.body._id);
    assert.equal(res.status, 403);
    assert.equal(res.body.message, "You can only delete your own posts");
    assert.equal((await list(owner.token)).body.length, 1);
});

test("owner can delete (204) and it is gone", async () => {
    const { token } = await signupAndLogin(app);
    const created = await post(token, { section: "lost", message: "Calculator" });
    const res = await remove(token, created.body._id);
    assert.equal(res.status, 204);
    assert.equal((await list(token)).body.length, 0);
});

test("malformed id gives 404 JSON", async () => {
    const { token } = await signupAndLogin(app);
    const res = await remove(token, "not-an-id");
    assert.equal(res.status, 404);
    assert.equal(res.body.message, "Post not found");
});

test("unknown id gives 404", async () => {
    const { token } = await signupAndLogin(app);
    const res = await remove(token, "64b7f0c2a1b2c3d4e5f60718");
    assert.equal(res.status, 404);
});

test("rejects non-image data and oversized photos", async () => {
    const { token } = await signupAndLogin(app);
    const notImage = await post(token, { section: "lost", message: "x", image: "javascript:alert(1)" });
    const tooBig = await post(token, {
        section: "lost",
        message: "x",
        image: "data:image/png;base64," + "A".repeat(1_500_000),
    });
    for (const res of [notImage, tooBig]) {
        assert.equal(res.status, 400);
        assert.equal(res.body.message, "Photo must be an image under 1 MB");
    }
});

test("whitespace message gives 400", async () => {
    const { token } = await signupAndLogin(app);
    const res = await post(token, { section: "lost", message: "   " });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Message is required");
});

test("invalid section gives 400", async () => {
    const { token } = await signupAndLogin(app);
    const res = await post(token, { section: "stolen", message: "Bike" });
    assert.equal(res.status, 400);
});

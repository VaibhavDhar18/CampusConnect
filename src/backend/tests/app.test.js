import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { makeApp } from "./helpers.js";

test("unknown api route returns JSON 404", async () => {
    const res = await request(makeApp()).get("/api/nope");
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { message: "Not found" });
});

test("broken JSON body returns a JSON 400, not an HTML page", async () => {
    const res = await request(makeApp())
        .post("/api/nope")
        .set("Content-Type", "application/json")
        .send("{not json");
    assert.equal(res.status, 400);
    assert.equal(typeof res.body.message, "string");
});

test("the server root says the API is running and where the app is", async () => {
    const res = await request(makeApp()).get("/");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        message: "CampusConnect API is running",
        app: "http://localhost:5173",
    });
});

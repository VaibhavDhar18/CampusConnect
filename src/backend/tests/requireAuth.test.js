import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";
import { makeApp, auth } from "./helpers.js";

// requireAuth answers before any route runs, so no database is needed here.
const app = makeApp();
const forged = jwt.sign({ userId: "64b7f0c2a1b2c3d4e5f60718" }, "another-secret-".padEnd(64, "y"));

const FEATURE_ROUTES = [
    ["get", "/api/lost-found"],
    ["post", "/api/lost-found"],
    ["delete", "/api/lost-found/64b7f0c2a1b2c3d4e5f60718"],
    ["get", "/api/tasks"],
    ["post", "/api/tasks"],
    ["delete", "/api/tasks/64b7f0c2a1b2c3d4e5f60718"],
    ["get", "/api/timetable"],
    ["put", "/api/timetable"],
    ["get", "/api/contacts"],
    ["get", "/api/opportunities"],
    ["put", "/api/opportunities/64b7f0c2a1b2c3d4e5f60718/save"],
    ["delete", "/api/opportunities/64b7f0c2a1b2c3d4e5f60718/save"],
];

for (const [method, path] of FEATURE_ROUTES) {
    test(`${method.toUpperCase()} ${path} needs a token`, async () => {
        const res = await request(app)[method](path);
        assert.equal(res.status, 401);
        assert.deepEqual(res.body, { message: "Please log in" });
    });

    test(`${method.toUpperCase()} ${path} rejects a token signed with another secret`, async () => {
        const res = await auth(request(app)[method](path), forged);
        assert.equal(res.status, 401);
    });
}

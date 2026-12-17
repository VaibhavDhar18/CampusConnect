import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { TEST_SECRET, VALID_USER, startTestDb, clearDb, makeApp, signupAndLogin, auth } from "./helpers.js";

let stopDb;
const app = makeApp();

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

test("signup stores a bcrypt hash, not the password", async () => {
    await signupAndLogin(app);
    const user = await User.findOne({ username: VALID_USER.username });
    assert.notEqual(user.password, VALID_USER.password);
    assert.ok(await bcrypt.compare(VALID_USER.password, user.password));
});

test("signup returns 201 with a token and the success message", async () => {
    const res = await request(app).post("/api/signup").send(VALID_USER);
    assert.equal(res.status, 201);
    assert.equal(res.body.message, "User created successfully");
    assert.ok(res.body.token);
});

test("signup ignores extra fields", async () => {
    await request(app)
        .post("/api/signup")
        .send({ ...VALID_USER, savedOpportunities: ["x"], isAdmin: true });
    const user = await User.findOne({ username: VALID_USER.username }).lean();
    assert.deepEqual(user.savedOpportunities, []);
    assert.equal(user.isAdmin, undefined);
});

test("signup rejects a weak password with 400", async () => {
    const res = await request(app).post("/api/signup").send({ ...VALID_USER, password: "password" });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Password/);
});

test("duplicate email gives 409", async () => {
    await request(app).post("/api/signup").send(VALID_USER);
    const res = await request(app).post("/api/signup").send(VALID_USER);
    assert.equal(res.status, 409);
    assert.equal(res.body.message, "Email already taken");
});

test("email is case-insensitive", async () => {
    await request(app).post("/api/signup").send({ ...VALID_USER, username: " Test@Example.com " });
    const res = await request(app)
        .post("/api/signin")
        .send({ username: "test@example.com", password: VALID_USER.password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
});

test("wrong password and unknown email give the same 401", async () => {
    await request(app).post("/api/signup").send(VALID_USER);
    const wrongPassword = await request(app)
        .post("/api/signin")
        .send({ username: VALID_USER.username, password: "Wrong1234" });
    const unknownEmail = await request(app)
        .post("/api/signin")
        .send({ username: "nobody@campus.edu", password: VALID_USER.password });
    for (const res of [wrongPassword, unknownEmail]) {
        assert.equal(res.status, 401);
        assert.deepEqual(res.body, { message: "Invalid email or password" });
    }
});

test("signin with a non-email or empty password gives 400", async () => {
    const notEmail = await request(app).post("/api/signin").send({ username: "abc", password: "x" });
    const emptyPassword = await request(app)
        .post("/api/signin")
        .send({ username: VALID_USER.username, password: "" });
    for (const res of [notEmail, emptyPassword]) {
        assert.equal(res.status, 400);
        assert.equal(res.body.message, "Please enter a valid email and password");
    }
});

test("token expires in one day", async () => {
    const { token } = await signupAndLogin(app);
    const { iat, exp } = jwt.decode(token);
    assert.equal(exp - iat, 86400);
});

test("/api/me requires a token", async () => {
    const res = await request(app).get("/api/me");
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, { message: "Please log in" });
});

test("/api/me rejects a token signed with another secret", async () => {
    const forged = jwt.sign({ userId: "x" }, "another-secret-".padEnd(64, "y"));
    const res = await auth(request(app).get("/api/me"), forged);
    assert.equal(res.status, 401);
});

test("/api/me rejects an expired token", async () => {
    const expired = jwt.sign({ userId: "x" }, TEST_SECRET, { expiresIn: -10 });
    const res = await auth(request(app).get("/api/me"), expired);
    assert.equal(res.status, 401);
});

test("/api/me returns the logged-in user", async () => {
    const { token } = await signupAndLogin(app);
    const res = await auth(request(app).get("/api/me"), token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { firstname: "Asha", username: "student@campus.edu" });
});

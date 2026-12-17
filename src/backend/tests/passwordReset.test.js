import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { User } from "../models/User.js";
import { VALID_USER, startTestDb, clearDb, makeApp, makeFakeMailer, signupAndLogin, auth } from "./helpers.js";

const GENERIC = { message: "If that email has an account, we've sent a reset link to it." };
const NEW_PASSWORD = "NewPassw0rd";

let stopDb;
before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

// A fresh app each time, so every test gets its own email outbox and request limit.
function setup(mailerOptions) {
    const mailer = makeFakeMailer(mailerOptions);
    return { app: makeApp({ mailer }), mailer };
}

const forgot = (app, username) => request(app).post("/api/forgot-password").send({ username });
const reset = (app, token, password = NEW_PASSWORD) =>
    request(app).post("/api/reset-password").send({ token, password });
const tokenFrom = (mail) => new URL(mail.link).searchParams.get("token");

test("forgot-password for an unknown email gives the generic reply and sends nothing", async () => {
    const { app, mailer } = setup();
    const res = await forgot(app, "nobody@campus.edu");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, GENERIC);
    assert.equal(mailer.sent.length, 0);
});

test("forgot-password for a real account gives the same reply and emails a reset link", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    const res = await forgot(app, "  Student@Campus.EDU ");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, GENERIC);
    assert.equal(mailer.sent.length, 1);
    const mail = mailer.sent[0];
    assert.equal(mail.to, VALID_USER.username);
    assert.equal(mail.firstname, VALID_USER.firstname);
    assert.match(mail.link, /^http:\/\/localhost:5173\/reset-password\?token=[0-9a-f]{64}$/);
});

test("only a hash of the reset token is stored, with a 15-minute expiry", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    const before = Date.now();
    await forgot(app, VALID_USER.username);
    const user = await User.findOne({ username: VALID_USER.username }).lean();
    const token = tokenFrom(mailer.sent[0]);
    assert.ok(user.passwordResetHash);
    assert.notEqual(user.passwordResetHash, token);
    assert.ok(!user.passwordResetHash.includes(token));
    const minutes = (user.passwordResetExpires.getTime() - before) / 60000;
    assert.ok(minutes > 14.9 && minutes <= 15.1, `expiry was ${minutes} minutes away`);
});

test("forgot-password rejects a badly formed email with 400", async () => {
    const { app } = setup();
    const res = await forgot(app, "not-an-email");
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Please enter a valid email");
});

test("a failed email still gives the generic reply", async () => {
    const { app } = setup({ fail: true });
    await signupAndLogin(app);
    const originalError = console.error;
    console.error = () => {}; // the failure is logged on purpose; keep test output clean
    try {
        const res = await forgot(app, VALID_USER.username);
        assert.equal(res.status, 200);
        assert.deepEqual(res.body, GENERIC);
    } finally {
        console.error = originalError;
    }
});

test("reset-password sets the new password: the old one stops working, the new one works", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    await forgot(app, VALID_USER.username);

    const res = await reset(app, tokenFrom(mailer.sent[0]));
    assert.equal(res.status, 200);
    assert.equal(res.body.message, "Password updated. You can log in now.");

    const oldLogin = await request(app).post("/api/signin").send({ username: VALID_USER.username, password: VALID_USER.password });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request(app).post("/api/signin").send({ username: VALID_USER.username, password: NEW_PASSWORD });
    assert.equal(newLogin.status, 200);

    const user = await User.findOne({ username: VALID_USER.username }).lean();
    assert.notEqual(user.password, NEW_PASSWORD); // stored as a bcrypt hash
    assert.equal(user.passwordResetHash, undefined);
    assert.equal(user.passwordResetExpires, undefined);
});

test("a reset link works only once", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    await forgot(app, VALID_USER.username);
    const token = tokenFrom(mailer.sent[0]);
    assert.equal((await reset(app, token)).status, 200);
    const again = await reset(app, token, "Another1Pass");
    assert.equal(again.status, 400);
    assert.equal(again.body.message, "This reset link is invalid or has expired");
});

test("an expired reset link is refused", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    await forgot(app, VALID_USER.username);
    await User.updateOne({ username: VALID_USER.username }, { passwordResetExpires: new Date(Date.now() - 1000) });
    const res = await reset(app, tokenFrom(mailer.sent[0]));
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "This reset link is invalid or has expired");
});

test("a made-up or malformed token is refused", async () => {
    const { app } = setup();
    await signupAndLogin(app);
    assert.equal((await reset(app, "a".repeat(64))).status, 400);
    assert.equal((await reset(app, "not-a-token")).status, 400);
    assert.equal((await reset(app, undefined)).status, 400);
});

test("only the newest reset link works", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    await forgot(app, VALID_USER.username);
    await forgot(app, VALID_USER.username);
    const [first, second] = mailer.sent.map(tokenFrom);
    assert.equal((await reset(app, first)).status, 400);
    assert.equal((await reset(app, second)).status, 200);
});

test("reset-password applies the signup password rules and keeps the link usable", async () => {
    const { app, mailer } = setup();
    await signupAndLogin(app);
    await forgot(app, VALID_USER.username);
    const token = tokenFrom(mailer.sent[0]);
    const weak = await reset(app, token, "password");
    assert.equal(weak.status, 400);
    assert.match(weak.body.message, /at least one lowercase, uppercase and number/);
    assert.equal((await reset(app, token)).status, 200);
});

test("after a reset, login tokens from before the reset stop working", async () => {
    const { app, mailer } = setup();
    const { token: oldToken } = await signupAndLogin(app);
    assert.equal((await auth(request(app).get("/api/me"), oldToken)).status, 200);

    // JWT times are in whole seconds, so wait for the next second before resetting.
    await new Promise((r) => setTimeout(r, 1100));
    await forgot(app, VALID_USER.username);
    await reset(app, tokenFrom(mailer.sent[0]));

    const meOld = await auth(request(app).get("/api/me"), oldToken);
    assert.equal(meOld.status, 401);
    const tasksOld = await auth(request(app).get("/api/tasks"), oldToken);
    assert.equal(tasksOld.status, 401);

    const login = await request(app).post("/api/signin").send({ username: VALID_USER.username, password: NEW_PASSWORD });
    const meNew = await auth(request(app).get("/api/me"), login.body.token);
    assert.equal(meNew.status, 200);
});

test("a login token for a deleted account is refused", async () => {
    const { app } = setup();
    const { token } = await signupAndLogin(app);
    await User.deleteMany({});
    const res = await auth(request(app).get("/api/tasks"), token);
    assert.equal(res.status, 401);
});

test("forgot-password allows 5 requests per 15 minutes from one address, then 429", async () => {
    const { app } = setup();
    for (let i = 0; i < 5; i++) {
        assert.equal((await forgot(app, "nobody@campus.edu")).status, 200);
    }
    const res = await forgot(app, "nobody@campus.edu");
    assert.equal(res.status, 429);
    assert.equal(res.body.message, "Too many reset requests. Please try again in 15 minutes.");
});

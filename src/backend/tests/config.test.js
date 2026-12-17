import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../config.js";

const goodSecret = "x".repeat(32);

test("loadConfig rejects a missing MONGODB_URI", () => {
    assert.throws(() => loadConfig({ JWT_SECRET: goodSecret }), /MONGODB_URI/);
});

test("loadConfig rejects a missing JWT_SECRET", () => {
    assert.throws(() => loadConfig({ MONGODB_URI: "mongodb://x" }), /JWT_SECRET/);
});

test("loadConfig rejects the old 1234 secret", () => {
    assert.throws(() => loadConfig({ MONGODB_URI: "mongodb://x", JWT_SECRET: "1234" }), /JWT_SECRET/);
});

test("loadConfig applies defaults", () => {
    assert.deepEqual(loadConfig({ MONGODB_URI: "mongodb://x", JWT_SECRET: goodSecret }), {
        mongoUri: "mongodb://x",
        jwtSecret: goodSecret,
        port: 3001,
        clientOrigin: "http://localhost:5173",
        smtp: null,
    });
});

test("loadConfig reads PORT and CLIENT_ORIGIN", () => {
    const config = loadConfig({
        MONGODB_URI: "mongodb://x",
        JWT_SECRET: goodSecret,
        PORT: "4000",
        CLIENT_ORIGIN: "http://localhost:3000",
    });
    assert.equal(config.port, 4000);
    assert.equal(config.clientOrigin, "http://localhost:3000");
});

test("loadConfig reads Gmail settings and removes the spaces Google shows in App Passwords", () => {
    const config = loadConfig({
        MONGODB_URI: "mongodb://x",
        JWT_SECRET: goodSecret,
        SMTP_USER: "campusconnect.app@gmail.com",
        SMTP_PASS: "abcd efgh ijkl mnop",
    });
    assert.deepEqual(config.smtp, {
        host: "smtp.gmail.com",
        port: 465,
        user: "campusconnect.app@gmail.com",
        pass: "abcdefghijklmnop",
        from: "CampusConnect <campusconnect.app@gmail.com>",
    });
});

test("loadConfig reads SMTP_HOST, SMTP_PORT and MAIL_FROM", () => {
    const config = loadConfig({
        MONGODB_URI: "mongodb://x",
        JWT_SECRET: goodSecret,
        SMTP_USER: "me@example.com",
        SMTP_PASS: "secret",
        SMTP_HOST: "smtp-relay.brevo.com",
        SMTP_PORT: "587",
        MAIL_FROM: "Campus <me@example.com>",
    });
    assert.equal(config.smtp.host, "smtp-relay.brevo.com");
    assert.equal(config.smtp.port, 587);
    assert.equal(config.smtp.from, "Campus <me@example.com>");
});

test("loadConfig refuses only one of SMTP_USER and SMTP_PASS", () => {
    const base = { MONGODB_URI: "mongodb://x", JWT_SECRET: goodSecret };
    assert.throws(() => loadConfig({ ...base, SMTP_USER: "me@gmail.com" }), /SMTP_USER and SMTP_PASS/);
    assert.throws(() => loadConfig({ ...base, SMTP_PASS: "abcd" }), /SMTP_USER and SMTP_PASS/);
});

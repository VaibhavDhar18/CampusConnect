import { test } from "node:test";
import assert from "node:assert/strict";
import { makeMailer } from "../mailer.js";

const LINK = "http://localhost:5173/reset-password?token=" + "a".repeat(64);
const SMTP = { host: "smtp.gmail.com", port: 465, user: "me@gmail.com", pass: "x", from: "CampusConnect <me@gmail.com>" };

test("without email settings, the reset link is printed in the server terminal", async () => {
    const lines = [];
    const originalLog = console.log;
    console.log = (...args) => lines.push(args.join(" "));
    try {
        await makeMailer(null).sendPasswordReset({ to: "asha@campus.edu", firstname: "Asha", link: LINK });
    } finally {
        console.log = originalLog;
    }
    const output = lines.join("\n");
    assert.match(output, /asha@campus\.edu/);
    assert.ok(output.includes(LINK));
});

test("with email settings, a reset email is sent through the SMTP transport", async () => {
    const sent = [];
    const transport = { sendMail: async (message) => { sent.push(message); } };
    await makeMailer(SMTP, { transport }).sendPasswordReset({ to: "asha@campus.edu", firstname: "Asha", link: LINK });
    assert.equal(sent.length, 1);
    const [mail] = sent;
    assert.equal(mail.from, SMTP.from);
    assert.equal(mail.to, "asha@campus.edu");
    assert.equal(mail.subject, "Reset your CampusConnect password");
    assert.ok(mail.text.includes(LINK));
    assert.ok(mail.html.includes(LINK));
    assert.match(mail.text, /15 minutes/);
});

test("the name in the email is escaped, so it can't inject HTML", async () => {
    const sent = [];
    const transport = { sendMail: async (message) => { sent.push(message); } };
    await makeMailer(SMTP, { transport }).sendPasswordReset({
        to: "x@campus.edu",
        firstname: '<a href="http://evil.test">click</a>',
        link: LINK,
    });
    assert.ok(!sent[0].html.includes('<a href="http://evil.test">'));
    assert.ok(sent[0].html.includes("&lt;a href=&quot;http://evil.test&quot;&gt;"));
});

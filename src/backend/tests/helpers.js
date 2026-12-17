import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../app.js";
import { connectDb, disconnectDb } from "../db.js";

export const TEST_SECRET = "test-secret-".padEnd(64, "x");

export const VALID_USER = {
    username: "student@campus.edu",
    password: "Passw0rd",
    firstname: "Asha",
    mobile: "9876543210",
};

// Starts a throwaway in-memory MongoDB and connects Mongoose to it. Returns a stop function.
export async function startTestDb() {
    const mem = await MongoMemoryServer.create();
    await connectDb(mem.getUri());
    return async () => {
        await disconnectDb();
        await mem.stop();
    };
}

export async function clearDb() {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
}

export function makeApp(options = {}) {
    return createApp({
        jwtSecret: TEST_SECRET,
        clientOrigin: "http://localhost:5173",
        mailer: makeFakeMailer(),
        ...options,
    });
}

// Stands in for the real email sender: remembers each email instead of sending it.
export function makeFakeMailer({ fail = false } = {}) {
    const sent = [];
    return {
        sent,
        async sendPasswordReset(email) {
            if (fail) throw new Error("SMTP is down");
            sent.push(email);
        },
    };
}

export async function signupAndLogin(app, overrides = {}) {
    const user = { ...VALID_USER, ...overrides };
    const signup = await request(app).post("/api/signup").send(user);
    if (signup.status !== 201) {
        throw new Error(`signup failed: ${signup.status} ${JSON.stringify(signup.body)}`);
    }
    const signin = await request(app)
        .post("/api/signin")
        .send({ username: user.username, password: user.password });
    if (signin.status !== 200) {
        throw new Error(`signin failed: ${signin.status} ${JSON.stringify(signin.body)}`);
    }
    const token = signin.body.token;
    return { token, userId: jwt.decode(token).userId };
}

export function auth(req, token) {
    return req.set("Authorization", `Bearer ${token}`);
}

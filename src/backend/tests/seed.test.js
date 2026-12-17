import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { seedIfEmpty } from "../seed.js";
import { Contact } from "../models/Contact.js";
import { Opportunity } from "../models/Opportunity.js";
import { LostItem } from "../models/LostItem.js";
import { startTestDb, clearDb } from "./helpers.js";

let stopDb;

before(async () => { stopDb = await startTestDb(); });
after(async () => { await stopDb(); });
beforeEach(async () => { await clearDb(); });

test("seeding twice does not duplicate anything", async () => {
    await seedIfEmpty();
    await seedIfEmpty();
    assert.equal(await Contact.countDocuments(), 10);
    assert.equal(await Opportunity.countDocuments(), 8);
    assert.equal(await LostItem.countDocuments(), 5);
});

test("a collection that already has data is left alone", async () => {
    await Contact.create({ name: "Someone Real" });
    await seedIfEmpty();
    assert.equal(await Contact.countDocuments(), 1);
    assert.equal(await Opportunity.countDocuments(), 8);
});

test("sample Lost & Found posts match the original page", async () => {
    await seedIfEmpty();
    const lost = await LostItem.find({ section: "lost" }).sort({ _id: 1 }).lean();
    const found = await LostItem.find({ section: "found" }).sort({ _id: 1 }).lean();
    assert.deepEqual(lost.map((p) => p.authorName), ["Wolf Gupta", "Shahrukh Khan"]);
    assert.deepEqual(found.map((p) => p.authorName), ["Salman Khan", "Archie Patel", "Rohit"]);
    assert.ok([...lost, ...found].every((p) => p.author === null));
});

test("sample posts use a made-up phone number", async () => {
    await seedIfEmpty();
    const posts = await LostItem.find().lean();
    for (const post of posts) {
        assert.ok(!post.message.includes("9546437388"), post.authorName);
        assert.match(post.message, /\+91 00000 00000/, post.authorName);
    }
});

const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { test } = require("node:test");
const mongoose = require("mongoose");
const { createApp } = require("../app.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const User = require("../models/user.js");

function client(origin) {
    let cookie;
    return async (path, body) => {
        const response = await fetch(origin + path, {
            method: body === undefined ? "GET" : "POST",
            headers: cookie ? { Cookie: cookie } : {},
            body,
            redirect: "manual",
        });
        const updated = response.headers.get("set-cookie");
        if (updated) cookie = updated.split(";")[0];
        return { status: response.status, location: response.headers.get("location"),
            html: await response.text() };
    };
}

test("WanderLust HTTP routes and MongoDB persistence", async t => {
    const uri = process.env.WANDERLUST_TEST_MONGO_URI;
    if (uri) {
        await mongoose.connect(uri, {
            dbName: `wanderlust_test_${randomUUID()}`,
            serverSelectionTimeoutMS: 5000,
        });
        t.after(async () => {
            try { await mongoose.connection.dropDatabase(); }
            finally { await mongoose.disconnect(); }
        });
        await User.init();
    }
    const server = createApp().listen(0, "127.0.0.1");
    t.after(() => server.close());
    await once(server, "listening");
    const origin = `http://127.0.0.1:${server.address().port}`;
    const owner = client(origin);
    const visitor = client(origin);
    const form = values => new URLSearchParams(values);

    await t.test("health, not-found, flash, and missing request body", async () => {
        assert.equal((await visitor("/health")).status, uri ? 200 : 503);
        assert.equal((await visitor("/listings/invalid")).status, 404);
        assert.equal((await visitor("/listings/new")).location, "/login");
        assert.match((await visitor("/login")).html, /Log in to continue/);
        assert.doesNotMatch((await visitor("/login")).html, /Log in to continue/);
        assert.equal((await visitor("/signup", "")).status, 400);
    });

    await t.test("signup, listing CRUD, search, review permissions, and login", {
        skip: !uri && "Set WANDERLUST_TEST_MONGO_URI to run MongoDB integration checks",
    }, async () => {
        const signup = username => form({ username, email: `${username}@example.com`, password: "project-test-password" });
        assert.equal((await owner("/signup", signup("host"))).status, 303);
        const listing = category => {
            const body = new FormData();
            for (const [key, value] of Object.entries({
                title: "Lake [View]", description: "A quiet stay", price: "700", category,
                location: "Pune", country: "India",
            })) body.set(`listing[${key}]`, value);
            return body;
        };
        assert.equal((await owner("/listings", listing("Rooms"))).status, 303);
        const saved = await Listing.findOne().orFail();
        const path = `/listings/${saved.id}`;
        assert.match((await owner("/listings?q=%5BView%5D&category=Rooms")).html, /Lake \[View\]/);
        assert.doesNotMatch((await owner("/listings?category=Camping")).html, /Lake \[View\]/);
        assert.match((await owner(path)).html, /Hosted by host/);
        assert.match((await owner(path + "/edit")).html, /Lake \[View\]/);
        assert.equal((await owner(path + "?_method=PUT", listing(""))).status, 303);
        assert.equal((await Listing.findById(saved.id)).category, undefined);

        assert.equal((await visitor("/signup", signup("guest"))).status, 303);
        assert.equal((await visitor(path + "?_method=DELETE", form({}))).status, 403);
        const review = form({ "review[rating]": "5", "review[comment]": "Great stay" });
        assert.equal((await visitor(path + "/reviews", review)).status, 303);
        assert.match((await visitor(path)).html, /Great stay/);
        const savedReview = await Review.findOne().orFail();
        const remove = `${path}/reviews/${savedReview.id}?_method=DELETE`;
        assert.equal((await owner(remove, form({}))).status, 403);
        assert.equal((await visitor(remove, form({}))).status, 303);
        assert.equal(await Review.countDocuments(), 0);
        assert.equal((await visitor(path + "/reviews", review)).status, 303);
        assert.equal((await owner(path + "?_method=DELETE", form({}))).status, 303);
        assert.equal(await Review.countDocuments(), 0);
        assert.equal((await owner(path)).status, 404);
        assert.equal((await owner("/logout", form({}))).status, 303);
        assert.equal((await owner("/listings/new")).location, "/login");
        assert.equal((await owner("/login", form({
            username: "HOST", password: "project-test-password",
        }))).location, "/listings/new");
    });
});

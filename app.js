require("dotenv").config({ quiet: true });

const express = require("express");
const mongoose = require("mongoose");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const User = require("./models/user.js");
const ExpressError = require("./utils/ExpressError.js");
const { owns } = require("./middleware.js");
const categories = require("./utils/categories.js");
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

const production = process.env.NODE_ENV === "production";
const localSecret = randomBytes(32).toString("hex");

passport.use(User.createStrategy());
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

function createApp({ store, secret = process.env.SESSION_SECRET || localSecret } = {}) {
    const app = express();
    if (production) app.set("trust proxy", 1);

    app.engine("ejs", ejsMate);
    app.set("view engine", "ejs");
    app.set("views", path.join(__dirname, "views"));

    app.use(express.static(path.join(__dirname, "public")));
    app.get("/health", (req, res) => {
        res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503);
    });

    app.use(express.urlencoded({ extended: true }));
    app.use(methodOverride("_method"));
    app.use(session({
        name: "wanderlust.sid",
        secret,
        store,
        resave: false,
        saveUninitialized: false,
        cookie: { httpOnly: true, sameSite: "lax", secure: production, maxAge: 604800000 },
    }));
    app.use(flash());
    app.use(passport.initialize());
    app.use(passport.session());
    app.use((req, res, next) => {
        Object.assign(res.locals, {
            currentUser: req.user,
            owns,
            categories,
            mapboxPublicToken: process.env.MAPBOX_PUBLIC_TOKEN || "",
            fallbackImage: "/images/listing-placeholder.svg",
            success: req.flash("success"),
            error: req.flash("error"),
        });
        next();
    });

    app.get("/", (req, res) => res.redirect("/listings"));
    app.use("/listings", listingRouter);
    app.use("/listings/:id/reviews", reviewRouter);
    app.use(userRouter);

    app.use((req, res, next) => next(new ExpressError(404, "Page not found.")));
    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        let status = error.statusCode || 500;
        let message = error.message;
        if (error.name === "MulterError") {
            status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
            message = status === 413 ? "Images must be 5 MB or smaller." : "Invalid image upload.";
        } else if (error.name === "VersionError" || error.name === "DocumentNotFoundError") {
            status = 409;
            message = "The listing changed while you were editing. Reload it and try again.";
        } else if (status === 500) {
            console.error(error.name);
            message = "Something went wrong. Please try again.";
        }
        res.status(status).render("error.ejs", { message });
    });

    return app;
}

async function start() {
    if (production && (!process.env.MONGODB_URI || !process.env.SESSION_SECRET)) {
        throw new Error("Set MONGODB_URI and SESSION_SECRET for production.");
    }
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/majorproject";
    const port = process.env.PORT || 8080;
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    await User.init();
    const store = MongoStore.create({ client: mongoose.connection.getClient() });
    store.on("error", error => console.error("Session store error:", error.name));

    const server = createApp({ store }).listen(port, () => {
        console.log(`WanderLust listening on port ${port}`);
    });
    server.on("error", async error => {
        console.error("Unable to listen:", error.code);
        await mongoose.disconnect();
        process.exitCode = 1;
    });
}

if (require.main === module) {
    start().catch(async error => {
        console.error("WanderLust startup failed:", error.name, error.code || "");
        await mongoose.disconnect();
        process.exitCode = 1;
    });
}

module.exports = { createApp };

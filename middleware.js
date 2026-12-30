const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const ExpressError = require("./utils/ExpressError.js");

function requireLogin(req, res, next) {
    if (req.isAuthenticated()) return next();

    if (req.method === "GET") req.session.returnTo = req.originalUrl;
    req.flash("error", "Log in to continue.");
    res.redirect(303, "/login");
}

function owns(reference, user) {
    return Boolean(reference && user && String(reference._id || reference) === String(user._id));
}

async function loadListing(req, res, next) {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
        throw new ExpressError(404, "Listing not found.");
    }
    req.listing = await Listing.findById(req.params.id);
    if (!req.listing) throw new ExpressError(404, "Listing not found.");
    next();
}

function requireOwner(req, res, next) {
    if (!owns(req.listing.owner, req.user)) {
        throw new ExpressError(403, "Only the listing owner can make this change.");
    }
    next();
}

function validate(schema) {
    return (req, res, next) => {
        const { value, error } = schema.required().validate(req.body, { abortEarly: false });
        if (error) throw new ExpressError(400, error.details.map(detail => detail.message).join(" "));
        req.body = value;
        next();
    };
}

module.exports = { requireLogin, owns, loadListing, requireOwner, validate };

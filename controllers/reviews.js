const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const ExpressError = require("../utils/ExpressError.js");
const { owns } = require("../middleware.js");

async function create(req, res) {
    const listingId = req.listing._id;
    const review = await Review.create({ ...req.body.review, author: req.user._id });
    try {
        const update = await Listing.updateOne({ _id: listingId }, {
            $push: { reviews: review._id },
            $inc: { __v: 1 },
        });
        if (!update.matchedCount) throw new ExpressError(404, "Listing not found.");
    } catch (error) {
        await Review.deleteOne({ _id: review._id });
        throw error;
    }
    req.flash("success", "Review added.");
    res.redirect(303, `/listings/${listingId}`);
}

async function destroy(req, res) {
    const { reviewId } = req.params;
    const listing = req.listing;
    if (!mongoose.isObjectIdOrHexString(reviewId) || !listing.reviews.includes(reviewId)) {
        throw new ExpressError(404, "Review not found on this listing.");
    }
    const review = await Review.findById(reviewId);
    if (!review) throw new ExpressError(404, "Review not found.");
    if (!owns(review.author, req.user)) {
        throw new ExpressError(403, "Only the review author can delete it.");
    }
    await Review.deleteOne({ _id: reviewId, author: req.user._id });
    await Listing.updateOne({ _id: listing._id }, {
        $pull: { reviews: reviewId },
        $inc: { __v: 1 },
    });
    req.flash("success", "Review deleted.");
    res.redirect(303, `/listings/${listing._id}`);
}

module.exports = { create, destroy };

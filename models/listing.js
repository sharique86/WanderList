const mongoose = require("mongoose");
const Review = require("./review.js");
const categories = require("../utils/categories.js");

const listingSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    image: {
        filename: { type: String, default: "listingimage" },
        url: { type: String, default: "/images/listing-placeholder.svg" },
        managed: Boolean,
    },
    price: Number,
    location: String,
    country: String,
    category: { type: String, enum: categories },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    geometry: {
        type: { type: String, enum: ["Point"] },
        coordinates: { type: [Number], default: undefined },
    },
    reviews: [{ type: mongoose.Schema.Types.ObjectId, ref: "Review" }],
}, { optimisticConcurrency: true });

listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing?.reviews.length) {
        await Review.deleteMany({ _id: { $in: listing.reviews } });
    }
});

module.exports = mongoose.model("Listing", listingSchema);

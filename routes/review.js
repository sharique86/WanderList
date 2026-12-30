const express = require("express");
const reviews = require("../controllers/reviews.js");
const { requireLogin, loadListing, validate } = require("../middleware.js");
const { reviewSchema } = require("../schema.js");

const router = express.Router({ mergeParams: true });

router.post("/", requireLogin, loadListing, validate(reviewSchema), reviews.create);
router.delete("/:reviewId", requireLogin, loadListing, reviews.destroy);

module.exports = router;

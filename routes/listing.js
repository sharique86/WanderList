const express = require("express");
const listings = require("../controllers/listings.js");
const { requireLogin, loadListing, requireOwner, validate } = require("../middleware.js");
const { listingSchema } = require("../schema.js");
const { receiveImage } = require("../utils/images.js");

const router = express.Router();

router.route("/")
    .get(listings.index)
    .post(requireLogin, receiveImage, validate(listingSchema), listings.create);

router.get("/new", requireLogin, listings.renderNewForm);
router.get("/:id/edit", requireLogin, loadListing, requireOwner, listings.renderEditForm);

router.route("/:id")
    .get(loadListing, listings.show)
    .put(requireLogin, loadListing, requireOwner, receiveImage, validate(listingSchema), listings.update)
    .delete(requireLogin, loadListing, requireOwner, listings.destroy);

module.exports = router;

const Listing = require("../models/listing.js");
const categories = require("../utils/categories.js");
const { geocode } = require("../utils/maps.js");
const { uploadImage, removeImage } = require("../utils/images.js");

async function index(req, res) {
    const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
    const category = categories.includes(req.query.category) ? req.query.category : "";
    const filter = {};
    if (category) filter.category = category;
    if (query) {
        const match = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = ["title", "location", "country"].map(field => ({ [field]: match }));
    }
    const allListings = await Listing.find(filter);
    res.render("listings/index.ejs", { allListings, category, query });
}

async function show(req, res) {
    const listing = await req.listing.populate([
        { path: "owner", select: "username" },
        { path: "reviews", populate: { path: "author", select: "username" } },
    ]);
    res.render("listings/show.ejs", { listing });
}

function renderNewForm(req, res) {
    res.render("listings/new.ejs");
}

function renderEditForm(req, res) {
    const listing = req.listing;
    const imageUrl = listing.image?.url;
    const previewImage = listing.image?.managed && imageUrl
        ? imageUrl.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, "$1c_limit,w_480/")
        : imageUrl;
    res.render("listings/edit.ejs", { listing, previewImage });
}

async function save(req, listing) {
    const { image, ...fields } = req.body.listing;
    const previousImage = listing.image?.toObject();
    const locationChanged = fields.location !== listing.location || fields.country !== listing.country;
    if (locationChanged || !listing.geometry?.coordinates) {
        listing.geometry = await geocode(fields.location, fields.country);
    }

    listing.set({ ...fields, category: fields.category });
    const imageUrl = typeof image === "string" ? image : image?.url;
    const uploaded = req.file ? await uploadImage(req.file) : undefined;
    if (uploaded) listing.image = uploaded;
    else if (imageUrl && imageUrl !== previousImage?.url) {
        listing.image = { url: imageUrl, filename: "listingimage", managed: false };
    }

    try {
        await listing.save();
    } catch (error) {
        await removeImage(uploaded);
        throw error;
    }

    if (previousImage?.filename !== listing.image?.filename) await removeImage(previousImage);
}

async function create(req, res) {
    const listing = new Listing({ owner: req.user._id });
    await save(req, listing);
    req.flash("success", "Listing created.");
    res.redirect(303, "/listings");
}

async function update(req, res) {
    await save(req, req.listing);
    req.flash("success", "Listing updated.");
    res.redirect(303, `/listings/${req.listing._id}`);
}

async function destroy(req, res) {
    const listing = await Listing.findOneAndDelete({ _id: req.listing._id, owner: req.user._id });
    await removeImage(listing?.image);
    req.flash("success", "Listing deleted.");
    res.redirect(303, "/listings");
}

module.exports = { index, show, renderNewForm, renderEditForm, create, update, destroy };

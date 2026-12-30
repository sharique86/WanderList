const Joi = require("joi");
const categories = require("./utils/categories.js");

const imageUrl = Joi.string().trim().uri({ scheme: ["http", "https"] }).allow("", null);

module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().trim().max(150).required(),
        description: Joi.string().trim().max(5000).required(),
        location: Joi.string().trim().max(100).required(),
        country: Joi.string().trim().max(100).required(),
        price: Joi.number().min(0).required(),
        category: Joi.string().valid(...categories).empty(""),
        image: Joi.alternatives().try(imageUrl, Joi.object({
            url: imageUrl,
            filename: Joi.string().allow("", null),
        })).allow(null),
    }).required(),
});

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        rating: Joi.number().integer().min(1).max(5).required(),
        comment: Joi.string().trim().max(2000).required(),
    }).required(),
});

module.exports.signupSchema = Joi.object({
    username: Joi.string().trim().lowercase().pattern(/^[a-z0-9_-]{3,32}$/).required(),
    email: Joi.string().trim().lowercase().email({ tlds: false }).max(254).required(),
    password: Joi.string().min(8).max(128).required(),
});

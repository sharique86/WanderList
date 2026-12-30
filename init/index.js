require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const { data } = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

async function seed() {
    const username = process.argv[2]?.trim().toLowerCase();
    if (!username) throw new Error("Usage: node init/index.js <existing-owner-username>");

    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/majorproject";
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

    const owner = await User.findOne({ username }).select("_id username").lean();
    if (!owner) throw new Error(`No user found for "${username}". Create the account first.`);

    if (await Listing.exists({})) {
        throw new Error("The listings collection is not empty. Use an empty demo database to seed listings.");
    }

    const listings = data.map(listing => ({ ...listing, owner: owner._id }));
    await Listing.insertMany(listings);
    console.log(`Created ${listings.length} sample listings for ${owner.username}.`);
}

seed()
    .catch(error => {
        console.error("Seed failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());

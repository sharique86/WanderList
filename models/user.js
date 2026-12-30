const mongoose = require("mongoose");
const { default: passportLocalMongoose } = require("passport-local-mongoose");

const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
});

userSchema.plugin(passportLocalMongoose, { usernameLowerCase: true });

module.exports = mongoose.model("User", userSchema);

const express = require("express");
const users = require("../controllers/users.js");
const { signupSchema } = require("../schema.js");
const { validate } = require("../middleware.js");

const router = express.Router();

router.route("/signup")
    .get(users.renderSignup)
    .post(validate(signupSchema), users.signup);

router.route("/login")
    .get(users.renderLogin)
    .post(users.login);

router.post("/logout", users.logout);

module.exports = router;

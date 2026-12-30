const passport = require("passport");
const User = require("../models/user.js");

function finishLogin(req, res, next, user) {
    const destination = req.session.returnTo || "/listings";
    req.logIn(user, error => {
        if (error) return next(error);
        req.flash("success", `Welcome, ${user.username}!`);
        res.redirect(303, destination);
    });
}

function renderSignup(req, res) {
    res.render("users/signup.ejs");
}
async function signup(req, res, next) {
    const { username, email, password } = req.body;
    let user;
    try {
        user = await User.register(new User({ username, email }), password);
    } catch (error) {
        if (error.name !== "UserExistsError" && error.code !== 11000) throw error;
        req.flash("error", "That username or email is already registered.");
        return res.redirect(303, "/signup");
    }
    finishLogin(req, res, next, user);
}

function renderLogin(req, res) {
    if (typeof req.query.listing === "string" && /^[a-f0-9]{24}$/i.test(req.query.listing)) {
        req.session.returnTo = `/listings/${req.query.listing}`;
    }
    res.render("users/login.ejs");
}
function login(req, res, next) {
    if (typeof req.body?.username !== "string" || typeof req.body?.password !== "string"
        || req.body.username.length > 100 || req.body.password.length > 128) {
        req.flash("error", "Enter a valid username and password.");
        return res.redirect(303, "/login");
    }
    req.body.username = req.body.username.trim().toLowerCase();
    passport.authenticate("local", (error, user) => {
        if (error) return next(error);
        if (user) return finishLogin(req, res, next, user);
        req.flash("error", "Incorrect username or password.");
        res.redirect(303, "/login");
    })(req, res, next);
}

function logout(req, res, next) {
    req.logout(error => {
        if (error) return next(error);
        req.flash("success", "You are logged out.");
        res.redirect(303, "/listings");
    });
}

module.exports = { renderSignup, signup, renderLogin, login, logout };

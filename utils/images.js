const { v2: cloudinary } = require("cloudinary");
const multer = require("multer");
const ExpressError = require("./ExpressError.js");

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const receiveImage = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 12 },
    fileFilter(req, file, callback) {
        if (!allowedTypes.has(file.mimetype)) {
            return callback(new ExpressError(400, "Choose a JPEG, PNG, WebP or GIF image."));
        }
        callback(null, true);
    },
}).single("image");

async function uploadImage(file) {
    if (!process.env.CLOUDINARY_URL) {
        throw new ExpressError(503, "Image uploads are unavailable. You can provide an image URL.");
    }
    try {
        const result = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
                { folder: "wanderlust", resource_type: "image", timeout: 15000 },
                (error, image) => error ? reject(error) : resolve(image)
            ).end(file.buffer);
        });
        return { url: result.secure_url, filename: result.public_id, managed: true };
    } catch {
        throw new ExpressError(502, "The image could not be uploaded. Please try again.");
    }
}

async function removeImage(image) {
    if (!image?.managed) return;
    try {
        await cloudinary.uploader.destroy(image.filename, { invalidate: true, timeout: 15000 });
    } catch {
        console.error("Cloudinary cleanup failed for", image.filename);
    }
}

module.exports = { receiveImage, uploadImage, removeImage };


const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(process.cwd(), "public", "video");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const uniqueName =
            Date.now() + "-" + Math.round(Math.random() * 1E9);

        const extension = path.extname(file.originalname);

        cb(null, uniqueName + extension);
    }
});

const allowedVideo = [
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/x-msvideo",
    "video/x-matroska",
    "video/webm",
    "video/3gpp",
    "video/x-ms-wmv",
    "video/x-flv"
];

const allowedCover = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const fileFilter = (req, file, cb) => {

    if (file.fieldname === "video") {
        return cb(
            null,
            allowedVideo.includes(file.mimetype)
        );
    }

    if (file.fieldname === "cover") {
        return cb(
            null,
            allowedCover.includes(file.mimetype)
        );
    }

    cb(new Error("Unexpected field"));
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 500 * 1024 * 1024
    }
});

module.exports = upload;

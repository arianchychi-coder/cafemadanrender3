
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {

        let folder = "public/images";

        if (file.fieldname === "video") {
            folder = "public/videos";
        }

        if (file.fieldname === "pdf") {
            folder = "public/pdfs";
        }

        fs.mkdirSync(folder, { recursive: true });

        cb(null, folder);
    },

    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {

    if (
        file.mimetype.startsWith("image/") ||
        file.mimetype.startsWith("video/") ||
        (
            file.fieldname === "pdf" &&
            file.mimetype === "application/pdf"
        )
    ) {
        cb(null, true);
    } else {
        cb(new Error("فرمت فایل مجاز نیست."));
    }
};

module.exports = multer({
    storage,
    fileFilter
});

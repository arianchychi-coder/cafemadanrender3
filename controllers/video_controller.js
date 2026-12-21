
const VideoModel = require("../models/video_models");
const path = require("path");
const fs = require("fs");
const Joi = require("joi");
const { ObjectId } = require("mongodb");

// --------------------------------------------------
// Validation
// --------------------------------------------------

const videoSchema = Joi.object({
    ticket: Joi.string().trim().min(3).required(),

    title: Joi.string().trim().min(3).required(),

    information: Joi.string().trim().min(3).required(),

    description: Joi.string().trim().min(3).required(),

    alt: Joi.string().allow("").default(""),

    view: Joi.number()
    .integer()
    .min(0)
    .default(0),

    status: Joi.string()
        .valid("published", "draft")
        .default("published"),

    featured: Joi.boolean().default(false),

    duration: Joi.number()
        .min(0)
        .default(0)
}).unknown(false);

const validateVideo = (data) => {
    return videoSchema.validate(data, {
        abortEarly: true,
        convert: true
    });
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getFile = (files, fieldName) => {
    return files?.[fieldName]?.[0] || null;
};

const deleteFile = (filePath) => {
    if (!filePath) return;

    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch (error) {
        console.error("Error deleting file:", error);
    }
};

const deleteStoredFile = (storedPath) => {
    if (!storedPath || typeof storedPath !== "string") {
        return;
    }

    const publicDir = path.resolve(process.cwd(), "public");

    // Stored paths are expected to look like /video/name.mp4
    const relativePath = storedPath.replace(/^[/\\]+/, "");

    const absolutePath = path.resolve(publicDir, relativePath);

    // Prevent path traversal
    if (!absolutePath.startsWith(publicDir + path.sep)) {
        console.warn("Blocked invalid file path:", storedPath);
        return;
    }

    deleteFile(absolutePath);
};

const deleteUploadedFiles = (files) => {
    deleteFile(getFile(files, "video")?.path);
    deleteFile(getFile(files, "cover")?.path);
};

const getVideoUrl = (file) => {
    return file ? `/video/${file.filename}` : "";
};

const normalizeFeatured = (value, status) => {
    return status === "published" && value === true;
};

const isValidId = (id) => {
    return ObjectId.isValid(id);
};

const formatVideo = (video) => ({
    id: video._id.toString(),

    ticket: video.ticket || "",

    title: video.title || "",

    information: video.information || "",

    description: video.description || "",

    alt: video.alt || "",

    view: video.view ?? "0",

    video: video.video || "",

    cover: video.cover || "",

    status: video.status || "published",

    featured: Boolean(video.featured),

    duration: Number(video.duration || 0),

    likes: Number(video.likes || 0),

    created: video.creatAT || video.createdAt || null
});

// --------------------------------------------------
// GET ALL VIDEOS
// GET /videoget
// --------------------------------------------------

const getAll = async (req, res) => {
    try {
        const videos = await VideoModel.getAll();

        const result = videos.map(formatVideo);

        return res.status(200).json(result);

    } catch (error) {
        console.error("getAll error:", error);

        return res.status(500).json({
            message: "Error getting videos"
        });
    }
};

// --------------------------------------------------
// CREATE VIDEO
// POST /videopost
// --------------------------------------------------

const postVideo = async (req, res) => {
    const videoFile = getFile(req.files, "video");
    const coverFile = getFile(req.files, "cover");

    try {
        const { error, value } = validateVideo(req.body);

        if (error) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                message: error.details[0].message
            });
        }

        if (!videoFile) {
            deleteFile(coverFile?.path);

            return res.status(400).json({
                message: "Video file is required"
            });
        }

        const {
            ticket,
            title,
            information,
            description,
            alt,
            view,
            status,
            featured,
            duration
        } = value;

        const video = getVideoUrl(videoFile);
        const cover = getVideoUrl(coverFile);

        const finalFeatured = normalizeFeatured(
            featured,
            status
        );

        const result = await VideoModel.addInfo(
            ticket,
            title,
            information,
            description,
            alt,
            view,
            video,
            cover,
            status,
            finalFeatured,
            duration
        );

        if (!result?.insertedId) {
            deleteUploadedFiles(req.files);

            return res.status(500).json({
                message: "Error saving video information"
            });
        }

        // If this video is featured, the model must
        // clear the previous featured video first.
        if (finalFeatured) {
            await VideoModel.setFeatured(
                result.insertedId.toString()
            );
        }

        return res.status(201).json({
            message: "Video added successfully",
            id: result.insertedId.toString()
        });

    } catch (error) {
        deleteUploadedFiles(req.files);

        console.error("postVideo error:", error);

        return res.status(500).json({
            message: "Error creating video"
        });
    }
};

// --------------------------------------------------
// UPDATE VIDEO
// PUT /videoput/:id
// --------------------------------------------------

const putVideo = async (req, res) => {
    const { id } = req.params;

    const videoFile = getFile(req.files, "video");
    const coverFile = getFile(req.files, "cover");

    if (!isValidId(id)) {
        deleteUploadedFiles(req.files);

        return res.status(400).json({
            message: "Invalid video ID"
        });
    }

    try {
        const { error, value } = validateVideo(req.body);

        if (error) {
            deleteUploadedFiles(req.files);

            return res.status(400).json({
                message: error.details[0].message
            });
        }

        const oldVideo = await VideoModel.getById(id);

        if (!oldVideo) {
            deleteUploadedFiles(req.files);

            return res.status(404).json({
                message: "Video not found"
            });
        }

        const {
            ticket,
            title,
            information,
            description,
            alt,
            view,
            status,
            featured,
            duration
        } = value;

        // Keep old files when no new file is uploaded.
        const video = videoFile
            ? getVideoUrl(videoFile)
            : oldVideo.video;

        const cover = coverFile
            ? getVideoUrl(coverFile)
            : oldVideo.cover;

        const finalFeatured = normalizeFeatured(
            featured,
            status
        );

        const result = await VideoModel.updateVideo(
            id,
            ticket,
            title,
            information,
            description,
            alt,
            view,
            video,
            cover,
            status,
            finalFeatured,
            duration
        );

        if (!result || result.matchedCount === 0) {
            deleteUploadedFiles(req.files);

            return res.status(404).json({
                message: "Video not found or update failed"
            });
        }

        // Maintain a single featured video.
        if (finalFeatured) {
            await VideoModel.setFeatured(id);
        }

        // Delete old files only after successful update.
        if (videoFile && oldVideo.video) {
            deleteStoredFile(oldVideo.video);
        }

        if (coverFile && oldVideo.cover) {
            deleteStoredFile(oldVideo.cover);
        }

        return res.status(200).json({
            message: "Video updated successfully",
            id
        });

    } catch (error) {
        deleteUploadedFiles(req.files);

        console.error("putVideo error:", error);

        return res.status(500).json({
            message: "Error updating video"
        });
    }
};

// --------------------------------------------------
// DELETE VIDEO
// DELETE /videodelete/:id
// --------------------------------------------------

const deleteVideo = async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            message: "Invalid video ID"
        });
    }

    try {
        const video = await VideoModel.getById(id);

        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        const result = await VideoModel.deleteInfo(id);

        if (!result || result.deletedCount === 0) {
            return res.status(404).json({
                message: "Video not found or already deleted"
            });
        }

        // Delete media after successful database deletion.
        deleteStoredFile(video.video);
        deleteStoredFile(video.cover);

        return res.status(200).json({
            message: "Video deleted successfully"
        });

    } catch (error) {
        console.error("deleteVideo error:", error);

        return res.status(500).json({
            message: "Error deleting video"
        });
    }
};



const addView = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "شناسه ویدیو نامعتبر است."
            });
        }

        const video = await VideoModel.incrementView(id);

        if (!video) {
            return res.status(404).json({
                success: false,
                message: "ویدیو پیدا نشد."
            });
        }

        return res.status(200).json({
            success: true,
            view: Number(video.view || 0)
        });

    } catch (error) {
        console.error("Add video view error:", error);

        return res.status(500).json({
            success: false,
            message: "ثبت بازدید با خطا مواجه شد."
        });
    }
};

// --------------------------------------------------
// EXPORTS
// --------------------------------------------------

module.exports = {
    getAll,
    postVideo,
    putVideo,
    deleteVideo,
    addView
};

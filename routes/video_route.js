
const express = require("express");
const videoController = require("../controllers/video_controller");
const upload = require("../middwlwares/video_middelware");

const router = express.Router();

router.get("/videoget", videoController.getAll);

router.post(
    "/videopost",
    upload.fields([
        { name: "video", maxCount: 1 },
        { name: "cover", maxCount: 1 }
    ]),
    videoController.postVideo
);

router.put(
    "/videoput/:id",
    upload.fields([
        { name: "video", maxCount: 1 },
        { name: "cover", maxCount: 1 }
    ]),
    videoController.putVideo
);

router.delete("/videodelete/:id", videoController.deleteVideo);

router.post("/videoview/:id", videoController.addView);

module.exports = router;

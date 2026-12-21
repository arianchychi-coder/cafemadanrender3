const express = require("express")
const router = express.Router()
const botController = require("../controllers/bot_controller")
const upload = require("../middwlwares/bot_middelware")
router.get("/",botController.getAll)
router.post("/",upload.fields([{name:"image" , maxCount:1}]),botController.sendMessage)
module.exports = router
const crypto = require("crypto");
const fs = require("fs");

const BotModel = require("../models/bot_model");

const getAll = async (req, res) => {
    try {

        const bot = await BotModel.getAll();

        const users = bot.map(user => ({
            id: user._id.toString(),
            message: user.message,
            picture: user.picture,
            imageHash: user.imageHash
        }));

        return res.json(users);

    } catch (error) {

        console.error("Error: ", error);

        return res.status(500).json({
            message: "Err in server"
        });
    }
};


const sendMessage = async (req, res) => {

    try {

        // فقط عکس
        const imageFile = req.files?.image?.[0] || null;

        if (!imageFile) {
            return res.status(400).json({
                message: "Image is required"
            });
        }


        // خواندن فایل عکس
        const imageBuffer = fs.readFileSync(imageFile.path);


        // ساخت Hash از خود عکس
        const imageHash = crypto
            .createHash("sha256")
            .update(imageBuffer)
            .digest("hex");


        // بررسی اینکه این عکس قبلاً وجود دارد یا نه
        const oldImage = await BotModel.getByImageHash(imageHash);


        if (oldImage) {

            console.log("Image already exists");

            return res.status(200).json({
                message: oldImage.message,
                picture: oldImage.picture,
                imageHash: oldImage.imageHash,
                cached: true
            });
        }


        // عکس جدید است
        // فعلاً توضیحی نداریم
        const result = await BotModel.addInfo(
            "",
            imageFile.filename,
            imageHash
        );


        if (!result) {
            return res.status(500).json({
                message: "Err in save information"
            });
        }



                // =====================================================
        // API CONNECTION
        // =====================================================
        //
        // فعلاً API نداریم.
        // وقتی API آماده شد، کد اتصال به API را اینجا قرار بده.
        //
        // مثال:
        //
        // const response = await fetch("YOUR_API_URL", {
        //     method: "POST",
        //     headers: {
        //         "Content-Type": "application/json"
        //     },
        //     body: JSON.stringify({
        //         imageHash: imageHash,
        //         picture: imageFile.filename
        //     })
        // });
        //
        // const data = await response.json();
        //
        // =====================================================


        // پاسخ به Frontend
        return res.status(201).json({
            message: "",
            picture: imageFile.filename,
            imageHash: imageHash,
            cached: false
        });


    } catch (error) {

        console.error("Error: ", error);

        return res.status(500).json({
            message: "Err in server"
        });
    }
};


module.exports = {
    getAll,
    sendMessage
};
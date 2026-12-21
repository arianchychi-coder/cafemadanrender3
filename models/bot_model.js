const crypto = require("crypto");
const { ObjectId } = require("mongodb");
const connectBot = require("../configs/mongo_config");

class BotModel {

    getAll = async () => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            return await collection.find({}).toArray();

        } catch (error) {
            console.log("Error: ", error);
            return [];
        }
    };


    getById = async (id) => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            return await collection.findOne({
                _id: new ObjectId(id)
            });

        } catch (error) {
            console.log("Error: ", error);
            return null;
        }
    };


    getByMessage = async (message) => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            return await collection.findOne({ message });

        } catch (error) {
            console.log("Error: ", error);
            return null;
        }
    };


    getByPicture = async (picture) => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            return await collection.findOne({ picture });

        } catch (error) {
            console.log("Error: ", error);
            return null;
        }
    };


    // پیدا کردن عکس با hash
    getByImageHash = async (imageHash) => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            return await collection.findOne({ imageHash });

        } catch (error) {
            console.log("Error: ", error);
            return null;
        }
    };


    // ذخیره عکس + توضیحات
    addInfo = async (message, picture, imageHash) => {
        try {
            const db = await connectBot();
            const collection = db.collection("bot");

            const result = await collection.insertOne({
                message,
                picture,
                imageHash,
                createdAt: new Date()
            });

            return result;

        } catch (error) {
            console.log("Error: ", error);
            return null;
        }
    };
}

module.exports = new BotModel();
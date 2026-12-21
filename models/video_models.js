
const { ObjectId } = require("mongodb");
const connectMongo = require("../configs/mongo_config");

class VideoModel {

    // ----------------------------------------------
    // GET COLLECTION
    // ----------------------------------------------

    collection = async () => {
        const db = await connectMongo();
        return db.collection("videos");
    };

    // ----------------------------------------------
    // GET ALL VIDEOS
    // ----------------------------------------------

    getAll = async () => {
        const collection = await this.collection();

        return await collection
            .find({})
            .sort({ creatAT: -1 })
            .toArray();
    };

    // ----------------------------------------------
    // GET VIDEO BY ID
    // ----------------------------------------------

    getById = async (id) => {
        if (!ObjectId.isValid(id)) {
            return null;
        }

        const collection = await this.collection();

        return await collection.findOne({
            _id: new ObjectId(id)
        });
    };

    // ----------------------------------------------
    // GET VIDEO BY TICKET
    // ----------------------------------------------

    getByTicket = async (ticket) => {
        const collection = await this.collection();

        return await collection.findOne({ ticket });
    };

    // ----------------------------------------------
    // ADD VIDEO
    // ----------------------------------------------

    addInfo = async (
        ticket,
        title,
        information,
        description,
        alt,
        view,
        video,
        cover,
        status = "published",
        featured = false,
        duration = 0
    ) => {

        const collection = await this.collection();

        const newVideo = {
            ticket,
            title,
            information,
            description,
            alt,

            // Always store views as a number
            view: Math.max(0, Number(view) || 0),

            video,
            cover,

            status,

            featured: status === "published" && featured === true,

            duration: Math.max(0, Number(duration) || 0),

            likes: 0,

            creatAT: new Date()
        };

        return await collection.insertOne(newVideo);
    };

    // ----------------------------------------------
    // UPDATE VIDEO
    // ----------------------------------------------

    updateVideo = async (
        id,
        ticket,
        title,
        information,
        description,
        alt,
        view,
        video,
        cover,
        status = "published",
        featured = false,
        duration = 0
    ) => {

        if (!ObjectId.isValid(id)) {
            return null;
        }

        const collection = await this.collection();

        const updateData = {
            ticket,
            title,
            information,
            description,
            alt,

            // Always store views as a number
            view: Math.max(0, Number(view) || 0),

            video,
            cover,

            status,

            featured: status === "published" && featured === true,

            duration: Math.max(0, Number(duration) || 0)
        };

        return await collection.updateOne(
            {
                _id: new ObjectId(id)
            },
            {
                $set: updateData
            }
        );
    };

    // ----------------------------------------------
    // SET FEATURED VIDEO
    // Only one video can be featured
    // ----------------------------------------------

    setFeatured = async (id) => {

        if (!ObjectId.isValid(id)) {
            return null;
        }

        const collection = await this.collection();

        const objectId = new ObjectId(id);

        const selectedVideo = await collection.findOne({
            _id: objectId,
            status: "published"
        });

        if (!selectedVideo) {
            return null;
        }

        await collection.updateMany(
            {
                featured: true
            },
            {
                $set: {
                    featured: false
                }
            }
        );

        return await collection.updateOne(
            {
                _id: objectId,
                status: "published"
            },
            {
                $set: {
                    featured: true
                }
            }
        );
    };

    // ----------------------------------------------
    // INCREMENT VIDEO VIEW
    // Supports old string values too
    // ----------------------------------------------

    incrementView = async (id) => {

        if (!ObjectId.isValid(id)) {
            return null;
        }

        const collection = await this.collection();

        return await collection.findOneAndUpdate(
            {
                _id: new ObjectId(id)
            },
            [
                {
                    $set: {
                        view: {
                            $add: [
                                {
                                    $convert: {
                                        input: "$view",
                                        to: "long",
                                        onError: 0,
                                        onNull: 0
                                    }
                                },
                                1
                            ]
                        }
                    }
                }
            ],
            {
                returnDocument: "after",
                includeResultMetadata: false
            }
        );
    };

    // ----------------------------------------------
    // DELETE VIDEO
    // ----------------------------------------------

    deleteInfo = async (id) => {

        if (!ObjectId.isValid(id)) {
            return null;
        }

        const collection = await this.collection();

        return await collection.deleteOne({
            _id: new ObjectId(id)
        });
    };

}

module.exports = new VideoModel();

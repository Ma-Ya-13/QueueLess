const mongoose = require("mongoose");
const { randomBytes } = require("node:crypto");

const clinicSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 90
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        clinicId: {
            type: String,
            unique: true,
            default: () =>
                "QL-" + randomBytes(5).toString("hex").toUpperCase()
        },

        counter: {
            type: Number,
            default: 100
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Clinic", clinicSchema);
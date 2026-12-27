const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    managed: Boolean,
    // Account that owns this booking
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", //  connectivity  with  user model
      default: null,
    },

    patientName: {
      type: String,
      required: true,
    },

    clinicId: {
      type: String,
      required: true,
    },

    token: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["waiting", "serving", "completed", "skipped", "cancelled"],
      default: "waiting",
    },
  },
  {
    timestamps: true,
  },
);

patientSchema.index(
  { clinicId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { managed: true, status: "serving" },
  },
);
patientSchema.index(
  { clinicId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      managed: true,
      status: { $in: ["waiting", "serving"] },
    },
  },
);
const Patient = mongoose.model("Patient", patientSchema);

module.exports = Patient;

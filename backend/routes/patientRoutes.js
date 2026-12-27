
const express = require("express");
const Patient = require("../models/Patient");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// ======================================
// GET ALL BOOKINGS OF LOGGED-IN PATIENT
// GET /api/patient/my-bookings
// ======================================

router.get("/my-bookings", protect, async (req, res) => {
    try {
        const bookings = await Patient.find({
            userId: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;

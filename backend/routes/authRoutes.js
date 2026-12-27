const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const protect = require("../middleware/authMiddleware");


// Check whether application is in production

const isProduction =
  process.env.NODE_ENV === "production";


// ======================================
// AUTHENTICATION ROUTER
// ======================================

function accounts(Model, role, cookie, guard) {

  const router = express.Router();


  // ======================================
  // COOKIE CONFIGURATION
  // ======================================

  const options = {

    httpOnly: true,

    secure: isProduction,

    sameSite: isProduction ? "none" : "lax",

    path: "/",

  };


  // ======================================
  // USER RESPONSE FORMAT
  // ======================================

  const profile = ({
    id,
    name,
    email,
    clinicId,
  }) => ({

    success: true,

    data: {
      id,
      name,
      email,
      clinicId,
      role,
    },

  });


  // ======================================
  // REGISTER AND LOGIN
  // ======================================

  router.post(
    ["/register", "/login"],
    async (req, res) => {

      const {
        name,
        email,
        password,
      } = req.body || {};


      // Basic validation

      if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        !email.trim() ||
        !password
      ) {

        return res.status(400).json({

          message: "Enter email and password.",

        });

      }


      const address = email.trim().toLowerCase();


      // ======================================
      // REGISTRATION
      // ======================================

      if (req.path === "/register") {

        if (
          typeof name !== "string" ||
          !name.trim() ||
          name.trim().length > 90 ||
          !/^\S+@[^@\s]+\.\S+$/.test(address) ||
          address.length > 254 ||
          password.length < 8 ||
          Buffer.byteLength(password) > 72
        ) {

          return res.status(400).json({

            message:
              "Use a valid name, email and password (8 characters minimum, 72 bytes maximum).",

          });

        }


        // Hash password

        const hashedPassword = await bcrypt.hash(
          password,
          12
        );


        // Create account

        const user = await Model.create({

          name: name.trim(),

          email: address,

          password: hashedPassword,

        });


        return res.status(201).json(
          profile(user)
        );

      }


      // ======================================
      // LOGIN
      // ======================================

      const user = await Model.findOne({

        email: address,

      });


      // Verify credentials

      if (
        !user ||
        !(await bcrypt.compare(
          password,
          user.password
        ))
      ) {

        return res.status(401).json({

          message: "Invalid email or password.",

        });

      }


      // Clinic session: 12 hours
      // Patient session: 7 days

      const hours =
        role === "clinic" ? 12 : 168;


      // Generate JWT

      const token = jwt.sign(

        {
          userId: user.id,
          role,
        },

        process.env.JWT_SECRET,

        {
          expiresIn: hours + "h",
        }

      );


      // Store JWT in HTTP-only cookie

      res.cookie(cookie, token, {

        ...options,

        maxAge: hours * 60 * 60 * 1000,

      });


      return res.status(200).json(
        profile(user)
      );

    }
  );


  // ======================================
  // GET CURRENT LOGGED-IN USER
  // ======================================

  router.get("/me", guard, (req, res) => {

    res.json(profile(req.user));

  });


  // ======================================
  // LOGOUT
  // ======================================

  router.post("/logout", (req, res) => {

    res.clearCookie(cookie, options);

    res.status(200).json({

      success: true,

      message: "Logged out successfully",

    });

  });


  return router;

}


// ======================================
// PATIENT AUTHENTICATION
// ======================================

module.exports = accounts(

  require("../models/User"),

  "patient",

  "token",

  protect

);


// ======================================
// CLINIC AUTHENTICATION
// ======================================

module.exports.clinic = accounts(

  require("../models/Clinic"),

  "clinic",

  "clinic",

  protect.clinic

);
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const protect = require("../middleware/authMiddleware");
function accounts(Model, role, cookie, guard) {
  const router = express.Router();
  const options = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  const profile = ({ id, name, email, clinicId }) => ({
    success: true,
    data: { id, name, email, clinicId, role },
  });
  router.post(["/register", "/login"], async (req, res) => {
    const { name, email, password } = req.body || {};
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    )
      return res.status(400).json({ message: "Enter email and password." });
    const address = email.trim().toLowerCase();
    if (req.path === "/register") {
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 90 ||
        !/^\S+@[^@\s]+\.\S+$/.test(address) ||
        address.length > 254 ||
        password.length < 8 ||
        Buffer.byteLength(password) > 72
      )
        return res
          .status(400)
          .json({
            message:
              "Use a valid name, email and password (8 characters minimum, 72 bytes maximum).",
          });
      const user = await Model.create({
        name: name.trim(),
        email: address,
        password: await bcrypt.hash(password, 12),
      });
      return res.status(201).json(profile(user));
    }
    const user = await Model.findOne({ email: address });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: "Invalid email or password." });
    const hours = role === "clinic" ? 12 : 168;
    const token = jwt.sign({ userId: user.id, role }, process.env.JWT_SECRET, {
      expiresIn: hours + "h",
    });
    res
      .cookie(cookie, token, { ...options, maxAge: hours * 3600000 })
      .json(profile(user));
  });
  router.get("/me", guard, (req, res) => res.json(profile(req.user)));
  router.post("/logout", (req, res) =>
    res.clearCookie(cookie, options).json({ success: true }),
  );
  return router;
}
module.exports = accounts(
  require("../models/User"),
  "patient",
  "token",
  protect,
);
module.exports.clinic = accounts(
  require("../models/Clinic"),
  "clinic",
  "clinic",
  protect.clinic,
);

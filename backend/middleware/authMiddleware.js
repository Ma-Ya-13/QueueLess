const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Clinic = require("../models/Clinic");
function guard(Model, cookie, role) {
  return async (req, res, next) => {
    let id;
    try {
      const claims = jwt.verify(req.cookies[cookie], process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      });
      if (claims.role !== role) throw Error();
      id = claims.userId;
    } catch {
      return res
        .status(401)
        .json({ message: "Please sign in to your " + role + " account." });
    }
    req.user = await Model.findById(id).select("-password");
    if (!req.user)
      return res.status(401).json({ message: "Account unavailable." });
    next();
  };
}
module.exports = guard(User, "token", "patient");
module.exports.clinic = guard(Clinic, "clinic", "clinic");

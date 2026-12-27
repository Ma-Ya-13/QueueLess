const mongoose = require("mongoose");
const dns = require("node:dns");

// Use Google DNS only during local development

if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8"]);
}


// MongoDB connection

const connectDB = async () => {

  await mongoose.connect(process.env.MONGO_URI, {

    serverSelectionTimeoutMS: 15000,

  });

  console.log("MongoDB Connected Successfully!");

};

module.exports = connectDB;
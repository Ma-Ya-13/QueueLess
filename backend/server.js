// ======================================
// 17. START SERVER
// ======================================

const PORT = process.env.PORT || 5000;

if (require.main === module) {

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing");
  }

  require("./config/db")()
    .then(async () => {

      await Promise.all([
        Patient.init(),
        Clinic.init(),
      ]);

      server.listen(PORT, "0.0.0.0", () => {

        console.log(
          `QueueLess running on port ${PORT}`
        );

        console.log(
          "Socket.IO initialized successfully"
        );

        console.log(
          `Environment: ${process.env.NODE_ENV || "development"}`
        );

      });

    })
    .catch((error) => {

      console.error(
        "Server startup failed:",
        error.message
      );

      process.exit(1);

    });

}
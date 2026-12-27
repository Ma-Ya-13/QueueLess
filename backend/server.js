require("dotenv").config();

const express = require("express");
const http = require("node:http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const app = express();

const auth = require("./routes/authRoutes");
const protect = require("./middleware/authMiddleware");

const Clinic = require("./models/Clinic");
const Patient = require("./models/Patient");
const User = require("./models/User");

const origin =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";


// ======================================
// 1. CREATE HTTP SERVER
// ======================================

const server = http.createServer(app);


// ======================================
// 2. INITIALIZE SOCKET.IO
// ======================================

const io = new Server(server, {
  cors: {
    origin: origin,
    credentials: true,
  },

  allowRequest: (req, callback) => {
    callback(null, req.headers.origin === origin);
  },
});


// ======================================
// 3. SOCKET.IO AUTHENTICATION
// ======================================

io.engine.use(cookieParser());

io.use(async (socket, next) => {
  try {
    const role =
      socket.handshake.auth?.role ??
      socket.handshake.query.role ??
      "patient";

    if (!["patient", "clinic"].includes(role)) {
      throw new Error("Invalid role");
    }

    const isClinic = role === "clinic";

    const token = socket.request.cookies[
      isClinic ? "clinic" : "token"
    ];

    if (!token) {
      return next(new Error("Please login first"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    if (
      decoded.role !== role ||
      !decoded.userId ||
      !decoded.exp
    ) {
      return next(new Error("Invalid session"));
    }

    const Model = isClinic ? Clinic : User;

    const account = await Model.findById(
      decoded.userId
    ).select("_id clinicId");

    if (!account) {
      return next(new Error("Account not found"));
    }

    socket.data = {
      role,
      account,
      expires: decoded.exp * 1000,
    };

    next();

  } catch (error) {
    next(new Error("Please sign in again."));
  }
});


// ======================================
// 4. SOCKET.IO ROOM HELPERS
// ======================================

const roomFor = (clinicId) => {
  return `clinic:${clinicId}`;
};


// Notify all connected members of a clinic

function notifyQueue(clinicId) {

  io.to(roomFor(clinicId)).emit("queueUpdated");

  console.log(
    `Queue update sent to clinic: ${clinicId}`
  );
}


// ======================================
// 5. SOCKET.IO CONNECTION
// ======================================

io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  const {
    role,
    account,
    expires,
  } = socket.data;


  // Disconnect when JWT expires

  const timer = setTimeout(() => {
    socket.disconnect(true);
  }, Math.max(0, expires - Date.now()));


  // Handle disconnection

  socket.on("disconnect", () => {

    clearTimeout(timer);

    console.log("User disconnected:", socket.id);

  });


  // ------------------------------
  // Clinic joins its own room
  // ------------------------------

  if (role === "clinic") {

    const room = roomFor(account.clinicId);

    socket.join(room);

    console.log("Clinic joined room:", room);

    return;
  }


  // ------------------------------
  // Patient joins clinic room
  // ------------------------------

  let selection = 0;

  socket.on(
    "joinClinic",
    async (bookingId, callback) => {

      const request = ++selection;

      const reply = (success) => {

        if (typeof callback === "function") {
          callback({ success });
        }

      };


      // Leave previously selected clinic room

      for (const room of socket.rooms) {

        if (room.startsWith("clinic:")) {
          socket.leave(room);
        }

      }


      try {

        // Validate booking ID

        if (
          typeof bookingId !== "string" ||
          !/^[a-f0-9]{24}$/i.test(bookingId)
        ) {
          return reply(false);
        }


        // Verify booking belongs to this patient

        const booking = await Patient.findOne({

          _id: bookingId,

          userId: account._id,

          managed: true,

          status: {
            $in: ["waiting", "serving"],
          },

        }).select("clinicId");


        if (
          !booking ||
          request !== selection ||
          !socket.connected
        ) {
          return reply(false);
        }


        // Join verified clinic room

        const room = roomFor(booking.clinicId);

        await socket.join(room);

        console.log("Patient joined room:", room);

        reply(true);

      } catch (error) {

        console.error(
          "Room joining failed:",
          error.message
        );

        reply(false);
      }
    }
  );
});


// ======================================
// 6. EXPRESS MIDDLEWARE
// ======================================

app.use(
  cors({
    origin,
    credentials: true,
  })
);


app.use((req, res, next) => {

  res.set("Cache-Control", "no-store");

  if (
    req.headers.origin &&
    req.headers.origin !== origin
  ) {
    return res.status(403).json({
      message: "Origin denied",
    });
  }

  next();
});


app.use(
  express.json({
    limit: "16kb",
  })
);

app.use(cookieParser());


// ======================================
// 7. AUTHENTICATION ROUTES
// ======================================

app.use("/api/auth", auth);

app.use("/api/clinic", auth.clinic);

app.use(
  "/api/patient",
  require("./routes/patientRoutes")
);


// ======================================
// 8. HEALTH CHECK
// ======================================

app.get("/api/health", (req, res) => {

  res.json({
    success: true,
    message: "QueueLess server is running!",
  });

});


// ======================================
// 9. ATOMIC TOKEN GENERATION
// ======================================

async function allocate(clinicId) {

  return Clinic.findOneAndUpdate(

    {
      clinicId,
    },

    {
      $inc: {
        counter: 1,
      },
    },

    {
      returnDocument: "after",
    }

  );
}


// ======================================
// 10. PATIENT JOINS QUEUE
// POST /api/queue/join-account
// ======================================

app.post(
  "/api/queue/join-account",
  protect,
  async (req, res) => {

    const clinicId = String(
      req.body?.clinicId || ""
    )
      .trim()
      .toUpperCase();


    const clinic = await allocate(clinicId);


    if (!clinic) {

      return res.status(404).json({
        message: "Check the code with your clinic.",
      });

    }


    const data = await Patient.create({

      managed: true,

      clinicId,

      userId: req.user.id,

      patientName: req.user.name,

      token: clinic.counter,

    });


    // SOCKET.IO EVENT
    // Notify clinic and connected patients

    notifyQueue(clinicId);


    res.status(201).json({

      success: true,
      data,

    });
  }
);


// ======================================
// 11. GET PATIENT QUEUE STATUS
// GET /api/queue/my-status
// ======================================

app.get(
  "/api/queue/my-status",
  protect,
  async (req, res) => {

    const visit = await Patient.findOne({

      _id: String(req.query.id),

      userId: req.user.id,

    });


    if (!visit) {

      return res.status(404).json({
        message: "Booking unavailable.",
      });

    }


    const {
      clinicId,
      token,
      status,
    } = visit;


    // Currently serving patient

    const serving = await Patient.findOne({

      clinicId,

      status: "serving",

    }).select("token -_id");


    // Calculate number of patients ahead

    const peopleAhead =

      status === "waiting"

        ? (await Patient.countDocuments({

            clinicId,

            status: "waiting",

            token: {
              $lt: token,
            },

          })) + Number(!!serving)

        : 0;


    res.json({

      data: {

        token,

        status,

        serving,

        peopleAhead,

        estimatedWaitMinutes: peopleAhead * 5,

      },

    });
  }
);


// ======================================
// 12. PROTECT ALL CLINIC ROUTES
// ======================================

app.use("/api/queue", protect.clinic);


// ======================================
// 13. GET CLINIC QUEUE
// GET /api/queue
// ======================================

app.get("/api/queue", async (req, res) => {

  const { clinicId } = req.user;


  const fields =
    "patientName token updatedAt status";


  const [active, completed] = await Promise.all([

    // Waiting and serving patients

    Patient.find({

      clinicId,

      managed: true,

      status: {
        $in: ["waiting", "serving"],
      },

    })
      .select(fields)
      .sort({ token: 1 }),


    // Completed patients

    Patient.find({

      clinicId,

      managed: true,

      status: "completed",

    })
      .select(fields)
      .sort({ updatedAt: -1 })
      .limit(50),

  ]);


  res.json({

    data: {

      waiting: active.filter(
        (patient) => patient.status === "waiting"
      ),

      serving:

        active.find(
          (patient) => patient.status === "serving"
        ) || null,

      completed,

    },

  });
});


// ======================================
// 14. CLINIC QUEUE ACTIONS
// NEXT, SKIP, COMPLETE, CANCEL
// ======================================

for (const [action, [from, to]] of Object.entries({

  next: ["waiting", "serving"],

  skip: ["serving", "waiting"],

  complete: ["serving", "completed"],

  cancel: ["waiting", "cancelled"],

})) {

  app.post(
    "/api/queue/" + action,
    async (req, res) => {

      const { clinicId } = req.user;


      const filter = {

        clinicId,

        managed: true,

        status: from,

      };


      if (action !== "next") {

        filter._id = String(req.body?.id);

      }


      const update = {

        status: to,

      };


      // Give skipped patient a new token

      if (action === "skip") {

        const clinic = await allocate(clinicId);

        update.token = clinic.counter;

      }


      // Update patient in MongoDB

      const data = await Patient.findOneAndUpdate(

        filter,

        {
          $set: update,
        },

        {
          returnDocument: "after",

          sort: {
            token: 1,
          },
        }

      );


      if (!data) {

        return res.status(409).json({

          message:
            "Queue changed. Refresh and try again.",

        });

      }


      // SOCKET.IO EVENT
      // Notify patients after successful update

      notifyQueue(clinicId);


      res.json({

        success: true,

        data,

      });
    }
  );
}


// ======================================
// 15. GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {

  if (err.code === 11000) {

    return res.status(409).json({

      message: req.path.includes("register")

        ? "Email already registered."

        : req.path.includes("join")

          ? "You already have an active booking here."

          : "A consultation is already in progress.",

    });

  }


  if (
    err.name === "CastError" ||
    err.status === 400
  ) {

    return res.status(400).json({

      message: "Invalid request.",

    });

  }


  console.error("Server error:", err.message);


  res.status(500).json({

    message: "Could not process request.",

  });

});


// ======================================
// 16. EXPORT APPLICATION
// ======================================

module.exports = app;

module.exports.httpServer = server;


// ======================================
// 17. START SERVER
// ======================================

if (require.main === module) {

  if (!process.env.JWT_SECRET) {

    throw new Error(
      "Set JWT_SECRET in backend/.env"
    );

  }


  require("./config/db")().then(async () => {

    await Promise.all([

      Patient.init(),

      Clinic.init(),

    ]);


    server.listen(5000, () => {

      console.log("QueueLess running on port 5000");

      console.log("Socket.IO initialized successfully");

    });

  });

}
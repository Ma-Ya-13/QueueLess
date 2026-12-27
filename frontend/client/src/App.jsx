import { useState, useEffect } from "react";

import {
  Activity,
  ArrowRight,
  Clock,
  Users,
  Stethoscope,
  CheckCircle2,
  Ticket,
  HeartPulse,
  LogOut,
  Lock,
  Mail,
  User,
  Wifi,
  WifiOff,
} from "lucide-react";

import "./App.css";

import ClinicDashboard from "./ClinicDashboard";
import { apiRequest } from "./services/api";
import { createSocket } from "./services/socket";


// ======================================
// MAIN APPLICATION
// ======================================

function App() {

  const staff = location.hash === "#clinic";

  const base = staff
    ? "/api/clinic"
    : "/api/auth";

  const [user, setUser] = useState(null);

  const [authLoading, setAuthLoading] =
    useState(true);


  // Check current login session

  useEffect(() => {

    const checkLogin = async () => {

      try {

        const result = await apiRequest(
          base + "/me"
        );

        setUser(result.data);

      } catch {

        setUser(null);

      } finally {

        setAuthLoading(false);

      }

    };

    checkLogin();

  }, [base]);


  // Logout

  const handleLogout = async () => {

    try {

      await apiRequest(base + "/logout", {
        method: "POST",
      });

      setUser(null);

    } catch (error) {

      alert(error.message);

    }

  };


  if (authLoading) {

    return (
      <div
        className="main-container"
        style={centerStyle}
      >

        <HeartPulse size={40} />

        <h2>Loading QueueLess...</h2>

      </div>
    );

  }


  if (!user) {

    return (
      <AuthScreen
        staff={staff}
        base={base}
        onAuthenticated={setUser}
      />
    );

  }


  return (

    <div className="main-container">

      <nav className="navbar">

        <div className="brand">

          <div className="brand-icon">
            <HeartPulse size={24} />
          </div>

          <span>QueueLess</span>

        </div>


        <a
          className="portalLink"
          href={staff ? "#patient" : "#clinic"}
        >

          {staff
            ? "Patient portal"
            : "Clinic sign in"} ↗

        </a>


        <div className="navbar-user">

          <span>Hi, {user.name}</span>

          <button
            onClick={handleLogout}
            title="Logout"
            className="logout-btn"
          >

            <LogOut size={17} />

            <span>Logout</span>

          </button>

        </div>

      </nav>


      {staff ? (

        <ClinicDashboard clinic={user} />

      ) : (

        <PatientPortal user={user} />

      )}

    </div>

  );

}


// ======================================
// AUTHENTICATION SCREEN
// ======================================

function AuthScreen({
  onAuthenticated,
  staff,
  base,
}) {

  const [mode, setMode] = useState("login");

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");


  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      setLoading(true);

      setMessage("");


      // Register new account

      if (mode === "register") {

        await apiRequest(base + "/register", {

          method: "POST",

          body: JSON.stringify({
            name,
            email,
            password,
          }),

        });

      }


      // Login after registration or normal login

      const result = await apiRequest(
        base + "/login",
        {
          method: "POST",

          body: JSON.stringify({
            email,
            password,
          }),
        }
      );


      onAuthenticated(result.data);

    } catch (error) {

      setMessage(error.message);

    } finally {

      setLoading(false);

    }

  };


  return (

    <div className="auth-page">

      <div className="auth-card">

        <div className="auth-brand">

          <div className="auth-logo">

            <HeartPulse size={32} />

          </div>

          <h1>QueueLess</h1>

        </div>


        {/* ACCOUNT TYPE */}

        <div className="roles">

          {["Patient", "Clinic"].map(
            (item, i) => (

              <a
                key={item}

                aria-current={
                  staff === Boolean(i)
                    ? "page"
                    : undefined
                }

                href={"#" + item.toLowerCase()}
              >

                {item}

              </a>

            )
          )}

        </div>


        <div className="auth-heading">

          <h2>

            {mode === "login"

              ? staff
                ? "Clinic sign in"
                : "Patient sign in"

              : staff
                ? "Register your clinic"
                : "Create an account"}

          </h2>


          <p>

            {staff

              ? "Manage consultations and share your clinic code."

              : "Join a queue and follow your turn from anywhere."}

          </p>

        </div>


        <form
          onSubmit={handleSubmit}
          className="auth-form"
        >

          {/* NAME */}

          {mode === "register" && (

            <div className="auth-field">

              <label>

                {staff
                  ? "Clinic name"
                  : "Full name"}

              </label>


              <div className="auth-input-wrapper">

                <User size={18} />

                <input
                  type="text"

                  placeholder={
                    staff
                      ? "Clinic name"
                      : "Enter your name"
                  }

                  value={name}

                  onChange={(e) =>
                    setName(e.target.value)
                  }

                  required
                />

              </div>

            </div>

          )}


          {/* EMAIL */}

          <div className="auth-field">

            <label>Email address</label>

            <div className="auth-input-wrapper">

              <Mail size={18} />

              <input
                type="email"

                placeholder="Enter your email"

                value={email}

                onChange={(e) =>
                  setEmail(e.target.value)
                }

                required
              />

            </div>

          </div>


          {/* PASSWORD */}

          <div className="auth-field">

            <label>Password</label>

            <div className="auth-input-wrapper">

              <Lock size={18} />

              <input
                type="password"

                placeholder="Enter your password"

                value={password}

                onChange={(e) =>
                  setPassword(e.target.value)
                }

                minLength={8}

                required
              />

            </div>

          </div>


          {message && (

            <div className="auth-error">

              {message}

            </div>

          )}


          <button
            type="submit"
            disabled={loading}
            className="auth-submit"
          >

            {loading

              ? "Please wait..."

              : mode === "login"

                ? "Login"

                : "Create Account"}

            {!loading && <ArrowRight size={18} />}

          </button>

        </form>


        <div className="auth-switch">

          {mode === "login"

            ? "Don't have an account?"

            : "Already have an account?"}


          <button
            type="button"

            onClick={() => {

              setMode(
                mode === "login"
                  ? "register"
                  : "login"
              );

              setMessage("");

            }}
          >

            {mode === "login"
              ? "Register"
              : "Login"}

          </button>

        </div>

      </div>

    </div>

  );

}


// ======================================
// PATIENT PORTAL
// ======================================

function PatientPortal({ user }) {

  const [clinicId, setClinicId] = useState("");

  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);

  const [bookings, setBookings] = useState([]);

  const [currentBooking, setCurrentBooking] =
    useState(null);

  const [offline, setOffline] = useState(false);

  const [servingPatient, setServingPatient] =
    useState(null);

  const [myStatus, setMyStatus] = useState(null);


  // NEW SOCKET STATE

  const [connected, setConnected] =
    useState(false);

  const [bookingsLoading, setBookingsLoading] =
    useState(true);


  // ======================================
  // 1. FETCH SAVED BOOKINGS
  // ======================================

  useEffect(() => {

    let active = true;

    const fetchBookings = async () => {

      try {

        const result = await apiRequest(
          "/api/patient/my-bookings"
        );

        if (!active) return;

        setBookings(result.data);


        if (result.data.length > 0) {

          const latestActiveBooking =
            result.data.find(
              (booking) =>
                booking.status === "waiting" ||
                booking.status === "serving"
            );

          setCurrentBooking(
            latestActiveBooking ||
            result.data[0]
          );

        }

      } catch (error) {

        if (active) {
          setMessage(error.message);
        }

      } finally {

        if (active) {
          setBookingsLoading(false);
        }

      }

    };


    fetchBookings();


    return () => {

      active = false;

    };

  }, []);


  const bookingId = currentBooking?._id;

  const isActiveBooking =
    currentBooking?.status === "waiting" ||
    currentBooking?.status === "serving";


  // ======================================
  // 2. REAL-TIME PATIENT QUEUE TRACKING
  // ======================================

  useEffect(() => {

    if (!bookingId) return;


    let active = true;

    let socket = null;

    let fallbackTimer = null;

    let requestNumber = 0;

    let roomJoined = false;

    let apiHealthy = true;


    setConnected(false);

    setOffline(false);

    setMyStatus(null);

    setServingPatient(null);


    // ----------------------------------
    // Fetch latest patient status
    // ----------------------------------

    async function refreshStatus() {

      const request = ++requestNumber;

      try {

        const result = await apiRequest(
          "/api/queue/my-status?id=" +
          encodeURIComponent(bookingId)
        );


        if (
          !active ||
          request !== requestNumber
        ) {
          return;
        }


        const data = result.data;

        apiHealthy = true;

        setOffline(false);

        setMyStatus(data);

        setServingPatient(data.serving);


        // Update selected booking

        setCurrentBooking((previous) => {

          if (
            !previous ||
            previous._id !== bookingId
          ) {
            return previous;
          }

          return {

            ...previous,

            status: data.status,

            token: data.token,

          };

        });


        // Update booking history

        setBookings((previous) =>

          previous.map((booking) =>

            booking._id === bookingId

              ? {
                  ...booking,
                  status: data.status,
                  token: data.token,
                }

              : booking

          )

        );


        // Stop polling when live updates work

        if (
          roomJoined ||
          data.status === "completed" ||
          data.status === "cancelled" ||
          !isActiveBooking
        ) {

          stopFallback();

        }

      } catch (error) {

        if (
          !active ||
          request !== requestNumber
        ) {
          return;
        }

        console.error(
          "Patient status update failed:",
          error.message
        );

        apiHealthy = false;

        setOffline(true);

        startFallback();

      }

    }


    // ----------------------------------
    // Fallback polling
    // ----------------------------------

    function startFallback() {

      if (!active || fallbackTimer !== null) {
        return;
      }

      fallbackTimer = setInterval(() => {

        refreshStatus();

      }, 10000);

    }


    function stopFallback() {

      if (fallbackTimer !== null) {

        clearInterval(fallbackTimer);

        fallbackTimer = null;

      }

    }


    // Fetch current status immediately

    refreshStatus();


    // Completed or cancelled bookings
    // do not need a live socket

    if (!isActiveBooking) {

      return () => {

        active = false;

        stopFallback();

      };

    }


    // ----------------------------------
    // Create patient socket
    // ----------------------------------

    socket = createSocket("patient");


    // Keep fallback available until the
    // server confirms room membership

    startFallback();


    // ----------------------------------
    // Join clinic room
    // ----------------------------------

    function handleConnect() {

      if (!active) return;

      console.log(
        "Patient connected:",
        socket.id
      );


      const connectionId = socket.id;


      socket.timeout(5000).emit(

        "joinClinic",

        bookingId,

        (error, response) => {

          if (
            !active ||
            !socket.connected ||
            socket.id !== connectionId
          ) {
            return;
          }


          if (error || !response?.success) {

            console.error(
              "Unable to join clinic room"
            );

            roomJoined = false;

            setConnected(false);

            startFallback();

            refreshStatus();

            return;

          }


          console.log(
            "Successfully joined clinic room"
          );


          roomJoined = true;

          setConnected(true);


          if (apiHealthy) {

            stopFallback();

          }


          // Fetch any changes missed
          // during connection or reconnection

          refreshStatus();

        }

      );

    }


    // ----------------------------------
    // Receive real-time queue update
    // ----------------------------------

    function handleQueueUpdate() {

      if (!active) return;

      console.log(
        "Patient received queueUpdated event"
      );

      refreshStatus();

    }


    // ----------------------------------
    // Handle disconnection
    // ----------------------------------

    function handleDisconnect(reason) {

      if (!active) return;

      console.log(
        "Patient disconnected:",
        reason
      );

      roomJoined = false;

      setConnected(false);

      startFallback();

    }


    // ----------------------------------
    // Handle socket errors
    // ----------------------------------

    function handleConnectError(error) {

      if (!active) return;

      console.error(
        "Patient socket error:",
        error.message
      );

      roomJoined = false;

      setConnected(false);

      startFallback();

    }


    // ----------------------------------
    // Register socket event listeners
    // ----------------------------------

    socket.on(
      "connect",
      handleConnect
    );

    socket.on(
      "queueUpdated",
      handleQueueUpdate
    );

    socket.on(
      "disconnect",
      handleDisconnect
    );

    socket.on(
      "connect_error",
      handleConnectError
    );


    // Establish connection

    socket.connect();


    // ----------------------------------
    // Cleanup
    // ----------------------------------

    return () => {

      active = false;

      stopFallback();


      socket.off(
        "connect",
        handleConnect
      );

      socket.off(
        "queueUpdated",
        handleQueueUpdate
      );

      socket.off(
        "disconnect",
        handleDisconnect
      );

      socket.off(
        "connect_error",
        handleConnectError
      );

      socket.disconnect();

    };

  }, [bookingId, isActiveBooking]);


  // ======================================
  // 3. JOIN QUEUE
  // ======================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      setLoading(true);

      setMessage("");


      const result = await apiRequest(
        "/api/queue/join-account",
        {
          method: "POST",

          body: JSON.stringify({
            clinicId,
          }),
        }
      );


      const newBooking = result.data;


      setMessage(
        "You have successfully joined the queue!"
      );


      setConnected(false);

      setMyStatus(null);

      setServingPatient(null);

      setCurrentBooking(newBooking);


      setBookings((previous) => [
        newBooking,
        ...previous,
      ]);


      setClinicId("");

    } catch (error) {

      setMessage(error.message);

    } finally {

      setLoading(false);

    }

  };


  // ======================================
  // 4. PATIENT STATUS
  // ======================================

  const isServing =
    myStatus?.status === "serving";


  const getStatusText = () => {

    if (!myStatus) {

      return offline
        ? "Unable to load status"
        : "Loading status...";

    }


    switch (myStatus.status) {

      case "waiting":
        return "Waiting in queue";

      case "serving":
        return "It's your turn!";

      case "completed":
        return "Consultation completed";

      case "cancelled":
        return "Booking cancelled";

      case "skipped":
        return "Patient skipped";

      default:
        return "Unknown status";

    }

  };


  // ======================================
  // 5. PATIENT INTERFACE
  // ======================================

  return (

    <main className="patient-page">

      {/* HERO SECTION */}

      <section className="hero-section">

        <div className="hero-content">

          <div className="eyebrow">

            <Activity size={16} />

            SMART QUEUE MANAGEMENT

          </div>


          <h1>

            Healthcare without

            <br />

            <span>the waiting.</span>

          </h1>


          <p>

            Book your place in the queue,
            track your turn and spend less
            time waiting at the clinic.

          </p>


          <div className="hero-features">

            <div>

              <CheckCircle2 size={18} />

              Easy registration

            </div>

            <div>

              <CheckCircle2 size={18} />

              Live queue updates

            </div>

            <div>

              <CheckCircle2 size={18} />

              Less waiting

            </div>

          </div>

        </div>


        <div className="hero-illustration">

          <div className="illustration-circle">

            <Stethoscope
              size={100}
              strokeWidth={1.2}
            />

          </div>


          <div className="floating-card">

            <div className="floating-icon">

              <Clock size={20} />

            </div>

            <div>

              <strong>Real-time updates</strong>

              <span>
                Know when it's your turn
              </span>

            </div>

          </div>

        </div>

      </section>


      {/* PATIENT WORKSPACE */}

      <section className="patient-workspace">

        {/* JOIN QUEUE CARD */}

        <div className="registration-card">

          <div className="section-heading">

            <div className="heading-icon">

              <Ticket size={22} />

            </div>

            <div>

              <h2>Join the queue</h2>

              <p>

                Welcome, {user.name}!
                Select your clinic.

              </p>

            </div>

          </div>


          <form onSubmit={handleSubmit}>

            <label>Clinic code</label>

            <input
              type="text"

              placeholder="Code from clinic, e.g. QL-7A42D3B980"

              value={clinicId}

              onChange={(e) =>
                setClinicId(e.target.value)
              }

              required
            />


            <button
              className="primary-btn"
              type="submit"
              disabled={
                loading || bookingsLoading
              }
            >

              {loading
                ? "Joining..."
                : "Join Queue"}

              {!loading && (
                <ArrowRight size={18} />
              )}

            </button>

          </form>


          {message && (

            <div className="message-box">

              {message}

            </div>

          )}


          <p className="form-note">

            Your account details will be
            used automatically.

          </p>


          {/* SAVED BOOKINGS */}

          <div style={{ marginTop: "28px" }}>

            <h3>

              Your saved bookings
              {" "}({bookings.length})

            </h3>


            {bookingsLoading ? (

              <p>Loading bookings...</p>

            ) : bookings.length === 0 ? (

              <p>No bookings yet.</p>

            ) : (

              bookings.map((booking) => (

                <button
                  key={booking._id}

                  onClick={() => {

                    if (
                      currentBooking?._id ===
                      booking._id
                    ) {
                      return;
                    }

                    setConnected(false);

                    setCurrentBooking(booking);

                    setMyStatus(null);

                    setServingPatient(null);

                    setMessage("");

                  }}

                  style={{

                    ...bookingButtonStyle,

                    border:

                      currentBooking?._id ===
                      booking._id

                        ? "2px solid #2563eb"

                        : "1px solid #e2e8f0",

                  }}
                >

                  <span>

                    <strong>
                      {booking.clinicId}
                    </strong>

                    <br />

                    <small>

                      Token #{booking.token}

                    </small>

                  </span>

                  <span>

                    {booking.status}

                  </span>

                </button>

              ))

            )}

          </div>

        </div>


        {/* QUEUE STATUS CARD */}

        <div className="queue-card">

          {!currentBooking ? (

            <div className="empty-state">

              <div className="empty-icon">

                <Users size={38} />

              </div>

              <h2>Your queue status</h2>

              <p>

                Join a clinic queue to see
                your token and track your
                position here.

              </p>

            </div>

          ) : (

            <>

              <div className="queue-card-header">

                <div>

                  <span className="small-label">

                    YOUR QUEUE STATUS

                  </span>

                  <h2>Your queue progress</h2>

                </div>


                {/* ACTUAL CONNECTION STATUS */}

                {isActiveBooking ? (

                  <span
                    className="live-badge"

                    style={{

                      color:

                        connected && !offline

                          ? "#168A65"

                          : "#B7791F",

                      background:

                        connected && !offline

                          ? "#E8F8F1"

                          : "#FFF4DB",

                    }}
                  >

                    {connected && !offline ? (

                      <>

                        <Wifi size={14} />

                        Live

                      </>

                    ) : (

                      <>

                        <WifiOff size={14} />

                        Syncing

                      </>

                    )}

                  </span>

                ) : (

                  <span className="live-badge">

                    Closed

                  </span>

                )}

              </div>


              {/* TOKEN NUMBER */}

              <div className="token-display">

                <span>YOUR TOKEN NUMBER</span>

                <h1>{currentBooking.token}</h1>

                <span className="token-caption">

                  {isServing

                    ? "Please proceed to the doctor"

                    : "Keep this number handy"}

                </span>

              </div>


              {/* QUEUE STATISTICS */}

              <div className="queue-stats">

                <div className="stat-box">

                  <Users size={20} />

                  <span>People ahead</span>

                  <strong>

                    {myStatus
                      ? myStatus.peopleAhead
                      : "--"}

                  </strong>

                </div>


                <div className="stat-box">

                  <Clock size={20} />

                  <span>Estimated wait</span>

                  <strong>

                    {myStatus

                      ? `${myStatus.estimatedWaitMinutes} min`

                      : "--"}

                  </strong>

                </div>

              </div>


              {/* CURRENTLY SERVING */}

              {isActiveBooking && (

                <div className="serving-info">

                  <div className="serving-icon">

                    <Activity size={20} />

                  </div>

                  <div>

                    <span>CURRENTLY SERVING</span>

                    <strong>

                      {servingPatient

                        ? `Token ${servingPatient.token}`

                        : "No patient being served"}

                    </strong>

                  </div>

                </div>

              )}


              {/* PERSONAL STATUS */}

              <div className="my-status">

                <span className="small-label">

                  YOUR STATUS

                </span>

                <strong
                  className={
                    isServing
                      ? "serving-text"
                      : ""
                  }
                >

                  {getStatusText()}

                </strong>

              </div>


              {/* REAL-TIME UPDATE MESSAGE */}

              <p className="refresh-note">

                <Activity size={14} />

                {offline

                  ? "Update failed. Retrying automatically..."

                  : !isActiveBooking

                    ? "This booking is closed."

                    : connected

                      ? "Real-time updates enabled"

                      : "Connecting to live updates. Refreshing every 10 seconds."}

              </p>


              {isActiveBooking && (

                <p className="form-note">

                  Waiting time is an estimate
                  based on 5 minutes per patient.

                </p>

              )}

            </>

          )}

        </div>

      </section>


      {/* FOOTER */}

      <footer className="footer">

        <div className="brand">

          <HeartPulse size={25} />

          QueueLess

        </div>

        <span>

          Keep this page open to follow
          your turn.

        </span>

      </footer>

    </main>

  );

}


// ======================================
// INLINE STYLES
// ======================================

const centerStyle = {

  minHeight: "100vh",

  display: "flex",

  flexDirection: "column",

  alignItems: "center",

  justifyContent: "center",

  gap: "12px",

};


const bookingButtonStyle = {

  width: "100%",

  padding: "12px",

  marginTop: "10px",

  borderRadius: "9px",

  background: "#eaf4ff",

  color: "#174373",

  display: "flex",

  justifyContent: "space-between",

  alignItems: "center",

  textAlign: "left",

  cursor: "pointer",

};


export default App;
import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  Copy,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Wifi,
  WifiOff,
} from "lucide-react";

import { apiRequest } from "./services/api";
import { createSocket } from "./services/socket";


export default function ClinicDashboard({ clinic }) {

  // ======================================
  // 1. EXISTING STATES
  // ======================================

  const [queue, setQueue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [history, setHistory] = useState(false);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);


  // ======================================
  // 2. SOCKET CONNECTION STATE
  // ======================================

  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);

  const revision = useRef(0);


  // ======================================
  // 3. FETCH LATEST QUEUE
  // ======================================

  const refresh = useCallback(async () => {

    const ticket = ++revision.current;

    try {

      const { data } = await apiRequest(
        "/api/queue"
      );

      if (ticket === revision.current) {

        setQueue(data);

        setOffline(false);

      }

    } catch (error) {

      console.error(
        "Queue fetching failed:",
        error.message
      );

      if (ticket === revision.current) {

        setOffline(true);

      }

    }

  }, []);


  // ======================================
  // 4. SOCKET.IO CONNECTION
  // ======================================

  useEffect(() => {

    // Initially load queue

    refresh();


    // Create clinic socket

    const socket = createSocket("clinic");

    socketRef.current = socket;


    // Successful connection

    const handleConnect = () => {

      console.log(
        "Clinic socket connected:",
        socket.id
      );

      setConnected(true);

      // Fetch latest queue after reconnection

      refresh();

    };


    // Receive queue update from backend

    const handleQueueUpdate = () => {

      console.log(
        "Real-time queue update received"
      );

      refresh();

    };


    // Handle disconnection

    const handleDisconnect = (reason) => {

      console.log(
        "Clinic socket disconnected:",
        reason
      );

      setConnected(false);

    };


    // Handle connection errors

    const handleConnectError = (error) => {

      console.error(
        "Socket connection failed:",
        error.message
      );

      setConnected(false);

    };


    // Register event listeners

    socket.on("connect", handleConnect);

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


    // Cleanup when component unmounts

    return () => {

      socket.off("connect", handleConnect);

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

      socketRef.current = null;

      revision.current++;

    };

  }, [refresh, clinic.clinicId]);


  // ======================================
  // 5. FALLBACK POLLING
  // ======================================

  useEffect(() => {

    // No polling when socket and API are healthy

    if (connected && !offline) {
      return;
    }


    // Poll only when real-time updates fail

    const timer = setInterval(() => {

      refresh();

    }, 10000);


    return () => {

      clearInterval(timer);

    };

  }, [connected, offline, refresh]);


  // ======================================
  // 6. QUEUE ACTIONS
  // ======================================

  async function act(action, visit) {

    if (
      action === "cancel" &&
      !window.confirm(
        "Cancel token #" + visit.token + "?"
      )
    ) {
      return;
    }


    if (
      action === "skip" &&
      !window.confirm(
        "Move this patient to the end with a new token?"
      )
    ) {
      return;
    }


    setBusy(true);

    setError("");


    try {

      await apiRequest(
        "/api/queue/" + action,
        {
          method: "POST",

          body: JSON.stringify({
            id: visit?._id,
          }),
        }
      );


      // If socket is unavailable,
      // manually fetch latest queue

      if (!socketRef.current?.connected) {

        await refresh();

      }

    } catch (error) {

      setError(error.message);

      await refresh();

    } finally {

      setBusy(false);

    }

  }


  // ======================================
  // 7. QUEUE DATA
  // ======================================

  const {

    waiting = [],

    serving,

    completed = [],

  } = queue || {};


  // ======================================
  // 8. SEARCH FUNCTIONALITY
  // ======================================

  const rows = (
    history ? completed : waiting
  ).filter((patient) =>

    (
      patient.patientName +
      " #" +
      patient.token
    )
      .toLowerCase()
      .includes(
        search.trim().toLowerCase()
      )

  );


  // ======================================
  // 9. DASHBOARD UI
  // ======================================

  return (

    <main className="desk">

      <header>

        <div>

          <small>CLINIC DASHBOARD</small>

          <h1>{clinic.name}</h1>


          {/* LIVE CONNECTION INDICATOR */}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              marginTop: "8px",
              fontSize: "13px",
              fontWeight: "600",

              color:
                connected && !offline
                  ? "#168A65"
                  : "#C58A26",
            }}
          >

            {connected && !offline ? (

              <>

                <Wifi size={16} />

                Live updates connected

              </>

            ) : (

              <>

                <WifiOff size={16} />

                {offline
                  ? "Retrying queue updates..."
                  : "Connecting to live updates..."}

              </>

            )}

          </div>

        </div>


        {/* COPY CLINIC CODE */}

        <button

          onClick={async () => {

            try {

              await navigator.clipboard.writeText(
                clinic.clinicId
              );

              setCopied(true);

              setTimeout(() => {

                setCopied(false);

              }, 2000);

            } catch {

              setError(
                "Select and copy the code manually."
              );

            }

          }}

        >

          <Copy size={16} />

          {copied
            ? "Copied"
            : "Clinic code"}

          {" · "}

          {clinic.clinicId}

        </button>

      </header>


      {/* ERROR MESSAGES */}

      {error && (

        <p role="alert">

          {error}

        </p>

      )}


      {offline && (

        <p role="alert">

          Unable to fetch the latest queue.
          Retrying automatically...

        </p>

      )}


      {queue ? (

        <>

          {/* ==================================
              CURRENT CONSULTATION
          ================================== */}

          <section className="consult">

            <div>

              <small>NOW SERVING</small>

              <h2>

                {serving

                  ? "#" +
                    serving.token +
                    " · " +
                    serving.patientName

                  : "Ready for the next patient"}

              </h2>


              <p>

                {waiting.length} waiting

                {waiting.length > 0 &&

                  " · Next token #" +
                  waiting[0].token}

              </p>

            </div>


            {/* DOCTOR ACTION BUTTONS */}

            <div className="actions">

              {serving ? (

                <>

                  <button

                    disabled={busy || offline}

                    onClick={() =>
                      act("skip", serving)
                    }

                  >

                    Move to end

                  </button>


                  <button

                    disabled={busy || offline}

                    onClick={() =>
                      act("complete", serving)
                    }

                  >

                    <CheckCircle2 size={18} />

                    Complete visit

                  </button>

                </>

              ) : (

                <button

                  disabled={
                    busy ||
                    offline ||
                    !waiting.length
                  }

                  onClick={() => act("next")}

                >

                  Call next

                  <ArrowRight size={18} />

                </button>

              )}

            </div>

          </section>


          {/* ==================================
              PATIENT LIST
          ================================== */}

          <section className="roster">

            <header>

              <div className="roles">

                {["Waiting", "Completed"].map(
                  (label, i) => (

                    <button

                      key={label}

                      aria-pressed={
                        history === Boolean(i)
                      }

                      onClick={() => {

                        setHistory(Boolean(i));

                        setSearch("");

                      }}

                    >

                      {label}

                    </button>

                  )
                )}

              </div>


              {/* SEARCH BAR */}

              <input

                type="search"

                aria-label="Find patient"

                placeholder="Search name or token"

                value={search}

                onChange={(e) =>
                  setSearch(e.target.value)
                }

              />

            </header>


            {/* EMPTY STATE */}

            {!rows.length && (

              <p className="empty">

                {search

                  ? "No matching patients"

                  : history

                  ? "No completed visits yet"

                  : "No one is waiting. Share your clinic code to get started."}

              </p>

            )}


            {/* PATIENT ROWS */}

            {rows.map((patient) => (

              <article key={patient._id}>

                <strong>

                  #{patient.token}

                </strong>


                <b>

                  {patient.patientName}

                </b>


                {history ? (

                  <time>

                    {new Date(
                      patient.updatedAt
                    ).toLocaleString()}

                  </time>

                ) : (

                  <button

                    disabled={busy || offline}

                    onClick={() =>
                      act("cancel", patient)
                    }

                  >

                    Cancel

                  </button>

                )}

              </article>

            ))}

          </section>

        </>

      ) : (

        !offline && <p>Loading queue…</p>

      )}


      {/* ==================================
          FOOTER
      ================================== */}

      <footer>

        {history

          ? "Latest 50 completed visits"

          : connected && !offline

          ? "Real-time updates enabled"

          : "Fallback refresh every 10 seconds"}


        <button onClick={refresh}>

          <RefreshCw size={15} />

          Refresh

        </button>

      </footer>

    </main>

  );

}
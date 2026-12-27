import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

export const createSocket = (role) => {

    const socket = io(SOCKET_URL, {

        withCredentials: true,

        autoConnect: false,

        auth: {
            role: role
        },

        reconnection: true,

        reconnectionAttempts: Infinity,

        reconnectionDelay: 1000

    });


    // Successful connection

    socket.on("connect", () => {

        console.log("Socket connected:", socket.id);

    });


    // Connection failure

    socket.on("connect_error", (error) => {

        console.error(
            "Socket connection error:",
            error.message
        );

    });


    // Disconnection

    socket.on("disconnect", (reason) => {

        console.log("Socket disconnected:", reason);

    });


    return socket;
};
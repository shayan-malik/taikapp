import { io } from "socket.io-client";
import api from "./api";

const socket = io(import.meta.env.VITE_SOCKET_URL, {
  autoConnect: false,
  // Gets a fresh token on every connect and reconnect
  auth: (cb) => {
    api
      .get("/socket-token")
      .then((res) => cb({ token: res.data.token }))
      .catch(() => cb({}));
  },
});

export default socket;
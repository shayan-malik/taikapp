import { io } from "socket.io-client";
import api from "./api";

const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
  autoConnect: false,
  auth: (cb) => {
    api
      .get("/socket-token")
      .then((res) => cb({ token: res.data.token }))
      .catch(() => cb({}));
  },
});

export default socket;
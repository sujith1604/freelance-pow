import { io } from "socket.io-client";

// Lazy singleton — connect once, reuse everywhere
let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io("http://localhost:3001", {
      autoConnect: false,
      reconnection: true,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
};

export default getSocket;

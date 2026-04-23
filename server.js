const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

const rooms = new Map();

app.use(express.static(path.join(__dirname, "public")));

function ensureRoom(roomName) {
  if (!rooms.has(roomName)) {
    rooms.set(roomName, new Map());
  }

  return rooms.get(roomName);
}

function getUsers(roomName) {
  const room = rooms.get(roomName);
  if (!room) {
    return [];
  }

  return Array.from(room.values()).map((user) => user.username);
}

io.on("connection", (socket) => {
  socket.on("join-room", ({ username, roomName }) => {
    const cleanUsername = String(username || "").trim().slice(0, 24);
    const cleanRoomName = String(roomName || "").trim().slice(0, 24);

    if (!cleanUsername || !cleanRoomName) {
      socket.emit("join-error", "Username and room are required.");
      return;
    }

    const room = ensureRoom(cleanRoomName);

    socket.data.username = cleanUsername;
    socket.data.roomName = cleanRoomName;

    room.set(socket.id, { username: cleanUsername });
    socket.join(cleanRoomName);

    socket.emit("room-joined", {
      username: cleanUsername,
      roomName: cleanRoomName,
      users: getUsers(cleanRoomName)
    });

    socket.to(cleanRoomName).emit("system-message", {
      text: `${cleanUsername} joined the room.`,
      timestamp: new Date().toISOString()
    });

    io.to(cleanRoomName).emit("room-users", getUsers(cleanRoomName));
  });

  socket.on("chat-message", ({ text }) => {
    const roomName = socket.data.roomName;
    const username = socket.data.username;
    const messageText = String(text || "").trim();

    if (!roomName || !username || !messageText) {
      return;
    }

    io.to(roomName).emit("chat-message", {
      id: socket.id,
      username,
      text: messageText.slice(0, 500),
      timestamp: new Date().toISOString()
    });
  });

  socket.on("disconnect", () => {
    const { roomName, username } = socket.data;

    if (!roomName || !username || !rooms.has(roomName)) {
      return;
    }

    const room = rooms.get(roomName);
    room.delete(socket.id);

    if (room.size === 0) {
      rooms.delete(roomName);
      return;
    }

    socket.to(roomName).emit("system-message", {
      text: `${username} left the room.`,
      timestamp: new Date().toISOString()
    });

    io.to(roomName).emit("room-users", getUsers(roomName));
  });
});

server.listen(PORT, () => {
  console.log(`Real-time chat server running at http://localhost:${PORT}`);
});

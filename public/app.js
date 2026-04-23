const socket = io();

const joinPanel = document.getElementById("joinPanel");
const chatPanel = document.getElementById("chatPanel");
const joinForm = document.getElementById("joinForm");
const messageForm = document.getElementById("messageForm");
const usernameInput = document.getElementById("usernameInput");
const roomInput = document.getElementById("roomInput");
const joinError = document.getElementById("joinError");
const roomTitle = document.getElementById("roomTitle");
const userCount = document.getElementById("userCount");
const usersList = document.getElementById("usersList");
const messages = document.getElementById("messages");
const messageInput = document.getElementById("messageInput");

let currentUsername = "";

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
}

function appendMessage({ username, text, timestamp, own = false, system = false }) {
  const article = document.createElement("article");
  article.className = `message${own ? " own" : ""}${system ? " system" : ""}`;

  const meta = document.createElement("div");
  meta.className = "message-meta";

  if (!system) {
    const user = document.createElement("span");
    user.className = "message-user";
    user.textContent = username;
    meta.appendChild(user);
  }

  const time = document.createElement("span");
  time.textContent = formatTime(timestamp);
  meta.appendChild(time);

  const body = document.createElement("p");
  body.className = "message-text";
  body.textContent = text;

  article.append(meta, body);
  messages.appendChild(article);
  messages.scrollTop = messages.scrollHeight;
}

function renderUsers(users) {
  usersList.innerHTML = "";
  userCount.textContent = `${users.length} ${users.length === 1 ? "person" : "people"} online`;

  users.forEach((user) => {
    const item = document.createElement("li");
    item.textContent = user === currentUsername ? `${user} (you)` : user;
    usersList.appendChild(item);
  });
}

joinForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const username = usernameInput.value.trim();
  const roomName = roomInput.value.trim();

  if (!username || !roomName) {
    joinError.textContent = "Please enter both your name and a room.";
    return;
  }

  currentUsername = username;
  joinError.textContent = "";
  socket.emit("join-room", { username, roomName });
});

messageForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (!text) {
    return;
  }

  socket.emit("chat-message", { text });
  messageInput.value = "";
  messageInput.focus();
});

socket.on("join-error", (errorMessage) => {
  joinError.textContent = errorMessage;
});

socket.on("room-joined", ({ username, roomName, users }) => {
  currentUsername = username;
  roomTitle.textContent = roomName;
  renderUsers(users);
  joinPanel.classList.add("hidden");
  chatPanel.classList.remove("hidden");
  messages.innerHTML = "";
  appendMessage({
    text: `Welcome to ${roomName}. Start the conversation.`,
    timestamp: new Date().toISOString(),
    system: true
  });
  messageInput.focus();
});

socket.on("room-users", (users) => {
  renderUsers(users);
});

socket.on("system-message", ({ text, timestamp }) => {
  appendMessage({ text, timestamp, system: true });
});

socket.on("chat-message", ({ username, text, timestamp }) => {
  appendMessage({
    username,
    text,
    timestamp,
    own: username === currentUsername
  });
});

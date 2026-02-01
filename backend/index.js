const express = require("express");
const { Expo } = require("expo-server-sdk");
const cors = require("cors");
const bodyParser = require("body-parser");

const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

const expo = new Expo();

app.use(cors());
app.use(bodyParser.json());

// Log all requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("chat message", (msg) => {
    console.log("Message received:", msg);
    io.emit("chat message", msg);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

const fs = require("fs");
const path = require("path");

const TOKENS_FILE = path.join(__dirname, "tokens.json");

// Helper to get tokens
const getTokens = () => {
  if (!fs.existsSync(TOKENS_FILE)) {
    return [];
  }
  const data = fs.readFileSync(TOKENS_FILE);
  return JSON.parse(data);
};

// Helper to save token
const saveToken = (token) => {
  const tokens = getTokens();
  if (!tokens.includes(token)) {
    tokens.push(token);
    fs.writeFileSync(TOKENS_FILE, JSON.stringify(tokens));
  }
};

app.post("/register-token", (req, res) => {
  const { token } = req.body;
  if (token && Expo.isExpoPushToken(token)) {
    saveToken(token);
    console.log("Token registered:", token);
    res.json({ status: "ok" });
  } else {
    res.status(400).json({ status: "error", message: "Invalid token" });
  }
});

app.post("/broadcast", async (req, res) => {
  const { title, body, data } = req.body;
  const tokens = getTokens();

  if (tokens.length === 0) {
    return res.json({ status: "warning", message: "No tokens registered" });
  }

  const messages = tokens.map((token) => ({
    to: token,
    sound: "default",
    title: title || "Broadcast",
    body: body || "New broadcast message",
    data: data || {},
  }));

  const chunks = expo.chunkPushNotifications(messages);
  const ticketChunks = [];

  try {
    for (const chunk of chunks) {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      ticketChunks.push(...tickets);
    }
    console.log(`Broadcast sent to ${tokens.length} devices`);
    res.json({ status: "sent", tickets: ticketChunks });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error sending broadcast" });
  }
});

app.post("/send-notification", async (req, res) => {
  const { token, title, body, data } = req.body;

  if (!Expo.isExpoPushToken(token)) {
    console.error(`Invalid Expo Push Token: ${token}`);
    return res.status(400).send({ error: "Invalid Expo Push Token" });
  }

  const messages = [
    {
      to: token,
      sound: "default",
      title: title || "Test Notification",
      body: body || "This is a test notification",
      data: data || {},
    },
  ];

  try {
    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];
    for (const chunk of chunks) {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    }
    console.log("Notification sent successfully");
    res.send({ status: "sent", tickets });
  } catch (error) {
    console.error(error);
    res.status(500).send({ error: "Error sending notification" });
  }
});

const PORT = 3000;
server.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

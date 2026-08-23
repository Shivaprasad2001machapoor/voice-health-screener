import express from "express";
import cors from "cors";
import http from "http";

import { PORT, CLIENT_URL } from "./config/env.js";
import { setupCallWebSocket } from "./websocket/callHandler.js";

const app = express();

app.use(
  cors({
    origin: CLIENT_URL,
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "OK",
    message: "Voice Health Screener backend is running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Voice Health Screener server is running",
  });
});

const server = http.createServer(app);

setupCallWebSocket(server);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`
========================================
Voice Health Screener Backend
========================================
HTTP:      ${PORT}
WebSocket: /ws
========================================
  `);
});
import { WebSocketServer } from "ws";

import { getAIResponse } from "../services/llmService.js";
import { generateHealthReport } from "../services/reportService.js";

export function setupCallWebSocket(server) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
  });

  wss.on("connection", (ws) => {
    console.log("WebSocket client connected");

    const session = {
      transcriptHistory: [],
      isProcessing: false,
      callStarted: false,
    };

    // --------------------------------------------------
    // CONNECTION STATUS
    // --------------------------------------------------

    ws.send(
      JSON.stringify({
        event: "STATUS",
        data: "CONNECTED",
      })
    );

    // --------------------------------------------------
    // RECEIVE WEBSOCKET MESSAGES
    // --------------------------------------------------

    ws.on("message", async (message) => {
      try {
        const payload = JSON.parse(
          message.toString()
        );

        console.log(
          "WebSocket message received:",
          payload
        );

        switch (payload.event) {
          case "START_CALL":
            await handleStartCall(
              ws,
              session
            );
            break;

          case "USER_TRANSCRIPT":
            await handleUserTranscript(
              ws,
              session,
              payload.text
            );
            break;

          case "END_CALL":
            await handleEndCall(
              ws,
              session
            );
            break;

          default:
            console.warn(
              "Unknown WebSocket event:",
              payload.event
            );

            sendError(
              ws,
              `Unknown event: ${payload.event}`
            );
        }
      } catch (error) {
        console.error(
          "WebSocket message error:",
          error
        );

        sendError(
          ws,
          "Failed to process request."
        );
      }
    });

    // --------------------------------------------------
    // CONNECTION CLOSED
    // --------------------------------------------------

    ws.on("close", () => {
      console.log(
        "WebSocket client disconnected"
      );

      session.isProcessing = false;
    });

    // --------------------------------------------------
    // WEBSOCKET ERROR
    // --------------------------------------------------

    ws.on("error", (error) => {
      console.error(
        "WebSocket connection error:",
        error
      );
    });
  });

  console.log(
    "WebSocket server initialized"
  );
}

// ======================================================
// START CALL
// ======================================================

async function handleStartCall(
  ws,
  session
) {
  try {
    session.transcriptHistory = [];
    session.isProcessing = false;
    session.callStarted = true;

    const welcomeMessage =
      "Hello. I will help collect some basic health information. What is your name?";

    session.transcriptHistory.push({
      role: "assistant",
      content: welcomeMessage,
    });

    sendMessage(ws, {
      event: "AGENT_TEXT",
      text: welcomeMessage,
    });

    sendMessage(ws, {
      event: "STATUS",
      data: "IDLE",
    });

    console.log(
      "Call started"
    );
  } catch (error) {
    console.error(
      "Start call error:",
      error
    );

    sendError(
      ws,
      "Unable to start the call."
    );
  }
}

// ======================================================
// USER TRANSCRIPT
// ======================================================

async function handleUserTranscript(
  ws,
  session,
  text
) {
  if (
    !text ||
    typeof text !== "string" ||
    !text.trim()
  ) {
    console.log(
      "Ignoring empty transcript."
    );

    return;
  }

  if (!session.callStarted) {
    sendError(
      ws,
      "Please start the call first."
    );

    return;
  }

  if (session.isProcessing) {
    console.log(
      "AI request already processing. Ignoring duplicate transcript."
    );

    return;
  }

  session.isProcessing = true;

  const userText =
    text.trim();

  try {
    console.log(
      "========================================"
    );

    console.log(
      "USER TRANSCRIPT:",
      userText
    );

    console.log(
      "========================================"
    );

    // ----------------------------------------------
    // Add user message to conversation
    // ----------------------------------------------

    session.transcriptHistory.push({
      role: "user",
      content: userText,
    });

    // ----------------------------------------------
    // Tell frontend AI is thinking
    // ----------------------------------------------

    sendMessage(ws, {
      event: "STATUS",
      data: "THINKING",
    });

    // ----------------------------------------------
    // Send conversation to AI
    // ----------------------------------------------

    console.log(
      "Sending conversation to OpenRouter..."
    );

    const agentReply =
      await getAIResponse(
        session.transcriptHistory
      );

    // ----------------------------------------------
    // Check AI error
    // ----------------------------------------------

    if (
      !agentReply ||
      agentReply === "AI_ERROR"
    ) {
      console.error(
        "AI failed to generate a response."
      );

      sendError(
        ws,
        "AI service could not process the request. Check the server console."
      );

      sendMessage(ws, {
        event: "STATUS",
        data: "IDLE",
      });

      return;
    }

    // ----------------------------------------------
    // Save AI response
    // ----------------------------------------------

    session.transcriptHistory.push({
      role: "assistant",
      content: agentReply,
    });

    console.log(
      "AI response:",
      agentReply
    );

    // ----------------------------------------------
    // Send AI response to frontend
    // ----------------------------------------------

    sendMessage(ws, {
      event: "AGENT_TEXT",
      text: agentReply,
    });

    // ----------------------------------------------
    // AI finished
    // ----------------------------------------------

    sendMessage(ws, {
      event: "STATUS",
      data: "IDLE",
    });
  } catch (error) {
    console.error(
      "========================================"
    );

    console.error(
      "AI RESPONSE ERROR"
    );

    console.error(
      "========================================"
    );

    console.error(
      "Error message:",
      error.message
    );

    console.error(
      "Full error:",
      error
    );

    console.error(
      "========================================"
    );

    sendError(
      ws,
      "AI service could not process the request."
    );

    sendMessage(ws, {
      event: "STATUS",
      data: "IDLE",
    });
  } finally {
    session.isProcessing = false;
  }
}

// ======================================================
// END CALL
// ======================================================

async function handleEndCall(
  ws,
  session
) {
  if (!session.callStarted) {
    sendError(
      ws,
      "No active call."
    );

    return;
  }

  if (session.isProcessing) {
    sendError(
      ws,
      "Please wait for the current response to finish."
    );

    return;
  }

  session.isProcessing = true;

  try {
    console.log(
      "========================================"
    );

    console.log(
      "ENDING CALL"
    );

    console.log(
      "========================================"
    );

    sendMessage(ws, {
      event: "STATUS",
      data: "GENERATING_REPORT",
    });

    // ----------------------------------------------
    // Generate health report
    // ----------------------------------------------

    const report =
      await generateHealthReport(
        session.transcriptHistory
      );

    console.log(
      "Health report generated:",
      report
    );

    // ----------------------------------------------
    // Send report to frontend
    // ----------------------------------------------

    sendMessage(ws, {
      event: "FINAL_REPORT",
      report,
    });

    // ----------------------------------------------
    // End call
    // ----------------------------------------------

    sendMessage(ws, {
      event: "CALL_ENDED",
    });

    sendMessage(ws, {
      event: "STATUS",
      data: "IDLE",
    });

    session.callStarted = false;
  } catch (error) {
    console.error(
      "Health report generation error:",
      error
    );

    sendError(
      ws,
      "Unable to generate the health report."
    );

    sendMessage(ws, {
      event: "STATUS",
      data: "IDLE",
    });
  } finally {
    session.isProcessing = false;
  }
}

// ======================================================
// SEND MESSAGE HELPER
// ======================================================

function sendMessage(
  ws,
  data
) {
  try {
    if (
      ws.readyState === 1
    ) {
      ws.send(
        JSON.stringify(data)
      );
    }
  } catch (error) {
    console.error(
      "Failed to send WebSocket message:",
      error
    );
  }
}

// ======================================================
// ERROR HELPER
// ======================================================

function sendError(
  ws,
  message
) {
  sendMessage(ws, {
    event: "ERROR",
    message,
  });
}
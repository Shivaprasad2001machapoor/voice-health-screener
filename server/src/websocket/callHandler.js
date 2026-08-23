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
    };

    ws.send(
      JSON.stringify({
        event: "STATUS",
        data: "CONNECTED",
      })
    );

    ws.on("message", async (message) => {
      try {
        const payload = JSON.parse(message.toString());

        console.log("WebSocket message received:", payload);

        switch (payload.event) {
          case "START_CALL":
            await handleStartCall(ws, session);
            break;

          case "USER_TRANSCRIPT":
            await handleUserTranscript(
              ws,
              session,
              payload.text
            );
            break;

          case "END_CALL":
            await handleEndCall(ws, session);
            break;

          default:
            ws.send(
              JSON.stringify({
                event: "ERROR",
                message: `Unknown event: ${payload.event}`,
              })
            );
        }
      } catch (error) {
        console.error("========================================");
        console.error("WebSocket processing error");
        console.error("========================================");
        console.error("Error message:", error.message);
        console.error("Error status:", error.status);
        console.error("Error code:", error.code);
        console.error("Error type:", error.type);
        console.error("Full error:", error);
        console.error("========================================");

        if (ws.readyState === ws.OPEN) {
          ws.send(
            JSON.stringify({
              event: "ERROR",
              message: error.message || "Failed to process request.",
            })
          );
        }
      }
    });

    ws.on("error", (error) => {
      console.error("WebSocket connection error:", error);
    });

    ws.on("close", () => {
      console.log("WebSocket client disconnected");
    });
  });

  console.log("WebSocket server initialized");
}

async function handleStartCall(ws, session) {
  session.transcriptHistory = [];
  session.isProcessing = false;

  const welcomeMessage =
    "Hello. I will help collect some basic health information. What is your name?";

  session.transcriptHistory.push({
    role: "assistant",
    content: welcomeMessage,
  });

  ws.send(
    JSON.stringify({
      event: "AGENT_TEXT",
      text: welcomeMessage,
    })
  );

  ws.send(
    JSON.stringify({
      event: "STATUS",
      data: "IDLE",
    })
  );
}

async function handleUserTranscript(ws, session, text) {
  if (!text || !text.trim()) {
    return;
  }

  if (session.isProcessing) {
    console.log("Request ignored: AI is already processing.");
    return;
  }

  session.isProcessing = true;

  try {
    console.log("User transcript:", text.trim());

    session.transcriptHistory.push({
      role: "user",
      content: text.trim(),
    });

    ws.send(
      JSON.stringify({
        event: "STATUS",
        data: "THINKING",
      })
    );

    console.log("Sending conversation to Ollama...");

    const agentReply = await getAIResponse(
      session.transcriptHistory
    );

    console.log("AI response:", agentReply);

    session.transcriptHistory.push({
      role: "assistant",
      content: agentReply,
    });

    ws.send(
      JSON.stringify({
        event: "AGENT_TEXT",
        text: agentReply,
      })
    );

    ws.send(
      JSON.stringify({
        event: "STATUS",
        data: "IDLE",
      })
    );
  } catch (error) {
    console.error("========================================");
    console.error("AI RESPONSE ERROR");
    console.error("========================================");
    console.error("Error message:", error.message);
    console.error("Error status:", error.status);
    console.error("Error code:", error.code);
    console.error("Error type:", error.type);
    console.error("Full error:", error);
    console.error("========================================");

    if (ws.readyState === ws.OPEN) {
      ws.send(
        JSON.stringify({
          event: "ERROR",
          message:
            error.message ||
            "Unable to generate an AI response.",
        })
      );

      ws.send(
        JSON.stringify({
          event: "STATUS",
          data: "IDLE",
        })
      );
    }
  } finally {
    session.isProcessing = false;
  }
}

async function handleEndCall(ws, session) {
  try {
    ws.send(
      JSON.stringify({
        event: "STATUS",
        data: "GENERATING_REPORT",
      })
    );

    const report = await generateHealthReport(
      session.transcriptHistory
    );

    ws.send(
      JSON.stringify({
        event: "FINAL_REPORT",
        report,
      })
    );

    ws.send(
      JSON.stringify({
        event: "CALL_ENDED",
      })
    );
  } catch (error) {
    console.error("========================================");
    console.error("REPORT GENERATION ERROR");
    console.error("========================================");
    console.error("Error message:", error.message);
    console.error("Error status:", error.status);
    console.error("Error code:", error.code);
    console.error("Error type:", error.type);
    console.error("Full error:", error);
    console.error("========================================");

    if (ws.readyState === ws.OPEN) {
      ws.send(
        JSON.stringify({
          event: "ERROR",
          message:
            error.message ||
            "Unable to generate health report.",
        })
      );

      ws.send(
        JSON.stringify({
          event: "STATUS",
          data: "IDLE",
        })
      );
    }
  }
}

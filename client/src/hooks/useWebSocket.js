import { useEffect, useRef, useState } from "react";

const WS_URL =
  import.meta.env.VITE_WS_URL || "ws://localhost:5000/ws";
export function useWebSocket() {
  const socketRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("DISCONNECTED");
  const [transcript, setTranscript] = useState([]);
  const [report, setReport] = useState(null);

  useEffect(() => {
    const socket = new WebSocket(WS_URL);

    socketRef.current = socket;

    socket.onopen = () => {
      console.log("WebSocket connected");
      setConnected(true);
      setStatus("CONNECTED");
    };

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);

        console.log("Server:", payload);

        switch (payload.event) {
          case "STATUS":
            setStatus(payload.data);
            break;

          case "AGENT_TEXT":
            setTranscript((previous) => [
              ...previous,
              {
                role: "assistant",
                content: payload.text,
              },
            ]);
            break;

          case "FINAL_REPORT":
            setReport(payload.report);
            setStatus("REPORT_READY");
            break;

          case "CALL_ENDED":
            setStatus("CALL_ENDED");
            break;

          case "ERROR":
            console.error(payload.message);
            setStatus("ERROR");
            break;

          default:
            console.log("Unknown server event:", payload);
        }
      } catch (error) {
        console.error("Invalid WebSocket message:", error);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket disconnected");
      setConnected(false);
      setStatus("DISCONNECTED");
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
      setStatus("ERROR");
    };

    return () => {
      socket.close();
    };
  }, []);

  const startCall = () => {
    setTranscript([]);
    setReport(null);

    if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.OPEN
    ) {
      socketRef.current.send(
        JSON.stringify({
          event: "START_CALL",
        })
      );
    }
  };

  const sendUserTranscript = (text) => {
    if (
      !text ||
      !text.trim() ||
      !socketRef.current ||
      socketRef.current.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    setTranscript((previous) => [
      ...previous,
      {
        role: "user",
        content: text,
      },
    ]);

    socketRef.current.send(
      JSON.stringify({
        event: "USER_TRANSCRIPT",
        text: text.trim(),
      })
    );
  };

  const endCall = () => {
    if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.OPEN
    ) {
      socketRef.current.send(
        JSON.stringify({
          event: "END_CALL",
        })
      );
    }
  };

  return {
    connected,
    status,
    transcript,
    report,
    startCall,
    sendUserTranscript,
    endCall,
  };
}
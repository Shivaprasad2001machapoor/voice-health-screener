import { useCallback, useEffect, useState } from "react";

import CallControls from "./components/CallControls";
import StatusBadge from "./components/StatusBadge";
import Transcript from "./components/Transcript";
import HealthReport from "./components/HealthReport";

import { useWebSocket } from "./hooks/useWebSocket";
import { useSpeech } from "./hooks/useSpeech";

import "./App.css";

function App() {
  const {
    connected,
    status,
    transcript,
    report,
    startCall,
    sendUserTranscript,
    endCall,
  } = useWebSocket();

  const [userInput, setUserInput] = useState("");

  /*
   * When speech recognition gets a final sentence,
   * send it to the existing WebSocket/Ollama pipeline.
   */
  const handleSpeechTranscript = useCallback(
    (text) => {
      if (!text || !text.trim()) {
        return;
      }

      console.log("🎤 Sending speech to AI:", text);

      sendUserTranscript(text.trim());
    },
    [sendUserTranscript]
  );

  const {
    supported: speechSupported,
    listening,
    interimTranscript,
    startListening,
    stopListening,
  } = useSpeech({
    onFinalTranscript: handleSpeechTranscript,
  });

  /*
   * Start microphone automatically after
   * the user starts the health call.
   */
  const handleStartCall = () => {
    startCall();

    if (speechSupported) {
      setTimeout(() => {
        startListening();
      }, 500);
    }
  };

  /*
   * End the microphone and then end the call.
   */
  const handleEndCall = () => {
    stopListening();
    endCall();
  };

  /*
   * When AI sends a question, we automatically
   * start listening again after the AI response.
   *
   * For now this is intentionally simple.
   */
  useEffect(() => {
    if (
      status === "IDLE" &&
      speechSupported &&
      !listening
    ) {
      const timer = setTimeout(() => {
        startListening();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [
    status,
    speechSupported,
    listening,
    startListening,
  ]);

  /*
   * Text input remains available as a fallback.
   */
  const handleSubmit = (event) => {
    event.preventDefault();

    if (!userInput.trim()) {
      return;
    }

    sendUserTranscript(userInput.trim());

    setUserInput("");
  };

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Voice Health Screener</h1>

          <p>
            AI-powered preliminary health intake
          </p>
        </div>

        <StatusBadge status={status} />
      </header>

      <main className="main-content">
        <section className="hero-card">
          <div className="hero-icon">🎙️</div>

          <h2>Health Intake Assistant</h2>

          <p>
            Start a conversation with the AI assistant
            to collect basic health information.
          </p>

          <CallControls
            connected={connected}
            status={status}
            onStart={handleStartCall}
            onEnd={handleEndCall}
          />

          <div style={{ marginTop: "20px" }}>
            {!speechSupported && (
              <p>
                ⚠️ Speech recognition is not supported
                by this browser.
              </p>
            )}

            {speechSupported && listening && (
              <p>
                🎤 Listening... Please speak your answer.
              </p>
            )}

            {speechSupported && !listening && (
              <p>
                🎙️ Microphone is ready.
              </p>
            )}

            {interimTranscript && (
              <p>
                <strong>You are saying:</strong>{" "}
                {interimTranscript}
              </p>
            )}
          </div>
        </section>

        <section className="conversation-section">
          <Transcript transcript={transcript} />

          <div className="input-card">
            <h2>Text Input Fallback</h2>

            <p>
              If microphone recognition doesn't work,
              you can type your response here.
            </p>

            <form onSubmit={handleSubmit}>
              <input
                type="text"
                value={userInput}
                onChange={(event) =>
                  setUserInput(event.target.value)
                }
                placeholder="Type your response..."
              />

              <button type="submit">
                Send
              </button>
            </form>
          </div>
        </section>

        <HealthReport report={report} />
      </main>
    </div>
  );
}

export default App;
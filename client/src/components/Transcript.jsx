function Transcript({ transcript }) {
  return (
    <div className="transcript-card">
      <h2>Conversation</h2>

      <div className="transcript-container">
        {transcript.length === 0 ? (
          <div className="empty-transcript">
            Your conversation will appear here.
          </div>
        ) : (
          transcript.map((message, index) => (
            <div
              key={index}
              className={`message ${
                message.role === "user"
                  ? "user-message"
                  : "assistant-message"
              }`}
            >
              <div className="message-role">
                {message.role === "user"
                  ? "You"
                  : "AI Assistant"}
              </div>

              <div className="message-content">
                {message.content}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Transcript;
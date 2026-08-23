function StatusBadge({ status }) {
  const statusText = {
    DISCONNECTED: "Disconnected",
    CONNECTED: "Connected",
    THINKING: "Thinking...",
    IDLE: "Listening",
    REPORT_READY: "Report Ready",
    CALL_ENDED: "Call Ended",
    GENERATING_REPORT: "Generating Report...",
    ERROR: "Error",
  };

  return (
    <div className="status-container">
      <span className="status-dot"></span>

      <span>
        {statusText[status] || status}
      </span>
    </div>
  );
}

export default StatusBadge;
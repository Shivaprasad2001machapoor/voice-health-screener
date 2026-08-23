function CallControls({
  connected,
  status,
  onStart,
  onEnd,
}) {
  const callActive =
    status === "THINKING" ||
    status === "GENERATING_REPORT";

  return (
    <div className="call-controls">
      <button
        className="start-button"
        onClick={onStart}
        disabled={!connected || callActive}
      >
        🎙️ Start Call
      </button>

      <button
        className="end-button"
        onClick={onEnd}
        disabled={!callActive}
      >
        🛑 End Call
      </button>
    </div>
  );
}

export default CallControls;
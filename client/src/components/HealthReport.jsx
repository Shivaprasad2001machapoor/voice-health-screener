function HealthReport({ report }) {
  if (!report) {
    return null;
  }

  if (report.status === "INCOMPLETE") {
    return (
      <div className="report-card incomplete">
        <h2>⚠️ Incomplete Assessment</h2>

        <p>{report.summary}</p>
      </div>
    );
  }

  return (
    <div className="report-card">
      <h2>📋 Health Intake Report</h2>

      <div className="report-grid">
        <div className="report-item">
          <strong>Patient Name</strong>
          <span>{report.patientName}</span>
        </div>

        <div className="report-item">
          <strong>Chief Complaint</strong>
          <span>{report.chiefComplaint}</span>
        </div>

        <div className="report-item">
          <strong>Duration</strong>
          <span>{report.duration}</span>
        </div>

        <div className="report-item">
          <strong>Severity</strong>
          <span>{report.severity}</span>
        </div>

        <div className="report-item full-width">
          <strong>Associated Symptoms</strong>

          {report.associatedSymptoms?.length > 0 ? (
            <ul>
              {report.associatedSymptoms.map(
                (symptom, index) => (
                  <li key={index}>{symptom}</li>
                )
              )}
            </ul>
          ) : (
            <span>None reported</span>
          )}
        </div>

        <div className="report-item full-width">
          <strong>Summary</strong>
          <span>{report.summary}</span>
        </div>

        <div className="report-item full-width">
          <strong>Follow-Up / Red Flags</strong>
          <span>{report.flaggedFollowUp}</span>
        </div>
      </div>
    </div>
  );
}

export default HealthReport;
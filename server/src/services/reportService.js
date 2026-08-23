const OLLAMA_URL = "http://localhost:11434/api/chat";
const OLLAMA_MODEL = "gemma3:4b";

export async function generateHealthReport(transcriptHistory) {
  if (!transcriptHistory || transcriptHistory.length === 0) {
    return {
      status: "INCOMPLETE",
      summary:
        "Call ended before intake information could be collected.",
      details: {},
    };
  }

  const prompt = `
Analyze the following healthcare intake conversation.

Conversation:
${JSON.stringify(transcriptHistory, null, 2)}

Return ONLY valid JSON using exactly this structure:

{
  "patientName": "",
  "chiefComplaint": "",
  "duration": "",
  "severity": "",
  "associatedSymptoms": [],
  "summary": "",
  "flaggedFollowUp": ""
}

Rules:

- Use "Not Provided" when information is unavailable.
- Do not invent medical information.
- Keep the summary concise.
- Identify any potentially urgent follow-up mentioned in the conversation.
- Do not provide a diagnosis.
- Do not prescribe medication.
- Return ONLY JSON.
- Do not use markdown code blocks.
`;

  console.log("========================================");
  console.log("Generating health report with Ollama");
  console.log("Model:", OLLAMA_MODEL);
  console.log("========================================");

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        model: OLLAMA_MODEL,

        messages: [
          {
            role: "system",
            content:
              "You are a healthcare intake report generator. Return only valid JSON.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],

        stream: false,

        format: "json",

        options: {
          temperature: 0.2,
          num_predict: 500,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Ollama report API error ${response.status}: ${errorText}`
      );
    }

    const data = await response.json();

    if (!data.message || !data.message.content) {
      throw new Error("Ollama returned an empty report.");
    }

    const reportText = data.message.content.trim();

    console.log("Ollama report response:");
    console.log(reportText);

    try {
      const report = JSON.parse(reportText);

      return {
        patientName: report.patientName || "Not Provided",
        chiefComplaint:
          report.chiefComplaint || "Not Provided",
        duration: report.duration || "Not Provided",
        severity: report.severity || "Not Provided",
        associatedSymptoms:
          Array.isArray(report.associatedSymptoms)
            ? report.associatedSymptoms
            : [],
        summary: report.summary || "Not Provided",
        flaggedFollowUp:
          report.flaggedFollowUp || "Not Provided",
      };
    } catch (parseError) {
      console.error("Report JSON parsing error:");
      console.error(parseError);
      console.error("Raw Ollama response:", reportText);

      return {
        status: "ERROR",
        summary: "Unable to generate the structured report.",
        details: {},
      };
    }
  } catch (error) {
    console.error("Health report generation failed:");
    console.error(error);

    return {
      status: "ERROR",
      summary: "Unable to generate the health report.",
      details: {},
    };
  }
}
const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "gemma3:4b";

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
Analyze this healthcare intake conversation.

Conversation:
${JSON.stringify(transcriptHistory, null, 2)}

Return ONLY valid JSON.

Use exactly this structure:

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
- Identify potentially urgent symptoms.
- If difficulty breathing or another potentially serious symptom was reported,
  mention that appropriate medical attention should be sought.
`;

  try {
    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You generate structured healthcare intake reports. Return valid JSON only.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        stream: false,
        format: "json",
        options: {
          temperature: 0.1,
          num_predict: 400,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Ollama HTTP ${response.status}: ${errorText}`
      );
    }

    const data = await response.json();

    const content = data?.message?.content;

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error("Ollama returned an empty report.");
    }

    return JSON.parse(content);
  } catch (error) {
    console.error("Report generation error:", error);

    return {
      status: "ERROR",
      summary:
        "Unable to generate the structured report.",
      details: {},
    };
  }
}
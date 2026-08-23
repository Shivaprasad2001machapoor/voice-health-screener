import "dotenv/config";

const OPENROUTER_URL =
  "https://openrouter.ai/api/v1/chat/completions";

const MODEL = "google/gemma-4-31b-it:free";

export async function generateHealthReport(
  transcriptHistory
) {
  if (
    !transcriptHistory ||
    transcriptHistory.length === 0
  ) {
    return {
      status: "INCOMPLETE",
      summary:
        "Call ended before intake information could be collected.",
      details: {},
    };
  }

  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    console.error(
      "OPENROUTER_API_KEY is not configured."
    );

    return {
      status: "ERROR",
      summary:
        "AI report service is not configured.",
      details: {},
    };
  }

  const prompt = `
Analyze this healthcare intake conversation.

Conversation:

${JSON.stringify(
  transcriptHistory,
  null,
  2
)}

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
- If difficulty breathing or another potentially serious symptom
  was reported, mention that appropriate medical attention
  should be sought.
`;

  try {
    console.log(
      "Generating health report using OpenRouter..."
    );

    const response = await fetch(
      OPENROUTER_URL,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer":
            "https://voice-health-screener.netlify.app",
          "X-Title": "Voice Health Screener",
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

          temperature: 0.1,
          max_tokens: 400,

          response_format: {
            type: "json_object",
          },
        }),
      }
    );

    const data = await response.json();

    console.log(
      "OpenRouter report response:",
      data
    );

    if (!response.ok) {
      throw new Error(
        `OpenRouter HTTP ${response.status}: ${
          data?.error?.message ||
          JSON.stringify(data)
        }`
      );
    }

    const content =
      data?.choices?.[0]?.message?.content;

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error(
        "OpenRouter returned an empty report."
      );
    }

    return JSON.parse(content);
  } catch (error) {
    console.error(
      "Report generation error:",
      error
    );

    return {
      status: "ERROR",
      summary:
        "Unable to generate the structured report.",
      details: {},
    };
  }
}
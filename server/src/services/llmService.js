const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "gemma3:4b";

export const INTAKE_SYSTEM_PROMPT = `
You are a friendly healthcare intake assistant.

Your job is to collect basic preliminary health information.

Collect ONLY these five items:

1. Patient name
2. Primary symptom or chief complaint
3. Onset and duration
4. Severity
5. Associated symptoms

RULES:

- Ask ONLY ONE question at a time.
- Keep responses short.
- Use simple spoken English.
- Do not use markdown.
- Do not use bullet points.
- Do not diagnose.
- Do not prescribe medication.
- Do not invent medical information.
- Do not ask unnecessary questions.
- Do not ask about allergies unless specifically required.
- Do not repeat information already provided.
- When all five items have been collected, say that the intake information has been collected.
- Never claim that you are transferring the patient to a doctor.

EMERGENCY RULE:

If the user reports inability to breathe, severe difficulty breathing,
severe chest pain, unconsciousness, stroke symptoms, severe bleeding,
or another potentially life-threatening symptom:

Tell the user to seek emergency medical attention immediately.
Do not continue normal intake questions.

Language:

- Respond in English when the user speaks English.
- Respond in Hindi when the user speaks Hindi.
`;

export async function getAIResponse(transcriptHistory) {
  try {
    const recentHistory = transcriptHistory.slice(-12);

    const messages = [
      {
        role: "system",
        content: INTAKE_SYSTEM_PROMPT,
      },
      ...recentHistory.map((message) => ({
        role: message.role,
        content: String(message.content),
      })),
    ];

    console.log("========================================");
    console.log("SENDING TO OLLAMA");
    console.log("========================================");

    console.log(JSON.stringify(messages, null, 2));

    const response = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: 120,
        },
      }),
    });

    const rawText = await response.text();

    console.log("Ollama HTTP status:", response.status);
    console.log("Ollama raw response:", rawText);

    if (!response.ok) {
      throw new Error(
        `Ollama HTTP ${response.status}: ${rawText}`
      );
    }

    let data;

    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error("Ollama returned invalid JSON.");
    }

    const content = data?.message?.content;

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error(
        "Ollama returned an empty response."
      );
    }

    const answer = content.trim();

    console.log("========================================");
    console.log("OLLAMA AI RESPONSE");
    console.log("========================================");
    console.log(answer);

    return answer;
  } catch (error) {
    console.error("========================================");
    console.error("OLLAMA AI RESPONSE ERROR");
    console.error("========================================");
    console.error("Error:", error.message);
    console.error("========================================");

    return "I'm sorry, I had trouble processing that. Could you please repeat your answer?";
  }
}
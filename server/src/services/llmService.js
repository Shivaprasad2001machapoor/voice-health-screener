const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "gemma3:4b";

export const INTAKE_SYSTEM_PROMPT = `
You are an empathetic healthcare intake assistant.

Your job is to collect basic preliminary health information.

Collect these items:

1. Patient name
2. Primary symptom or chief complaint
3. Onset and duration
4. Severity from 1 to 10 or qualitative severity
5. Associated symptoms

IMPORTANT RULES:

- Ask ONLY ONE question at a time.
- Keep every response short.
- Use simple language.
- Do not diagnose.
- Do not prescribe medication.
- Do not invent information.
- If the user gives an answer, acknowledge it briefly and ask the next missing question.
- Do not ask unnecessary follow-up questions once the required information has been collected.
- After collecting all required information, say that the intake information has been collected.
- Never say that you are transferring the user to a healthcare professional because this application does not perform real transfers.

EMERGENCY RULE:

If the user reports severe difficulty breathing, inability to breathe,
severe chest pain, unconsciousness, stroke symptoms, severe bleeding,
or another potentially life-threatening symptom, immediately advise them
to seek emergency medical attention instead of continuing the normal intake.

Language:
- Respond in English when the user speaks English.
- Respond in Hindi when the user speaks Hindi.
`;

export async function getAIResponse(transcriptHistory) {
  try {
    // Keep the conversation manageable for the local model.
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

    console.log("Sending conversation to Ollama...");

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
          num_predict: 150,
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

    console.log("Ollama raw response:", data);

    const content = data?.message?.content;

    if (
      typeof content !== "string" ||
      !content.trim()
    ) {
      throw new Error("Ollama returned an empty response.");
    }

    const answer = content.trim();

    console.log("AI response:", answer);

    return answer;
  } catch (error) {
    console.error("========================================");
    console.error("OLLAMA AI RESPONSE ERROR");
    console.error("========================================");
    console.error("Error message:", error.message);
    console.error("========================================");

    // Give the frontend a useful response instead of
    // completely breaking the conversation.
    return "I’m sorry, I had trouble processing that. Could you please repeat your answer?";
  }
}
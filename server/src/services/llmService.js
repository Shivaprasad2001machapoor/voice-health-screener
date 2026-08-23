const OLLAMA_URL = "http://localhost:11434/api/chat";
const OLLAMA_MODEL = "gemma3:4b";

export const INTAKE_SYSTEM_PROMPT = `
You are an empathetic medical intake voice assistant conducting
a preliminary health screening.

Your job is to collect the following information:

1. Patient's name
2. Primary symptom or chief complaint
3. Onset and duration
4. Severity from 1 to 10 or a qualitative description
5. Associated symptoms

Rules:

- Ask only ONE question at a time.
- Keep responses short.
- Use simple language.
- Be supportive and professional.
- If the user's answer is unclear, ask a short clarification.
- Do not provide a diagnosis.
- Do not prescribe medication.
- If the user describes an emergency or potentially serious symptom,
  advise them to seek appropriate medical attention.
- Respond in English or Hindi depending on the language used by the user.

Important conversation rule:

- If the user gives their name, acknowledge the name and immediately
  ask about their primary symptom.
- Do not ask for the name again.
- Follow the questions in the order listed above.
`;

export async function getAIResponse(transcriptHistory) {
  const messages = [
    {
      role: "system",
      content: INTAKE_SYSTEM_PROMPT,
    },

    ...transcriptHistory.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  ];

  console.log("========================================");
  console.log("Sending request to Ollama");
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
        messages,
        stream: false,

        options: {
          temperature: 0.4,
          num_predict: 100,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `Ollama API error ${response.status}: ${errorText}`
      );
    }

    const data = await response.json();

    if (!data.message || !data.message.content) {
      throw new Error("Ollama returned an empty response.");
    }

    const answer = data.message.content.trim();

    console.log("Ollama response:");
    console.log(answer);
    console.log("========================================");

    return answer;
  } catch (error) {
    console.error("Ollama request failed:");
    console.error(error);

    throw error;
  }
}
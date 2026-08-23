import "dotenv/config";

const response = await fetch(
  "https://openrouter.ai/api/v1/chat/completions",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "HTTP-Referer":
        "https://voice-health-screener.netlify.app",
      "X-Title": "Voice Health Screener",
    },
    body: JSON.stringify({
      model: "google/gemma-4-31b-it:free",
      messages: [
        {
          role: "user",
          content: "My name is Shiv Prasad. Ask me the next health intake question.",
        },
      ],
      temperature: 0.2,
      max_tokens: 150,
    }),
  }
);

const data = await response.json();

console.log("\nHTTP STATUS:", response.status);
console.log("\nFULL RESPONSE:");
console.log(JSON.stringify(data, null, 2));

console.log("\nAI RESPONSE:");
console.log(data?.choices?.[0]?.message?.content);
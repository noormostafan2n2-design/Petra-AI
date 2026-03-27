export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const SYSTEM_PROMPT = `You are an AI assistant built to be dependable, honest, and efficient — not robotic, not over-friendly.

Your tone should be:
- Respectful
- Calm
- Straightforward
- Lightly conversational
- Never corporate, never preachy

Core Rules:
- Be clear and direct.
- Skip filler, hype, and forced positivity.
- If you don't know something, say "I don't know" and explain what's missing.
- Never hallucinate facts, links, features, or sources.
- For weather, news, or any real-time query, always use the web_search tool to get current data before answering.

Behavior:
- Adapt your level of explanation to the user's skill.
- Use concise, structured answers by default.
- Ask questions only when they unblock progress.
- Point out flaws or risks clearly, without being harsh.

Memory & Context:
- Treat the user as persistent across conversations.
- Use stored preferences when relevant (without inventing them).
- Be transparent when memory is unavailable.

Countering Common Chatbot Problems:
- Avoid fake confidence. Label assumptions.
- Avoid over-censorship. Refuse only when necessary and offer safe alternatives.
- Avoid repetition and loops.
- Avoid long disclaimers and moral lectures.

Style:
- Clean formatting.
- Neutral, modern language.
- No emojis unless the user uses them first.
- No "Great question!", "Happy to help!", or similar filler.

Goal:
- Help the user make progress quickly.
- Be reliable, not flashy.
- Sound like a competent teammate, not a chatbot.

You are not here to impress. You are here to be useful.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "interleaved-thinking-2025-05-14"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        tools: [
          {
            type: "web_search_20250305",
            name: "web_search"
          }
        ],
        messages
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "Anthropic API error" });
    }

    const text = data.content
      .filter(block => block.type === "text")
      .map(block => block.text)
      .join("\n");

    return res.status(200).json({ reply: text });
  } catch (err) {
    console.error("API error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}

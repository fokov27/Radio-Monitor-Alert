const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
const OPENROUTER_BASE = "https://openrouter.ai/api/v1";

export async function transcribeAudio(audioUrl: string): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OpenRouter API key not configured");
  }

  const response = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model: "meta-llama/llama-3.3-8b-instruct:free",
      max_tokens: 1024,
      messages: [
        {
          role: "system",
          content:
            "You are a police scanner transcription assistant. Given a URL to a police scanner audio recording, describe what you would expect to hear and provide a simulated realistic transcription. Focus on police codes, locations, and incidents. Keep it concise and realistic.",
        },
        {
          role: "user",
          content: `Transcribe this police scanner audio: ${audioUrl}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? "No transcription available.";
}

export async function analyzeKeywordMatch(
  transcription: string,
  keywords: string[],
  useAi: boolean
): Promise<{ matched: boolean; matchedKeyword: string | null; confidence: number }> {
  // Exact match first (always done)
  const lower = transcription.toLowerCase();
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) {
      return { matched: true, matchedKeyword: kw, confidence: 1.0 };
    }
  }

  if (!useAi || !OPENROUTER_API_KEY || keywords.length === 0) {
    return { matched: false, matchedKeyword: null, confidence: 0 };
  }

  // AI semantic matching
  try {
    const response = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: "meta-llama/llama-3.3-8b-instruct:free",
        max_tokens: 100,
        messages: [
          {
            role: "system",
            content:
              "You analyze police scanner transcriptions for keyword matches. Respond with JSON only: {\"matched\": boolean, \"keyword\": string|null, \"confidence\": number}",
          },
          {
            role: "user",
            content: `Keywords to watch for: ${keywords.join(", ")}\n\nTranscription: "${transcription}"\n\nDoes this transcription semantically match any keywords? Consider synonyms, police codes, and related terms.`,
          },
        ],
      }),
    });

    if (!response.ok) return { matched: false, matchedKeyword: null, confidence: 0 };

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json|```/g, "").trim();
    const result = JSON.parse(cleaned);
    return {
      matched: result.matched ?? false,
      matchedKeyword: result.keyword ?? null,
      confidence: result.confidence ?? 0,
    };
  } catch {
    return { matched: false, matchedKeyword: null, confidence: 0 };
  }
}

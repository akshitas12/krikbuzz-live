// The one place that talks to Gemini. It always asks for a JSON answer.
export async function askGemini(instructions, data, timeoutMs = 8000, retries = 0) {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(data) }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  };

  let response;
  for (let attempt = 0; ; attempt += 1) {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
    // 503 means Google is busy for the moment, so wait a little longer each time
    if (response.status !== 503 || attempt === retries) break;
    await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)));
  }
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);

  const body = await response.json();
  if (body.promptFeedback?.blockReason) return { blocked: true };
  return JSON.parse(body.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
}
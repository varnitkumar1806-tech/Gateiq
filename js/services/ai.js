// Plug-in Gemini API client (uses user-supplied API key stored in browser localStorage)
window.AIService = {
  getKey() {
    return (Store.settings && Store.settings.geminiApiKey || "").trim();
  },

  async callGemini(parts) {
    const key = this.getKey();
    if (!key) throw new Error("No Gemini API key configured. Add it in Settings.");
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error: ${res.status} ${errText.slice(0, 140)}`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  },

  // Compare existing note points against new content; return ONLY missing points
  async findMissingNotePoints(existingPoints, newText) {
    if (!this.getKey()) {
      return { source: "local", points: Utils.findMissingPointsLocal(existingPoints, newText) };
    }
    const prompt = `You are a GATE exam note editor.
Existing note points:
${existingPoints.map((p, i) => `${i + 1}. ${p}`).join("\n") || "(none)"}

Newly submitted content:
${newText}

Task: Extract ONLY concise bullet points / facts / formulas present in the newly submitted content that are NOT already covered in the existing note points. Return a strict JSON array of strings (e.g. ["point 1", "point 2"]). Return [] if nothing new.`;

    const raw = await this.callGemini([{ text: prompt }]);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return { source: "gemini", points: Array.isArray(parsed) ? parsed : [] };
  },

  // Extract question text, options, and question type from a screenshot image
  async extractQuestionFromImage(base64Data, mimeType = "image/png") {
    const prompt = `Read this GATE exam question screenshot carefully.
Extract and return strict JSON with keys:
{
  "text": "full question text",
  "type": "MCQ" | "MSQ" | "NAT",
  "options": ["option A", "option B", "option C", "option D"]
}
If it is a numerical answer type (NAT) question with no options, use "options": [].`;

    const raw = await this.callGemini([
      { text: prompt },
      { inline_data: { mime_type: mimeType, data: base64Data } }
    ]);
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  }
};

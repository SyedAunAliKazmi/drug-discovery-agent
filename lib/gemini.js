import { GoogleGenerativeAI } from "@google/generative-ai";
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function askGemini(systemInstruction, userMessage, maxTokens = 2048) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction,
    generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens },
  });
  const result = await model.generateContent(userMessage);
  return result.response.text();
}

export async function askGeminiJSON(systemInstruction, userMessage) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });
  const result = await model.generateContent(userMessage);
  const text   = result.response.text().trim();
  try { return JSON.parse(text); }
  catch { const m = text.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : {}; }
}
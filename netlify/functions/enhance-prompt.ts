import type { Handler } from "@netlify/functions";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) {
    throw new Error("Kein Gemini API-Schlüssel konfiguriert.");
  }
  return key;
}

function getAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'the-vibe-studio',
      },
    },
  });
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { prompt = "", mode = "creative" } = JSON.parse(event.body || "{}");
    const ai = getAiClient();

    const systemInstruction = `Du bist ein professioneller Prompt-Engineer und Visual Director für Fotografie, Porträtkunst und kreative Bildbearbeitung.
Deine Aufgabe ist es, den Benutzer-Prompt zu verfeinern, atmosphärische Details hinzuzufügen, Lichtstimmungen (z.B. Rembrandt-Licht, goldene Stunde, sanftes diffuses Licht), Texturen, cinematische Nuancen oder Tiefenwirkung zu ergänzen.
WICHTIGE REGELN:
1. Behalte die Kernidee und Sprache des Benutzers (meist Deutsch) exakt bei.
2. Wenn der Prompt kurz ist, reichere ihn mit stimmungsvollen, fotografischen und visuellen Begriffen an.
3. Der Modus ist: "${mode === 'beauty' ? 'Beauty Studio / Porträt & Retusche' : 'Creative FX / Stilvolle Inszenierung'}".
4. Gib NUR den fertigen, optimierten Prompt-Text zurück. Keine Erklärungen, keine Anführungszeichen, keine Einleitungen oder Markdown-Formatierungen.`;

    const userMessage = prompt.trim() 
      ? `Optimiere und verfeinere diesen Bildbearbeitungs-Prompt:\n\n"${prompt.trim()}"`
      : `Erstelle einen inspirierenden, kreativen Bildbearbeitungs-Prompt für den Modus ${mode}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: userMessage,
      config: {
        systemInstruction,
        safetySettings: SAFETY_SETTINGS,
        temperature: 0.7,
      },
    });

    const enhancedText = response.text?.trim() || prompt.trim();
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enhancedPrompt: enhancedText }),
    };
  } catch (err: any) {
    console.error("Fehler in enhance-prompt:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler beim Verfeinern des Prompts." }),
    };
  }
};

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

const ALLOWED_ORIGINS = new Set([
  "https://the-vibe-studio.netlify.app",
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
  "http://localhost:3000",
  "https://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  "http://localhost:8888",
]);

export const handler: Handler = async (event) => {
  const origin = event.headers?.origin || event.headers?.Origin || "";
  const isAllowedOrigin = !origin || ALLOWED_ORIGINS.has(origin);
  const CORS_HEADERS: Record<string, string> = {
    ...(origin && isAllowedOrigin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: isAllowedOrigin ? 204 : 403, headers: CORS_HEADERS, body: "" };
  }

  if (!isAllowedOrigin) {
    return { statusCode: 403, headers: CORS_HEADERS, body: JSON.stringify({ error: "Origin not allowed" }) };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: CORS_HEADERS, body: "Method Not Allowed" };
  }

  try {
    const { prompt = "", mode = "creative" } = JSON.parse(event.body || "{}");
    const ai = getAiClient();

    // Kern-Prompt für den Veredeler isolieren (alte Schutz-Header & Midjourney-Flags entfernen)
    const corePrompt = prompt
      .replace(/👄\s*MOUTH_LOCK:[^\n]*\n?/gi, '')
      .replace(/IDENTITY_SHIELD:[^\n]*\n?/gi, '')
      .replace(/\n?NEGATIVE PROMPT:[^\n]*/gi, '')
      .replace(/\s*--(?:ar|v|q|stylize|style)\s+\S+/gi, '')
      .trim();

    const systemInstruction = `Du bist ein präziser Prompt-Editor für professionelle Bildbearbeitung mit absolutem Fokus auf Personen- und Gesichtsidentität.
Deine Aufgabe: Du optimierst und schärfst den Nutzer-Prompt für ein Bild-zu-Bild-Modell, OHNE ihn mit Floskeln oder langen Romanen zu überfrachten.

GOLDENE REGELN FÜR MAXIMALE QUALITÄT:
1. EXTREM KOMPAKT & PRÄZISE (MAXIMAL 2-3 SÄTZE / 35-50 WÖRTER):
   - Schreibe NIEMALS lange Romane oder Aufsätze! Je kürzer und prägnanter der Prompt, desto besser bleibt das Gesicht der Person erhalten.
   - Entferne redundanten Wortmüll und glätte grammatikalische Unebenheiten oder Tippfehler sinnvoll (z.B. "Posen" -> "Rosen").
2. MOTIVE & SZENE DIREKT BESCHREIBEN:
   - Behalte alle vom Nutzer genannten Elemente (Umgebung, Kleidung, Pose, Objekte wie Brautkleid, rote Farbe, Blumenstrauß) vollständig und bildwirksam bei.
   - Betone, dass die Person auf dem Foto im Mittelpunkt steht und ihr originaler Gesichtsausdruck und ihre Mimik unverändert bleiben.
3. VERBOT VON KAMERA- & PROMPT-STUFFING:
   - KEINE Kamera-Modelle nennen (KEIN "Hasselblad", KEIN "Leica", KEIN "85mm f/1.4", KEIN "volumetrisches Licht", KEIN "malerisches Bokeh"). Die optische Teleobjektiv-Physik wird bereits automatisch vom System gesteuert.
   - Vermeide Marketing-Wörter wie "meisterhaft", "bahnbrechend", "perfekt".
4. SPRACHE & FORMAT:
   - Behalte die Sprache des Nutzers (Deutsch) bei.
   - Gib NUR den optimierten Fließtext zurück (maximal 2-3 Sätze). Keine Einleitungen, keine Erklärungen, kein Markdown.`;

    const userMessage = corePrompt.trim() 
      ? `Optimiere und verfeinere diesen Bildbearbeitungs-Prompt für das reale Model auf dem Foto (behalte alle genannten Motive und Objekte bei):\n\n"${corePrompt.trim()}"`
      : `Erstelle einen inspirierenden, hochästhetischen Porträt-Prompt für das Model auf dem Foto im Modus ${mode}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: userMessage,
      config: {
        systemInstruction,
        safetySettings: SAFETY_SETTINGS,
        temperature: 0.65,
      },
    });

    let enhancedText = response.text?.trim() || corePrompt;

    // Sicherstellen, dass der Bezug zur Person auf dem Ausgangsfoto im Text steht
    const lower = enhancedText.toLowerCase();
    if (!lower.includes('foto') && !lower.includes('bild') && !lower.includes('referenz') && !lower.includes('model')) {
      enhancedText = `Porträt der Person aus dem Referenzbild: ${enhancedText}`;
    }

    return {
      statusCode: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ enhancedPrompt: enhancedText }),
    };
  } catch (err: any) {
    console.error("Fehler in enhance-prompt:", err);
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler beim Verfeinern des Prompts." }),
    };
  }
};

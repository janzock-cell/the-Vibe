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

    // 1. Bestehende Sicherheitsblöcke erfassen
    const mouthLockMatch = prompt.match(/👄\s*MOUTH_LOCK:[^\n]+/i);
    const identityShieldMatch = prompt.match(/IDENTITY_SHIELD:[^\n]+/i);
    const negativePromptMatch = prompt.match(/NEGATIVE PROMPT:[^\n]+/i);

    const hasMouthLock = Boolean(mouthLockMatch);
    const hasIdentityShield = Boolean(identityShieldMatch);
    const hasNegativePrompt = Boolean(negativePromptMatch);

    // Kern-Prompt für den Veredeler isolieren
    let corePrompt = prompt
      .replace(/👄\s*MOUTH_LOCK:[^\n]+/gi, '')
      .replace(/IDENTITY_SHIELD:[^\n]+/gi, '')
      .replace(/NEGATIVE PROMPT:[^\n]+/gi, '')
      .trim();

    const systemInstruction = `Du bist ein Elite Visual Director für High-End Porträt- und Werbefotografie (Leica, Hasselblad, Kinofilm).
Deine Aufgabe: Du verfeinerst den Motiv- und Szenen-Prompt für eine Bild-zu-Bild-Bearbeitung einer REALEN Person aus einem Referenzfoto.

STRIKTE REGELN (HÖCHSTE PRIORITÄT):
1. IDENTITÄTS- & PERSONENBEZUG MUSS ZWINGEND BLEIBEN:
   - Du darfst den Bezug zur Person auf dem Foto niemals löschen („die Person auf dem Foto“, „des Models auf dem Bild“ MÜSSEN im Text als handelnde Person genannt bleiben).
   - Erfinde niemals eine neue, fiktive Person und ändere weder Geschlecht, Alter noch Gesichtsmerkmale.
2. MOTIV- & OBJEKT-ERHALT:
   - Alle konkreten Objekte, Handlungen und Umgebungen, die der Nutzer nennt (z.B. „hält rote Blumen“, „vor fahrendem Zug“, „sitzt auf Schaukel“), MÜSSEN vollständig im Text erhalten bleiben!
   - Ersetze das reale Motiv NIEMALS durch bloße cineastische Floskeln („Autorenkino-Atmosphäre“), sondern binde die Motive lebendig ein.
3. WAS DU ERGÄNZEN SOLLST:
   - Präzise Lichtführung (z.B. sanftes Gegenlicht, feines Rimlight auf den Haarsträhnen, dramatisches Seitenlicht).
   - Optik & Kamera (z.B. 85mm Porträt-Prime-Objektiv f/1.4, sanfter Bewegungsschliff im Hintergrund, knackscharfe Augen).
   - Authentische Texturen (Stoffdetails, natürliche Hautporen, reale Reflexionen).
4. SPRACHE & AUSGABE:
   - Behalte die Sprache des Nutzers (meist Deutsch) bei.
   - Gib NUR den fertigen Fließtext-Prompt zurück. Keine Einleitungen, keine Anführungszeichen, kein Markdown.`;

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

    // Sicherheits-Schilder voranstellen
    const prefixParts: string[] = [];
    if (hasMouthLock) {
      prefixParts.push(mouthLockMatch![0].trim());
    } else {
      prefixParts.push("👄 MOUTH_LOCK: If mouth is closed, keep it sealed. No smile. No teeth.");
    }

    if (hasIdentityShield) {
      prefixParts.push(identityShieldMatch![0].trim());
    } else {
      prefixParts.push("IDENTITY_SHIELD: 100% face match, biometric lock active, identity preservation priority, preserve exact facial features, maintenance of original identity 100%, facial geometry unchanged. DO NOT CHANGE THE FACE.");
    }

    let finalResult = `${prefixParts.join('\n')}\n${enhancedText}`;
    if (hasNegativePrompt) {
      finalResult += `\n${negativePromptMatch![0].trim()}`;
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enhancedPrompt: finalResult }),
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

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
    const { image, mimeType = "image/jpeg", prompt, resolution = "720p", aspectRatio = "16:9", motionEffect } = JSON.parse(event.body || "{}");

    if (!image) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: "Kein Bild übergeben." }) };
    }

    const ai = getAiClient();
    const cleanBase64 = image.includes(",") ? image.split(",")[1] : image;

    let finalVideoPrompt = prompt || "Subtle cinematic motion";
    if (motionEffect) {
      finalVideoPrompt = `${prompt} ${motionEffect}`;
    }

    let operation = await ai.models.generateVideos({
      model: "veo-3.1-lite-generate-preview",
      prompt: finalVideoPrompt,
      image: {
        imageBytes: cleanBase64,
        mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution,
        aspectRatio,
        personGeneration: "allow_adult",
      },
    });

    while (!operation.done) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
      throw new Error("Fehler: Videogenerierung abgeschlossen, aber kein Video-Link vorhanden.");
    }

    const apiKey = getApiKey();
    const videoRes = await fetch(`${downloadLink}&key=${apiKey}`);
    if (!videoRes.ok) {
      throw new Error(`Video-Download fehlgeschlagen mit Status: ${videoRes.status}`);
    }

    const arrayBuffer = await videoRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const videoBase64 = `data:video/mp4;base64,${buffer.toString("base64")}`;

    return {
      statusCode: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ result: videoBase64 }),
    };
  } catch (err: any) {
    console.error("Fehler in generate-video:", err);
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler bei der Videogenerierung." }),
    };
  }
};

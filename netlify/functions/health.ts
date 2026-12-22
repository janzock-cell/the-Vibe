import type { Handler } from "@netlify/functions";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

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
    "Access-Control-Allow-Methods": "GET, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: isAllowedOrigin ? 204 : 403, headers: CORS_HEADERS, body: "" };
  }

  if (!isAllowedOrigin) {
    return { statusCode: 403, headers: CORS_HEADERS, body: JSON.stringify({ error: "Origin not allowed" }) };
  }

  return {
    statusCode: 200,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "ok",
      hasApiKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY),
    }),
  };
};

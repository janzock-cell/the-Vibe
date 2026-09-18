import type { Handler } from "@netlify/functions";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();

export const handler: Handler = async () => {
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      status: "ok",
      hasApiKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY),
    }),
  };
};

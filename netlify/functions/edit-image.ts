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

const extractFromResponse = (response: any) => {
  let imageResult: string | null = null;
  let textResult: string | null = null;
  let finishReason: string | null = null;

  if (response.candidates && response.candidates.length > 0) {
    const candidate = response.candidates[0];
    finishReason = candidate.finishReason || null;
    if (candidate.content && Array.isArray(candidate.content.parts)) {
      for (const part of candidate.content.parts) {
        if (part.inlineData && part.inlineData.data) {
          imageResult = `data:${part.inlineData.mimeType || 'image/jpeg'};base64,${part.inlineData.data}`;
          break;
        } else if (part.text) {
          textResult = (textResult ? textResult + "\n" : "") + part.text;
        }
      }
    }
  }
  return { imageResult, textResult, finishReason };
};

export const handler: Handler = async (event) => {
  const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: CORS_HEADERS, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: CORS_HEADERS, body: "Method Not Allowed" };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { image, imagesList, mimeType = "image/jpeg", prompt, options = { keepClothing: true, keepIdentity: true } } = body;

    const imageParts: any[] = [];
    let multiReferenceDirective = "";

    if (Array.isArray(imagesList) && imagesList.length > 0) {
      // Sicherstellen, dass das Portrait/Kopf-Bild (Identitäts-Master) IMMER als erstes Bild übergeben wird
      const sortedImages = [...imagesList].sort((a, b) => {
        if (a.role === 'portrait' && b.role !== 'portrait') return -1;
        if (b.role === 'portrait' && a.role !== 'portrait') return 1;
        if (a.role === 'fullbody' && b.role === 'general') return -1;
        if (b.role === 'fullbody' && a.role === 'general') return 1;
        return 0;
      });

      sortedImages.forEach((imgObj: any) => {
        const cleanData = imgObj.image.includes(",") ? imgObj.image.split(",")[1] : imgObj.image;
        imageParts.push({
          inlineData: {
            mimeType: imgObj.mimeType || "image/jpeg",
            data: cleanData,
          }
        });
      });

      if (sortedImages.length > 1) {
        const hasExplicitTattoos = options?.hasTattoos === true || (prompt && /tattoo|tätowier/i.test(prompt));
        multiReferenceDirective = `Referenz-Instruktionen für diese reale Person:
- Bild 1 ist das Porträt (Kopf & Gesicht): Die unverfälschte Gesichtsidentität, Knochenstruktur, Augen, Nase, Lippen, der reale Gesichtsausdruck (kein künstliches Lächeln hinzufügen, Mimik unverändert beibehalten) und die echte Hautstruktur mit Poren MÜSSEN zu 100% aus Bild 1 stammen. Bild 1 ist die EINZIGE Gesichtsreferenz. Niemals das Gesicht neu malen, verfremden oder durch Bild 2 ersetzen.
- Bild 2 ist die Körper- und Statur-Referenz: Übernimm ausschließlich den realen Körperbau, die Schulterbreite und die Statur ab Halsansatz aus Bild 2. Das Gesicht aus Bild 2 wird vollkommen ignoriert und verworfen.${hasExplicitTattoos ? ' Alle sichtbaren echten Tätowierungen (Tattoos) detailgetreu übernehmen.' : ' Niemals künstliche Tätowierungen erfinden, wenn die Person auf der Referenz keine hat.'}
- Gesamtergebnis: Ein einzelnes, stimmiges, hochauflösendes Foto in professioneller Studio-Qualität (keine Collage, kein künstlicher Look).`;
      }
    } else if (image) {
      const cleanBase64 = image.includes(",") ? image.split(",")[1] : image;
      imageParts.push({
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      });
    } else {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: "Kein Bild übergeben." }) };
    }

    if (!prompt) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: "Kein Prompt angegeben." }) };
    }

    const ai = getAiClient();

    const identityInstruction = options.keepIdentity
      ? `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck & Kopfhaltung: Authentische Mimik und Blickrichtung unverändert beibehalten. Der Blick ist entspannt und natürlich (keine künstlich aufgerissenen Augen, kein aggressiver Starreblick, keine gewaltsame Verdrehung der Kopfachse).
- Nase & Mund: Schlanke, zierliche Nasenkontur 1:1 erhalten (keine künstliche Verdickung). Feine, natürliche Lippenstärke in originaler Kontur.
- Mund-Lock Ultra: Lippenstellung des Originals 1:1 beibehalten. Sind die Lippen im Original geschlossen, bleiben sie natürlich geschlossen (absolut keine Zähne erfinden, kein künstliches Lächeln erzwingen).
- Anti-Verdeckungs-Regel: Niemals Sonnenbrillen oder verdunkelte Gläser aufsetzen, außer der Benutzer fordert dies ausdrücklich im Text. Die Augen und der Blick müssen immer vollständig sichtbar und scharf sein.
- Anti-Alters-Drift: Das biologische Alter der Person exakt beibehalten. Niemals die Person künstlich vergreisen, keine weißen Vollbärte oder Altersflecken hinzudichten, die im Original nicht existieren.
- Echte optische Hauttextur: Natürliche Poren, feine Mimiklinien und Hauttöne exakt beibehalten. Absolut kein Airbrush, keine Porzellanhaut, kein künstlicher Weichzeichner.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`
      : "Halte die Person gut erkennbar.";

    const clothingInstruction = options.keepClothing
      ? "Behalte Kleidung und Styling vom Originalfoto bei."
      : "Passe das Outfit stilvoll an die Szene an.";

    const bodyTypeInstruction = options?.bodyType 
      ? `STATUR & KÖRPERBAU: ${options.bodyType}. Harmonisch, anatomisch präzise und passend zur Person abbilden.` 
      : "";

    const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf den Augen. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

    const finalPrompt = `Professionelle Fotografie: ${prompt}.
${multiReferenceDirective ? `${multiReferenceDirective}\n\n` : ''}${identityInstruction}
${bodyTypeInstruction ? `${bodyTypeInstruction}\n` : ''}${clothingInstruction}
${photorealismDirective}`;

    const requestParts = [...imageParts, { text: finalPrompt }];

    // Flaggschiff: gemini-3.1-flash-image in nativer 2K-Auflösung
    let finalImageResult: string | null = null;
    let lastFinishReason: string | null = null;
    let lastTextResult: string | null = null;
    let successfulModelName: string = 'gemini-3.1-flash-image';
    const startTime = Date.now();
    const hasTimeRemaining = () => (Date.now() - startTime) < 21000;

    const runWithModel = async (modelName: string, parts: any[]) => {
      const config: any = {
        safetySettings: SAFETY_SETTINGS,
      };
      if (modelName === 'gemini-3.1-flash-image') {
        config.imageConfig = {
          imageSize: "2K",
        };
      }
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config,
      });
      return extractFromResponse(response);
    };

    // Stufe 1: Schnelles Hauptmodell gemini-3.1-flash-image (2K)
    try {
      console.log(`[The Vibe 2K] Hauptversuch mit gemini-3.1-flash-image (2K)...`);
      const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-image', requestParts);
      lastFinishReason = finishReason;
      if (textResult) lastTextResult = textResult;
      if (imageResult) {
        finalImageResult = imageResult;
        successfulModelName = 'gemini-3.1-flash-image';
      }
    } catch (err: any) {
      console.warn(`[gemini-3.1-flash-image] Fehlgeschlagen:`, err?.message || err);
      // Stiller Auto-Retry bei 503 / UNAVAILABLE / Auslastungsspitzen von Google
      const isTransient = err?.message?.includes('503') || 
                          err?.message?.includes('UNAVAILABLE') || 
                          err?.message?.includes('overloaded') ||
                          JSON.stringify(err).includes('503');
      if (isTransient && hasTimeRemaining()) {
        console.log(`[The Vibe 2K] Google 503 erkannt. Stiller Auto-Retry nach 1.2s...`);
        await new Promise((resolve) => setTimeout(resolve, 1200));
        try {
          const retryRes = await runWithModel('gemini-3.1-flash-image', requestParts);
          lastFinishReason = retryRes.finishReason;
          if (retryRes.textResult) lastTextResult = retryRes.textResult;
          if (retryRes.imageResult) {
            finalImageResult = retryRes.imageResult;
            successfulModelName = 'gemini-3.1-flash-image';
          }
        } catch (retryErr: any) {
          console.warn(`[gemini-3.1-flash-image] Auto-Retry ebenfalls fehlgeschlagen:`, retryErr?.message || retryErr);
        }
      }
    }

    // Stufe 2: Fallback auf gemini-3.1-flash-lite-image, falls Zeitbudget vorhanden
    if (!finalImageResult && hasTimeRemaining()) {
      try {
        console.log(`[The Vibe] Fallback auf gemini-3.1-flash-lite-image...`);
        const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-lite-image', requestParts);
        lastFinishReason = finishReason;
        if (textResult) lastTextResult = textResult;
        if (imageResult) {
          finalImageResult = imageResult;
          successfulModelName = 'gemini-3.1-flash-lite-image';
        }
      } catch (err: any) {
        console.warn(`[gemini-3.1-flash-lite-image] Fallback fehlgeschlagen:`, err?.message || err);
      }
    }

    // Sicherheits-Heuristik-Retry falls geblockt
    if (!finalImageResult && hasTimeRemaining() && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
      console.log(`[The Vibe] Neutraler Fallback-Versuch (${lastFinishReason})...`);
      const cleanUserPrompt = prompt.replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ').replace(/\s+/g, ' ').trim();
      const fallbackPrompt = `Erstelle ein professionelles, stilvolles Porträtfoto: ${cleanUserPrompt}. Natürliche Ausstrahlung, authentische Gesichtszüge, fotorealistische Qualität und stimmige Studiobeleuchtung.`;

      const fallbackModels = ['gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
      for (const modelName of fallbackModels) {
        if (!hasTimeRemaining()) break;
        try {
          const fallbackParts = [...imageParts, { text: fallbackPrompt }];
          const { imageResult } = await runWithModel(modelName, fallbackParts);
          if (imageResult) {
            finalImageResult = imageResult;
            successfulModelName = modelName;
            break;
          }
        } catch (fbErr: any) {
          console.warn(`Fallback auf ${modelName} fehlgeschlagen:`, fbErr?.message || fbErr);
        }
      }
    }

    if (!finalImageResult) {
      throw new Error(lastTextResult || "Es konnte kein Bild generiert werden. Bitte versuche es mit einem leicht angepassten Prompt.");
    }



    return {
      statusCode: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({
        result: finalImageResult,
        modelUsed: successfulModelName,
        resolution: successfulModelName.includes('lite') ? 'Standard' : '2K'
      }),
    };
  } catch (err: any) {
    console.error("Fehler in edit-image:", err);
    return {
      statusCode: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler bei der Bildgenerierung." }),
    };
  }
};

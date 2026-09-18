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
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { image, imagesList, mimeType = "image/jpeg", prompt, options = { keepClothing: true, keepIdentity: true } } = body;

    const imageParts: any[] = [];
    let multiReferenceDirective = "";

    if (Array.isArray(imagesList) && imagesList.length > 0) {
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
        multiReferenceDirective = `STRIKTE BIOMETRISCHE MULTI-REFERENZ-FUSION FÜR DIESE REALE PERSON:
- BILD 1 IST DER UNANTASTBARE BIOMETRISCHE ANKER (KOPF, GESICHT & BIOLOGISCHE IDENTITÄT):
  * Das biologische Geschlecht (Frau/Mann), die unverfälschte Gesichtsidentität, Knochenstruktur, Augen, Nase, Lippenform, Frisur, Haarfarbe und der reale Gesichtsausdruck (kein künstliches Lächeln hinzufügen, Mimik unverändert) MÜSSEN zu 100% aus Bild 1 stammen.
  * Strikte Geschlechts- und Identitäts-Konstante: Das Geschlecht und die weiblichen/männlichen Gesichtszüge aus Bild 1 dürfen unter keinen Umständen durch Kleidung, Pose oder Körperbau aus Bild 2 verändert oder maskulinisiert/feminisiert werden. Niemals das Gesicht neu malen oder verfremden.
- BILD 2 IST DIE KÖRPER- UND STATUR-REFERENZ:
  * Übernimm ausschließlich die Körperstatur, Haltung sowie alle sichtbaren Tätowierungen (Tattoos) an Armen, Beinen, Händen und Körper detailgetreu aus Bild 2.
- GESAMTERGEBNIS: Ein einzelnes, anatomisch perfekt verschmolzenes, hochauflösendes Foto in professioneller Studio-Qualität (keine Collage, kein künstlicher Look).`;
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
      return { statusCode: 400, body: JSON.stringify({ error: "Kein Bild übergeben." }) };
    }

    if (!prompt) {
      return { statusCode: 400, body: JSON.stringify({ error: "Kein Prompt angegeben." }) };
    }

    const ai = getAiClient();

    const identityInstruction = options.keepIdentity
      ? `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE 98%+ DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- STRIKTE GESICHTSSILHOUETTE & WANGENFORM: Die Wangenknochen, Wangen und Kinnkontur dürfen keinesfalls runder, breiter oder fülliger wirken als auf dem Originalfoto. Schlanke, authentische Gesichtsgeometrie 1:1 beibehalten.
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck: Die subtile, authentische Mimik unverändert beibehalten (kein künstliches Lächeln oder andere Emotionen hinzudichten).
- Echte optische Hauttextur: Natürliche Poren, feine Mimiklinien und Hauttöne exakt beibehalten. Absolut kein Airbrush, keine Porzellanhaut, kein künstlicher Weichzeichner.
- Schmuck & Merkmale: Sichtbarer Halsketten-Schmuck (Choker, Kreuz), Ohrringe und Tattoos müssen harmonisch und scharf beibehalten werden.
- FLIEßENDE ANATOMISCHE HALS- & NACKEN-INTEGRATION (KEIN AUFGESETZTER KOPF):
  * Der Übergang zwischen Unterkiefer, Kinnlinie, Hals, Nacken und Mantel-/Kleidungskragen muss organisch, anatomisch makellos und aus einem Guss sein.
  * Absolutes Verbot von „aufgesetzten Köpfen“ (kein schwimmender Kopf, kein Schnittkanten-Collagen-Look, kein unnatürlich gedehnter Hals).
  * Halssehnen, Halsmuskulatur und der Schattenwurf unter dem Kinn müssen sich nahtlos der Perspektive und Drehung des Körpers im Raum anpassen.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`
      : "Halte die Person gut erkennbar.";

    const clothingInstruction = options.keepClothing
      ? "Behalte Kleidung und Styling vom Originalfoto bei."
      : "Passe das Outfit stilvoll und anatomisch perfekt an die Szene an.";

    // 85mm f/1.4 Telephoto Portrait Lens Directive
    const photorealismDirective = "High-end portrait shot on 85mm f/1.4 portrait prime lens, natural telephoto facial compression (zero wide-angle barrel distortion), tack-sharp focus on the eyes, natural micro-pores, uncompressed medium format sensor resolution, cinematic physical lighting.";

    const finalPrompt = `DIRECTIVE 1: STRICT BIOMETRIC IDENTITY PRESERVATION & PHOTO-TO-PHOTO EDITING.
${identityInstruction}
${multiReferenceDirective ? `\n${multiReferenceDirective}\n` : ''}
DIRECTIVE 2: OPTICAL CAPTURE PARAMETERS:
${photorealismDirective}
${clothingInstruction}

DIRECTIVE 3: TARGET SCENE, ENVIRONMENT & ART DIRECTION:
${prompt}`;

    const requestParts = [...imageParts, { text: finalPrompt }];

    // Schnelle & stabile Modellkaskade: gemini-2.5-flash-image (2K, ~8s) primär, gemini-3.1 als Fallback
    const MODELS_TO_TRY = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
    let finalImageResult: string | null = null;
    let lastFinishReason: string | null = null;
    let lastTextResult: string | null = null;
    let successfulModelName: string = 'gemini-2.5-flash-image';

    const runWithModel = async (modelName: string, parts: any[]) => {
      const config: any = {
        safetySettings: SAFETY_SETTINGS,
      };
      if (modelName === 'gemini-2.5-flash-image' || modelName === 'gemini-3.1-flash-image') {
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

    // Stufe 1: Schnelles Hauptmodell gemini-2.5-flash-image (2K)
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        if (attempt > 1) await new Promise(r => setTimeout(r, 2000));
        console.log(`[The Vibe 2K] Versuch ${attempt} mit gemini-2.5-flash-image...`);
        const { imageResult, textResult, finishReason } = await runWithModel('gemini-2.5-flash-image', requestParts);
        lastFinishReason = finishReason;
        if (textResult) lastTextResult = textResult;
        if (imageResult) {
          finalImageResult = imageResult;
          successfulModelName = 'gemini-2.5-flash-image';
          break;
        }
      } catch (err: any) {
        console.warn(`[gemini-2.5-flash-image] Versuch ${attempt} fehlgeschlagen:`, err?.message || err);
      }
    }

    // Stufe 2: Fallback auf gemini-3.1-flash-image (2K)
    if (!finalImageResult) {
      try {
        console.log(`[The Vibe 2K] Fallback auf gemini-3.1-flash-image...`);
        const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-image', requestParts);
        lastFinishReason = finishReason;
        if (textResult) lastTextResult = textResult;
        if (imageResult) {
          finalImageResult = imageResult;
          successfulModelName = 'gemini-3.1-flash-image';
        }
      } catch (err: any) {
        console.warn(`[gemini-3.1-flash-image] Fallback fehlgeschlagen:`, err?.message || err);
      }
    }

    // Stufe 3: Fallback auf gemini-3.1-flash-lite-image
    if (!finalImageResult) {
      try {
        console.log(`[The Vibe 2K] Fallback auf gemini-3.1-flash-lite-image...`);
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
    if (!finalImageResult && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
      console.log(`[The Vibe] Neutraler Fallback-Versuch (${lastFinishReason})...`);
      const cleanUserPrompt = prompt.replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ').replace(/\s+/g, ' ').trim();
      const fallbackPrompt = `Erstelle ein professionelles, stilvolles Porträtfoto: ${cleanUserPrompt}. Natürliche Ausstrahlung, authentische Gesichtszüge, fotorealistische Qualität und stimmige Studiobeleuchtung.`;

      for (const modelName of MODELS_TO_TRY) {
        try {
          const { imageResult } = await runWithModel(modelName, [...imageParts, { text: fallbackPrompt }]);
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
      headers: { "Content-Type": "application/json" },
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler bei der Bildgenerierung." }),
    };
  }
};

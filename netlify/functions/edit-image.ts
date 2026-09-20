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

    const requestParts: any[] = [];
    let multiReferenceDirective = "";

    if (Array.isArray(imagesList) && imagesList.length > 0) {
      const sortedImages = [...imagesList].sort((a, b) => {
        if (a.role === 'portrait' && b.role !== 'portrait') return -1;
        if (b.role === 'portrait' && a.role !== 'portrait') return 1;
        if (a.role === 'fullbody' && b.role === 'general') return -1;
        if (b.role === 'fullbody' && a.role === 'general') return 1;
        return 0;
      });

      if (sortedImages.length > 1) {
        sortedImages.forEach((imgObj: any, index: number) => {
          const cleanData = imgObj.image.includes(",") ? imgObj.image.split(",")[1] : imgObj.image;
          const isHead = index === 0;
          requestParts.push({
            text: isHead
              ? "=== REFERENCE IMAGE 1: [MASTER FACE, HAIR & BIOMETRIC IDENTITY SOURCE] ===\n(CRITICAL MANDATORY INSTRUCTION: The face, eyes, nose, lips, facial geometry, hairstyle, hair color, and identity of the final generated person MUST 100% EXCLUSIVELY come from this Image 1. DO NOT ALTER OR MORPH THIS FACE OR HAIR COLOR. Preserve any visible neck/throat/chest tattoos from this Image 1.)"
              : "=== REFERENCE IMAGE 2: [BODY STATURE, POSE & BODY INK REFERENCE] ===\n(CRITICAL MANDATORY INSTRUCTION: Use the body posture, physique, body shape, and any visible arm/leg/body tattoos from this Image 2. STRICTLY FORBIDDEN TO USE THE HEAD OR FACE FROM THIS IMAGE 2. IGNORE AND DISCARD THE FACE IN THIS IMAGE 2 COMPLETELY.)"
          });
          requestParts.push({
            inlineData: {
              mimeType: imgObj.mimeType || "image/jpeg",
              data: cleanData,
            }
          });
        });

        multiReferenceDirective = `CRITICAL MANDATORY MULTI-REFERENCE FACE-REPLACEMENT & FUSION DIRECTIVE:
1. MASTER FACE & IDENTITY LOCK (100% FROM IMAGE 1): The person in the output image MUST have the EXACT face, eyes, eyebrows, nose, lips (preserve full natural volume of upper and lower lips, exact cupid's bow shape, never thin the lips), chin, hairstyle, natural smile lines around the mouth, and facial expression of REFERENCE IMAGE 1.
2. VIBRANT HAIR COLOR LOCK: If the master identity in Image 1 has dyed or distinctive red/crimson/vibrant hair, LOCK this exact hue and saturation. Under NO circumstances desaturate, darken to brown, or bleach to blonde, regardless of room or ambient lighting.
3. STRICT FORBIDDEN OVERRIDE (IMAGE 2 HEAD IS FORBIDDEN): Under NO circumstances may the face, eyes, or head from REFERENCE IMAGE 2 be used! The head in Image 2 is a placeholder and must be completely replaced by the head from Image 1.
4. BODY & STATURE (FROM IMAGE 2): Transfer the body posture, physique, and pose from REFERENCE IMAGE 2 onto the character. ${options.keepClothing ? 'Retain the exact clothing and styling from Reference Image 2.' : 'Adapt the clothing, styling, and outfit organically to the target scene environment (do NOT blindly copy the suit/clothing from Image 2 if the scene calls for different attire).'}
5. UNIFIED TATTOO INTEGRITY LOCK: Faithfully preserve all genuine visible tattoos from BOTH Image 1 (neck, throat, collarbone) and Image 2 (arms, sleeves, torso, legs). Seamlessly transfer their authentic style, placement, and inking themes onto exposed skin. Do NOT erase real tattoos into blank skin. (If the reference person has clean uninked skin, maintain clean uninked skin).
6. ANATOMICAL SCALE & PROPORTIONS (ANTI-BOBBLEHEAD): Mathematically scale the head size strictly proportional to the shoulders, torso, and camera distance of Image 2. STRICTLY PREVENT disproportionately oversized heads, bobblehead effects, or shrunken bodies. The head-to-shoulder ratio must be anatomically authentic and harmonious.
7. SEAMLESS COMPOSITING: Anatomically fuse the head from Image 1 onto the body in the target scene without any seams or collage effects.`;
      } else {
        const cleanData = sortedImages[0].image.includes(",") ? sortedImages[0].image.split(",")[1] : sortedImages[0].image;
        requestParts.push({
          inlineData: {
            mimeType: sortedImages[0].mimeType || "image/jpeg",
            data: cleanData,
          }
        });
      }
    } else if (image) {
      const cleanBase64 = image.includes(",") ? image.split(",")[1] : image;
      requestParts.push({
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
      ? `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE 98%+ DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- EXAKTE LIPPENFORM & VOLLSTÄNDIGES LIPPENVOLUMEN (ANTI-THINNING):
  * Oberlippe und Unterlippe müssen exakt das volle, organische Volumen, die Fleischigkeit und Dicke des Originalfotos beibehalten.
  * Amorbogen (Cupid's Bow) links und rechts des Philtrums keinesfalls verflachen, abrunden oder dünner zeichnen – das charakteristische Lippenprofil und die Kontur 1:1 unverändert bewahren.
- AUTHENTISCHE MIMIK & LACHFALTEN (ANTI-SMOOTHING):
  * Feine Lachfalten an den Mundwinkeln, Wangenfältchen und Nasolabiallinien, die beim Lächeln/Schmunzeln entstehen, sind unantastbare Identitätsmerkmale und dürfen NIEMALS durch KI-Glättung (Airbrush/Beauty-Filter) weichgezeichnet oder entfernt werden.
  * Natürliche Hautdynamik und Fältchen beim Ausdruck 1:1 erhalten.
- STRIKTE GESICHTSSILHOUETTE & WANGENFORM: Die Wangenknochen, Wangen und Kinnkontur dürfen keinesfalls runder, breiter oder fülliger wirken als auf dem Originalfoto. Schlanke, authentische Gesichtsgeometrie 1:1 beibehalten.
- VIBRANTER HAIR-COLOR-LOCK (SPEZIELL FÜR ROT / KÜNSTLICHE FARBEN):
  * Hat die Referenzperson leuchtend rote, kirschrote oder auffällig gefärbte Haare, muss dieser exakte Farbton, die Sättigung und Leuchtkraft unter allen Umständen 1:1 erhalten bleiben!
  * Strengstes Verbot von Farbauswaschung: Haare dürfen NIEMALS zu stumpfem Braun, Dunkelblond, Kupfer oder Natur-Ginger entsättigt werden – völlig unabhängig von der Lichtstimmung des Raumes (auch bei gedämpftem, kaltem oder Kunstlicht behält das Haar seine intensive Grundfarbe).
  * Trennung von Knochenstruktur und Haarfarbe: Das rote Haar darf die Gesichtsgeometrie nicht verfälschen; die schlanke, ovale Kieferlinie und hohe Wangenknochen bleiben messerscharf und unverändert erhalten (kein Aufblähen zu runden Pausbäckchen).
- TATTOO-INTEGRITÄT & AUTHENTISCHE KÖRPERKUNST:
  * Echte Tattoos der Referenzperson (am Hals, Dekolleté, Armen/Sleeves, Händen oder Beinen) sind unverhandelbare Identitätsmerkmale! Übertrage und erhalte sichtbare Tattoos mit ihrer echten Thematik (z. B. Schriftzüge, Ornamente, Muster) organisch auf freiliegender Haut. Niemals echte Tattoos wegradieren oder durch blanke Haut ersetzen. (Wenn die Person keine Tattoos hat, bleibt die Haut sauber).
- PROPORTIONALE ANATOMIE (ANTI-BOBBLEHEAD-SCHUTZ):
  * Der Kopf muss in perfektem, anatomischem Größenverhältnis zu Schulterbreite, Halslänge und Torso stehen.
  * Absolutes Verbot von Makrozephalie (kein überdimensionierter Kopf auf zu schmalen Schultern oder kleinem Körper).
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck: Die subtile, authentische Mimik unverändert beibehalten (kein künstliches Lächeln oder andere Emotionen hinzudichten).
- Echte optische Hauttextur: Natürliche Poren, feine Mimiklinien und organische Hautbeschaffenheit unverändert beibehalten (kein Airbrush, keine Porzellanhaut, kein Weichzeichner). Der Hautton passt sich jedoch harmonisch dem Weißabgleich der Szene an.
- Schmuck & Merkmale: Sichtbarer Halsketten-Schmuck (Choker, Kreuz) oder Ohrringe nur beibehalten, wenn auf den Originalfotos vorhanden.
- FLIEßENDE ANATOMISCHE HALS- & NACKEN-INTEGRATION (KEIN AUFGESETZTER KOPF):
  * Der Übergang zwischen Unterkiefer, Kinnlinie, Hals, Nacken und Mantel-/Kleidungskragen muss organisch, anatomisch makellos und aus einem Guss sein.
  * Absolutes Verbot von „aufgesetzten Köpfen“ (kein schwimmender Kopf, kein Schnittkanten-Collagen-Look, kein unnatürlich gedehnter Hals).
  * Halssehnen, Halsmuskulatur und der Schattenwurf unter dem Kinn müssen sich nahtlos der Perspektive und Drehung des Körpers im Raum anpassen.
- STABILER BLICKWINKEL & KOPFAUSRICHTUNG ZUR KAMERA (ANTI-PROFIL-VERLUST):
  * Um 90-100% biometrische Wiedererkennung zu garantieren, muss der Kopf zur Kamera hin orientiert bleiben (direkter Blickkontakt / Eye-Level wie auf dem Referenzporträt).
  * Niemals den Kopf in ein starkes Seitenprofil oder weggedrehten Winkel zwingen, da dies die biometrischen Merkmale der Augen und Nase zerstört.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`
      : "Halte die Person gut erkennbar.";

    const clothingInstruction = options.keepClothing
      ? "Behalte Kleidung und Styling vom Originalfoto bei."
      : "Passe das Outfit stilvoll und anatomisch perfekt an die Szene an.";

    // 85mm f/1.4 Telephoto Portrait Lens Directive
    const photorealismDirective = "High-end portrait shot on 85mm f/1.4 portrait prime lens, natural telephoto facial compression (zero wide-angle barrel distortion), tack-sharp focus on the eyes, natural micro-pores, uncompressed medium format sensor resolution, cinematic physical lighting.";

    // Zweistufige Weißabgleichs-Kalibrierung & Umgebungslicht-Integration (Anti-Sticker / Weiches-Licht-Harmonisierung)
    const lightingHarmonizationDirective = `TWO-PHASE WHITE BALANCE & AMBIENT LIGHT HARMONIZATION (ZERO STICKER EFFECT):
1. PRE-COMPOSITING WHITE BALANCE ALIGNMENT:
   - Before final rendering, calibrate and synchronize the color temperature (Kelvin) and white balance between the subject and the target environment.
   - The model's skin tone MUST adopt the exact white balance and neutral point of the target scene/background. Strip away any warm tungsten/lamp tint or studio flash cast from the source photo whenever the new scene has a different lighting temperature (e.g. cold overcast 6500K daylight, neutral studio, or moody twilight).
2. FINAL AMBIENT LIGHT FUSION (SOFT LIGHT / WEICHES LICHT INTEGRATION):
   - At the final stage, wrap the target environment's ambient light physically and naturally around the person.
   - Directional key light, soft fill light, ambient bounce, environmental reflections, and cast shadows on the face, forehead, cheeks, neck, and hair MUST match the background 100%.
   - STRICTLY FORBIDDEN to leave the face glowing brighter than the scene or carrying a conflicting color cast. The person and the background must look as if they were captured by the same camera under the exact same real-world light.`;

    const finalPrompt = `DIRECTIVE 1: STRICT BIOMETRIC IDENTITY PRESERVATION & PHOTO-TO-PHOTO EDITING.
${identityInstruction}
${multiReferenceDirective ? `\n${multiReferenceDirective}\n` : ''}
DIRECTIVE 2: OPTICAL CAPTURE PARAMETERS:
${photorealismDirective}
${clothingInstruction}

DIRECTIVE 3: WHITE BALANCE & AMBIENT LIGHT HARMONIZATION:
${lightingHarmonizationDirective}

DIRECTIVE 4: TARGET SCENE, ENVIRONMENT & ART DIRECTION:
${prompt}`;

    requestParts.push({ text: finalPrompt });

    // Schnelle & stabile Modellkaskade: gemini-2.5-flash-image (2K, ~8s) primär, gemini-3.1 als Fallback
    const MODELS_TO_TRY = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
    let finalImageResult: string | null = null;
    let lastFinishReason: string | null = null;
    let lastTextResult: string | null = null;
    let successfulModelName: string = 'gemini-2.5-flash-image';
    const startTime = Date.now();
    const hasTimeRemaining = () => (Date.now() - startTime) < 21000;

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
    try {
      console.log(`[The Vibe 2K] Hauptversuch mit gemini-2.5-flash-image...`);
      const { imageResult, textResult, finishReason } = await runWithModel('gemini-2.5-flash-image', requestParts);
      lastFinishReason = finishReason;
      if (textResult) lastTextResult = textResult;
      if (imageResult) {
        finalImageResult = imageResult;
        successfulModelName = 'gemini-2.5-flash-image';
      }
    } catch (err: any) {
      console.warn(`[gemini-2.5-flash-image] Fehlgeschlagen:`, err?.message || err);
    }

    // Stufe 2: Fallback auf gemini-3.1-flash-image (2K), falls Zeitbudget vorhanden
    if (!finalImageResult && hasTimeRemaining()) {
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

    // Stufe 3: Schneller Fallback auf gemini-3.1-flash-lite-image
    if (!finalImageResult && hasTimeRemaining()) {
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
    if (!finalImageResult && hasTimeRemaining() && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
      console.log(`[The Vibe] Neutraler Fallback-Versuch (${lastFinishReason})...`);
      const cleanUserPrompt = prompt.replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ').replace(/\s+/g, ' ').trim();
      const fallbackPrompt = `Erstelle ein professionelles, stilvolles Porträtfoto: ${cleanUserPrompt}. Natürliche Ausstrahlung, authentische Gesichtszüge, fotorealistische Qualität und stimmige Studiobeleuchtung.`;

      for (const modelName of MODELS_TO_TRY) {
        try {
          const fallbackParts = [...requestParts.slice(0, -1), { text: fallbackPrompt }];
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

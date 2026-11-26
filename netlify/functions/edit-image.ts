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

const VALID_ASPECT_RATIOS = new Set(["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"]);

function sanitizePrompt(rawPrompt: string): string {
  return rawPrompt
    .replace(/👄\s*MOUTH_LOCK:[^\n]*\n?/gi, '')
    .replace(/IDENTITY_SHIELD:[^\n]*\n?/gi, '')
    .replace(/\n?NEGATIVE PROMPT:[^\n]*/gi, '')
    .replace(/\s*--(?:ar|v|q|stylize|style)\s+\S+/gi, '')
    .replace(/\bultra-wide\s+24mm\b/gi, '50mm')
    .replace(/\b(?:24|28|35)mm\b/gi, '50mm')
    .replace(/\bwide-angle\b/gi, '50mm natural perspective')
    .replace(/\bweite\s+schärfentiefe\b/gi, 'harmonische 50mm-Tiefenschärfe')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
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

    if (!prompt) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: "Kein Prompt angegeben." }) };
    }

    const cleanPrompt = sanitizePrompt(prompt);
    const generationMode: 'head_lock' | 'free_pose' | 'background_only' =
      options?.generationMode === 'free_pose' || options?.generationMode === 'background_only'
        ? options.generationMode
        : 'head_lock';

    const requestedAspectRatio =
      typeof options?.aspectRatio === 'string' && VALID_ASPECT_RATIOS.has(options.aspectRatio)
        ? options.aspectRatio
        : undefined;
    const effectiveAspectRatio =
      generationMode === 'background_only'
        ? undefined
        : (requestedAspectRatio || (generationMode === 'head_lock' ? '3:4' : undefined));

    const wantsEyeCover = /sonnenbrille|sunglasses|augenbinde|blindfold|schlafmaske|brille/i.test(cleanPrompt);
    const hasExplicitTattoos = options?.hasTattoos === true || /tattoo|tätowier/i.test(cleanPrompt);
    const wantsHairChange = /(?:haar|hair|frisur|perücke|wig).*(?:färb|gefärbt|getönt|blond|rot|pink|blau|grün|weiß|silber|grau|blumen|pfingstrosen)|blumenhaar/i.test(cleanPrompt);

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
        multiReferenceDirective = `Referenz-Instruktionen für diese reale Person:
- Bild 1 ist die einzige Gesichts- und Kopf-Referenz: Die unverfälschte Gesichtsidentität, Knochenstruktur, Augen, Nase, Lippen, der reale Gesichtsausdruck (exakt wie in Bild 1), vorhandenes Augen-Make-up und die echte Hautstruktur mit Poren MÜSSEN zu 100% aus Bild 1 stammen. Niemals das Gesicht durch Bild 2 ersetzen.
- Bild 2 ist die Körper- und Statur-Referenz: Übernimm ausschließlich den realen Körperbau, die Schulterbreite und die Statur ab Halsansatz aus Bild 2. Das Gesicht aus Bild 2 wird vollständig ignoriert.${hasExplicitTattoos ? ' Alle sichtbaren echten Tätowierungen (Tattoos) detailgetreu übernehmen.' : ' Niemals künstliche Tätowierungen erfinden, wenn die Person auf der Referenz keine hat.'}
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

    const ai = getAiClient();

    let finalPrompt = "";

    if (generationMode === 'background_only') {
      finalPrompt = `Professionelle Fotobearbeitung (NUR HINTERGRUND ERSETZEN):
- Die gesamte Person aus dem Originalfoto (Gesicht, offene/geschlossene Augen, exakter Blick, Mimik, Haare, Kopfhaltung, exakte Körperpose, Bildposition sowie die komplette Original-Kleidung, Schmuck, Piercings und Hautmerkmale) MUSS unverändert an exakt derselben Position bleiben.
- Verändere WEDER das Gesicht NOCH die Kleidung NOCH die Körperhaltung der Person. Erfinde keinen neuen Schmuck und keine Sonnenbrille hinzu.
- Ersetze ausschließlich den Hintergrund und die Umgebung hinter der Person durch: ${cleanPrompt}.
- Passe lediglich den natürlichen Lichtschein an den äußeren Haar- und Schulterkanten physikalisch stimmig an die neue Umgebung an (keine harten Ausschneidekanten, kein Ghosting, fotorealistische Tiefenschärfe).`;
    } else {
      const identityInstruction = options.keepIdentity !== false
        ? `ABSOLUTE IDENTITÄTS-KONSTANTE — DO NOT TOUCH THE FACE:
- Das Gesicht aus Bild 1 ist unantastbar (DO NOT CHANGE THE FACE): Kopfform, Gesichtsproportionen, Knochenbau, exakte Augenform, Lidfalten, Augenabstand, Nasenform, Wangen und Kinnlinie müssen 1:1 unverändert aus Bild 1 übernommen werden (kein Morphing, kein Beauty-Filter, kein AI-Smoothing).
- MUND-REGEL (MUND ZU BLEIBT MUND ZU): Ist der Mund in Bild 1 geschlossen, MUSS der Mund zu 100% geschlossen bleiben! Niemals den Mund öffnen, niemals Zähne zeigen oder hinzuerfinden, niemals ein fremdes breites Lachen erzeugen. Die exakte Lippenform und Mundpartie aus Bild 1 1:1 beibehalten.
- AUGEN & BLICK (1:1 AUGENFORM): Exakte Augenform, Lidkontur, Blickintensität und vorhandenes Augen-Make-up (z. B. Lidstrich/Eyeliner) 1:1 aus Bild 1 erhalten (Augen niemals schmaler kneifen oder verformen). Sind die Augen in Bild 1 geöffnet, bleiben beide Augen klar geöffnet mit direktem Blick in die Kamera. ${wantsEyeCover ? 'Gewünschte Brille/Augenbedeckung gemäß Szene umsetzen.' : 'Augenpartie vollständig frei lassen (keine ungefragte Sonnenbrille).'}
- KEINE ERFUNDENEN PIERCINGS ODER SCHMUCK: Niemals Nasenpiercings, Nasenstecker, Lippenstecker, Muttermale oder fremde Ohrringe aus kleinen Lichtreflexen auf der Haut erfinden! Die Nase bleibt frei von Piercings, sofern im Original kein eindeutiger Metallring existiert.
- HAARFARBE & FRISUR (1:1 ORIGINAL): ${wantsHairChange ? 'Gewünschte Haar-Idee gemäß Szene umsetzen, Gesicht und Hautton dabei unverändert lassen.' : 'Exakte originale Haarfarbe, Haarschnitt und Haarlänge aus Bild 1 zu 100% unverändert beibehalten (Kurzhaar bleibt Kurzhaar – niemals längere Locken erfinden, niemals Haare umfärben oder vom Wind unkenntlich zerzausen!).'}
- NATÜRLICHER HAUTTON & ALTER: Den echten natürlichen Hautton, Teint, biologisches Alter und echte Hautporen aus Bild 1 exakt erhalten (niemals kalkweiß ausbleichen oder künstlich altern).
- TATTOO-REGEL: ${hasExplicitTattoos ? 'Sichtbare echte Tätowierungen aus den Referenzbildern detailgetreu erhalten.' : 'Keine künstlichen Tätowierungen hinzuerfinden, die im Original nicht existieren.'}`
        : "Halte die Person gut erkennbar.";

      const modeInstruction = generationMode === 'head_lock'
        ? "MODUS KOPF-LOCK (NATÜRLICH AUFRECHTE FRONTALE HALTUNG): Positioniere den Kopf anatomisch natürlich und aufrecht passend zu Hals und Schultern (übertrage NIEMALS eine schräge Selfie-Kopfneigung als abgeknickten Schiefhals auf einen aufrecht stehenden oder sitzenden Körper!). Das Gesicht zeigt frontal zur Kamera mit direktem Blickkontakt – niemals seitlich wegdrehen."
        : "MODUS FREIE KÖRPERPOSE & SZENE (NUR KÖRPER VARIABEL – DO NOT TOUCH THE FACE): Variiere ausschließlich die Körperhaltung, Sitz-/Stehposition, Gestik und Szenendynamik. Das Gesicht selbst bleibt UNBERÜHRT: Der Kopf sitzt natürlich aufrecht und wendet sich frontal mit direktem Blickkontakt zur Kamera (niemals ins Seitenprofil oder Halbprofil wegdrehen!), geschlossener Mund bleibt geschlossen (keine Zähne erfinden!) und die exakte Frisur aus Bild 1 bleibt erhalten.";

      const clothingInstruction = options.keepClothing
        ? "STRIKTER KLEIDUNGS-ERHALT (VORRANG VOR SZENEN-OUTFIT): Die Person behält zwingend exakt ihre originale Kleidung, Farbe und Schnittform aus dem Referenzfoto an! Ignoriere jegliche abweichenden Kleidungs-, Anzug-, Kleid- oder schulterfreien Vorgaben aus der Szenenbeschreibung vollständig – übernimm aus der Szene ausschließlich Umgebung, Requisiten und Lichtstimmung."
        : "SZENEN-OUTFIT AKTIV: Ersetze die ursprüngliche Kleidung aus dem Referenzfoto vollständig und stimmig durch das in der Szene beschriebene Outfit bzw. Styling (keine Reste des alten Oberteils/Kleids aus dem Originalfoto beibehalten).";

      const bodyTypeInstruction = options?.bodyType
        ? `STATUR & KÖRPERBAU: ${options.bodyType}. Harmonisch, anatomisch präzise und passend zur Person abbilden.`
        : "";

      const photorealismDirective = "OPTIK & PERSPEKTIVE (50mm MENSCHLICHES AUGE): Aufgenommen mit verzerrungsfreier 50mm-Normalbrennweite (exakt die natürliche Perspektive des menschlichen Auges). Striktes Verbot von 24mm/28mm/35mm Smartphone-Weitwinkelverzerrung (keine vergrößerte Nase, keine verzogenen Augen- oder Gesichtskonturen). Unkomprimierte Sensor-Mikroschärfe mit Fokus auf den Augen, echte Hautporen, harmonische Tiefenschärfe, zero beauty filter.";

      finalPrompt = `Professionelle Fotografie: ${cleanPrompt}.
${multiReferenceDirective ? `${multiReferenceDirective}\n\n` : ''}${identityInstruction}
${modeInstruction}
${bodyTypeInstruction ? `${bodyTypeInstruction}\n` : ''}${clothingInstruction}
${photorealismDirective}`;
    }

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
          ...(effectiveAspectRatio ? { aspectRatio: effectiveAspectRatio } : {}),
        };
      }
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config,
      });
      return extractFromResponse(response);
    };

    const isBillingExhaustedError = (err: any): boolean => {
      const msg = String(err?.message || '');
      const status = err?.status ?? err?.statusCode ?? err?.code;
      return status === 402 || msg.includes('402') || msg.includes('RESOURCE_EXHAUSTED');
    };

    const throwBillingError = (): never => {
      const billingErr: any = new Error(
        "Google AI Studio Guthaben aufgebraucht (HTTP 402 / RESOURCE_EXHAUSTED). Bitte Prepaid-Guthaben unter https://ai.studio/projects aufladen."
      );
      billingErr.statusCode = 402;
      throw billingErr;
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
      if (isBillingExhaustedError(err)) throwBillingError();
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
          if (isBillingExhaustedError(retryErr)) throwBillingError();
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
        if (isBillingExhaustedError(err)) throwBillingError();
        console.warn(`[gemini-3.1-flash-lite-image] Fallback fehlgeschlagen:`, err?.message || err);
      }
    }

    // Sicherheits-Heuristik-Retry falls geblockt
    if (!finalImageResult && hasTimeRemaining() && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
      console.log(`[The Vibe] Neutraler Fallback-Versuch (${lastFinishReason})...`);
      const cleanUserPrompt = cleanPrompt.replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ').replace(/\s+/g, ' ').trim();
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
    const statusCode = err?.statusCode === 402 ? 402 : 500;
    return {
      statusCode,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "Fehler bei der Bildgenerierung." }),
    };
  }
};

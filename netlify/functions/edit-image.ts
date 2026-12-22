import type { Handler } from "@netlify/functions";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { GoogleGenAI, HarmCategory, HarmBlockThreshold, ThinkingLevel } from "@google/genai";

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
    const wantsHairChange = /(?:haar|hair|frisur|perücke|wig).*(?:änder|wechs|neu|vorschau|färb|gefärbt|getönt|blond|rot|pink|blau|grün|weiß|silber|grau|blumen|pfingstrosen)|blumenhaar|kurzhaarfrisur|\b(?:bob|kitty cut|birkin bangs|long layers|pixie cut|glatze|soft mullet|mod cut|textured crop|buzz cut|side part|crew cut|quiff|ponny|pony)\b/i.test(cleanPrompt);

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

    // Flaggschiff: gemini-3.1-flash-image (Banana 2) oder gemini-nano-banana-3 (Banana 3 Minimal) in nativer 2K-Auflösung
    const selectedModel = options?.imageModel === 'banana3' ? 'gemini-nano-banana-3' : 'gemini-3.1-flash-image';
    let finalImageResult: string | null = null;
    let lastFinishReason: string | null = null;
    let lastTextResult: string | null = null;
    let successfulModelName: string = selectedModel;
    const startTime = Date.now();
    const hasTimeRemaining = () => (Date.now() - startTime) < 21000;

    const runWithModel = async (modelName: string, parts: any[]) => {
      const config: any = {
        safetySettings: SAFETY_SETTINGS,
        imageConfig: {
          imageSize: "2K",
          ...(effectiveAspectRatio ? { aspectRatio: effectiveAspectRatio } : {}),
        },
      };
      if (modelName === 'gemini-nano-banana-3') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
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

    // Strikte 1-Call-Garantie: Genau 1 Versuch mit dem gewählten Modell (2K)
    try {
      console.log(`[The Vibe 2K] Einzelner Versuch mit ${selectedModel} (2K)...`);
      const { imageResult, textResult, finishReason } = await runWithModel(selectedModel, requestParts);
      lastFinishReason = finishReason;
      if (textResult) lastTextResult = textResult;
      if (imageResult) {
        finalImageResult = imageResult;
        successfulModelName = selectedModel;
      }
    } catch (err: any) {
      if (isBillingExhaustedError(err)) throwBillingError();
      console.error(`[${selectedModel}] Fehlgeschlagen:`, err?.message || err);
      throw new Error(`Google API Fehler: ${err?.message || 'Bildgenerierung fehlgeschlagen.'}`);
    }

    if (!finalImageResult) {
      if (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY') {
        throw new Error("Die Bildgenerierung wurde aufgrund von Sicherheitsrichtlinien angehalten. Bitte wähle eine neutralere Formulierung.");
      }
      throw new Error(lastTextResult || "Es konnte kein Bild generiert werden. Bitte formuliere den Prompt leicht um.");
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

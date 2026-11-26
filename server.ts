import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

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

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) {
    throw new Error("Kein Gemini API-Schlüssel konfiguriert. Bitte prüfe die API-Schlüssel-Einstellungen.");
  }
  return key;
}

function getAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3001;

  // JSON Body Parser with high payload limit for base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", hasApiKey: Boolean(process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY) });
  });

  // Prompt enhancement endpoint
  app.post("/api/enhance-prompt", async (req, res) => {
    try {
      const { prompt = "", mode = "creative" } = req.body;
      const ai = getAiClient();

      // Kern-Prompt für den Veredeler isolieren (alte Schutz-Header & Midjourney-Flags entfernen)
      const corePrompt = sanitizePrompt(prompt);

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

      return res.json({ enhancedPrompt: enhancedText });
    } catch (err: any) {
      console.error("Fehler in /api/enhance-prompt:", err);
      return res.status(500).json({ error: err.message || "Fehler beim Verfeinern des Prompts." });
    }
  });

  // Helper to extract image or text from model response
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

  // Image editing endpoint
  app.post("/api/edit-image", async (req, res) => {
    try {
      const { image, imagesList, mimeType = "image/jpeg", prompt, options = { keepClothing: true, keepIdentity: true } } = req.body;

      if (!prompt) {
        return res.status(400).json({ error: "Kein Prompt angegeben." });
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
        return res.status(400).json({ error: "Kein Bild übergeben." });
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

      // Flagship gemini-3.1-flash-image with 2K resolution is primary.
      // Retry transient errors/rate limits before dropping down to lite to prevent quality loss in batch mode.
      let finalImageResult: string | null = null;
      let lastFinishReason: string | null = null;
      let lastTextResult: string | null = null;
      let successfulModelName: string = 'gemini-3.1-flash-image';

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

      // Step 1: Try flagship model up to 2 times with a short pause if rate-limited
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          if (attempt > 1) {
            console.log(`[Batch-Stabilität] Pause 1.8s vor erneutem Versuch mit gemini-3.1-flash-image...`);
            await new Promise(r => setTimeout(r, 1800));
          }
          const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-image', requestParts);
          lastFinishReason = finishReason;
          if (textResult) lastTextResult = textResult;
          if (imageResult) {
            finalImageResult = imageResult;
            successfulModelName = 'gemini-3.1-flash-image';
            console.log(`[Erfolg] Hochauflösendes 2K-Ergebnis mit gemini-3.1-flash-image generiert.`);
            break;
          }
        } catch (attemptErr: any) {
          if (isBillingExhaustedError(attemptErr)) throwBillingError();
          console.warn(`[gemini-3.1-flash-image] Versuch ${attempt} fehlgeschlagen:`, attemptErr?.message || attemptErr);
        }
      }

      // Step 2: Only if flagship failed after retries, try backup model
      if (!finalImageResult) {
        try {
          console.warn(`[Modell-Fallback] Wechsle zu Backup-Modell gemini-3.1-flash-lite-image...`);
          const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-lite-image', requestParts);
          lastFinishReason = finishReason;
          if (textResult) lastTextResult = textResult;
          if (imageResult) {
            finalImageResult = imageResult;
            successfulModelName = 'gemini-3.1-flash-lite-image';
          }
        } catch (liteErr: any) {
          if (isBillingExhaustedError(liteErr)) throwBillingError();
          console.warn(`[gemini-3.1-flash-lite-image] Fallback fehlgeschlagen:`, liteErr?.message || liteErr);
        }
      }

      // Automatic fallback retry if blocked by safety heuristics or image error
      if (!finalImageResult && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
        console.log(`Erster Versuch gestoppt (${lastFinishReason}), starte optimierten neutralen Fallback-Versuch...`);

        const cleanUserPrompt = cleanPrompt
          .replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const fallbackPrompt = `Erstelle ein professionelles, stilvolles Porträtfoto: ${cleanUserPrompt}. Natürliche Ausstrahlung, authentische Gesichtszüge, fotorealistische Qualität und stimmige Studiobeleuchtung.`;

        const fallbackModels = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
        for (const modelName of fallbackModels) {
          try {
            const fallbackParts = [...requestParts.slice(0, -1), { text: fallbackPrompt }];
            const fallbackResponse = await ai.models.generateContent({
              model: modelName,
              contents: {
                parts: fallbackParts,
              },
              config: {
                safetySettings: SAFETY_SETTINGS,
              },
            });

            const { imageResult } = extractFromResponse(fallbackResponse);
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
        if (lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER') {
          throw new Error("Die Bildbearbeitung konnte für dieses Foto/Prompt nicht abgeschlossen werden. Bitte klicke auf '✨ Verbessere Prompt' oder formuliere die Beschreibung leicht um.");
        } else if (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY') {
          throw new Error("Die Bildgenerierung wurde aufgrund von Sicherheitsrichtlinien angehalten. Bitte wähle eine neutralere Formulierung.");
        } else if (lastTextResult) {
          throw new Error(`Hinweis der KI: ${lastTextResult}`);
        }
        throw new Error("Es konnte kein Bild generiert werden. Bitte versuche es mit einem leicht angepassten Prompt oder einem anderen Foto.");
      }

      return res.json({
        result: finalImageResult,
        modelUsed: successfulModelName,
        resolution: successfulModelName.includes('lite') ? 'Standard' : '2K',
      });
    } catch (err: any) {
      console.error("Fehler in /api/edit-image:", err);
      const statusCode = err?.statusCode === 402 ? 402 : 500;
      return res.status(statusCode).json({ error: err.message || "Fehler bei der Bildgenerierung." });
    }
  });

  // Video generation endpoint
  app.post("/api/generate-video", async (req, res) => {
    try {
      const { image, mimeType = "image/jpeg", prompt, resolution = "720p", aspectRatio = "16:9", motionEffect } = req.body;

      if (!image) {
        return res.status(400).json({ error: "Kein Bild übergeben." });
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

      // Poll until completed
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (!downloadLink) {
        throw new Error("Fehler: Videogenerierung abgeschlossen, aber kein Video-Link vorhanden.");
      }

      // Fetch the generated video securely on the server and return as data url or stream
      const apiKey = getApiKey();
      const videoRes = await fetch(`${downloadLink}&key=${apiKey}`);
      if (!videoRes.ok) {
        throw new Error(`Video-Download fehlgeschlagen mit Status: ${videoRes.status}`);
      }

      const arrayBuffer = await videoRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const videoBase64 = `data:video/mp4;base64,${buffer.toString("base64")}`;

      return res.json({ result: videoBase64 });
    } catch (err: any) {
      console.error("Fehler in /api/generate-video:", err);
      return res.status(500).json({ error: err.message || "Fehler bei der Videogenerierung." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

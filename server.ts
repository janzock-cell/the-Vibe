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
  const PORT = 3000;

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

      return res.json({ enhancedPrompt: finalResult });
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
        return res.status(400).json({ error: "Kein Bild übergeben." });
      }

      if (!prompt) {
        return res.status(400).json({ error: "Kein Prompt angegeben." });
      }

      const ai = getAiClient();

      const identityInstruction = options.keepIdentity
        ? `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE 98%+ DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck: Die subtile, authentische Mimik unverändert beibehalten (kein künstliches Lächeln oder andere Emotionen hinzudichten).
- Schmuck & Merkmale: Sichtbarer Halsketten-Schmuck (Choker, Kreuz), Ohrringe und Tattoos müssen harmonisch und scharf beibehalten werden.
- FLIEßENDE ANATOMISCHE HALS- & NACKEN-INTEGRATION (KEIN AUFGESETZTER KOPF):
  * Der Übergang zwischen Unterkiefer, Kinnlinie, Hals, Nacken und Mantel-/Kleidungskragen muss organisch, anatomisch makellos und aus einem Guss sein.
  * Absolutes Verbot von „aufgesetzten Köpfen“ (kein schwimmender Kopf, kein Schnittkanten-Collagen-Look, kein unnatürlich gedehnter Hals).
  * Halssehnen, Halsmuskulatur und der Schattenwurf unter dem Kinn müssen sich nahtlos der Perspektive und Drehung des Körpers im Raum anpassen.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`
        : "Halte die Person gut erkennbar.";

      const clothingInstruction = options.keepClothing
        ? "Behalte Kleidung und Styling vom Originalfoto bei."
        : "Passe das Outfit stilvoll an die Szene an.";

      const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf den Augen. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

      const finalPrompt = `DIRECTIVE 1: STRICT BIOMETRIC IDENTITY PRESERVATION & PHOTO-TO-PHOTO EDITING.
${identityInstruction}
${multiReferenceDirective ? `\n${multiReferenceDirective}\n` : ''}
DIRECTIVE 2: OPTICAL CAPTURE PARAMETERS:
${photorealismDirective}
${clothingInstruction}

DIRECTIVE 3: TARGET SCENE, ENVIRONMENT & ART DIRECTION:
${prompt}`;

      const requestParts = [...imageParts, { text: finalPrompt }];

      // Flagship gemini-3.1-flash-image with 2K resolution is primary.
      // Retry transient errors/rate limits before dropping down to lite to prevent quality loss in batch mode.
      let finalImageResult: string | null = null;
      let lastFinishReason: string | null = null;
      let lastTextResult: string | null = null;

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
            console.log(`[Erfolg] Hochauflösendes 2K-Ergebnis mit gemini-3.1-flash-image generiert.`);
            break;
          }
        } catch (attemptErr: any) {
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
          }
        } catch (liteErr: any) {
          console.warn(`[gemini-3.1-flash-lite-image] Fallback fehlgeschlagen:`, liteErr?.message || liteErr);
        }
      }

      // Automatic fallback retry if blocked by safety heuristics or image error
      if (!finalImageResult && (lastFinishReason === 'SAFETY' || lastFinishReason === 'IMAGE_SAFETY' || lastFinishReason === 'IMAGE_OTHER' || lastFinishReason === 'OTHER')) {
        console.log(`Erster Versuch gestoppt (${lastFinishReason}), starte optimierten neutralen Fallback-Versuch...`);

        const cleanUserPrompt = prompt
          .replace(/[^\w\säöüÄÖÜß,.\-]/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const fallbackPrompt = `Erstelle ein professionelles, stilvolles Porträtfoto: ${cleanUserPrompt}. Natürliche Ausstrahlung, authentische Gesichtszüge, fotorealistische Qualität und stimmige Studiobeleuchtung.`;

        const fallbackModels = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
        for (const modelName of fallbackModels) {
          try {
            const fallbackResponse = await ai.models.generateContent({
              model: modelName,
              contents: {
                parts: [...imageParts, { text: fallbackPrompt }],
              },
              config: {
                safetySettings: SAFETY_SETTINGS,
              },
            });

            const { imageResult } = extractFromResponse(fallbackResponse);
            if (imageResult) {
              finalImageResult = imageResult;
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

      return res.json({ result: finalImageResult });
    } catch (err: any) {
      console.error("Fehler in /api/edit-image:", err);
      return res.status(500).json({ error: err.message || "Fehler bei der Bildgenerierung." });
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

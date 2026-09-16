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

      const systemInstruction = `Du bist ein professioneller Prompt-Engineer und Visual Director für Fotografie, Porträtkunst und kreative Bildbearbeitung.
Deine Aufgabe ist es, den Benutzer-Prompt zu verfeinern, atmosphärische Details hinzuzufügen, Lichtstimmungen (z.B. Rembrandt-Licht, goldene Stunde, sanftes diffuses Licht), Texturen, cinematische Nuancen oder Tiefenwirkung zu ergänzen.
WICHTIGE REGELN:
1. Behalte die Kernidee und Sprache des Benutzers (meist Deutsch) exakt bei.
2. Wenn der Prompt kurz ist, reichere ihn mit stimmungsvollen, fotografischen und visuellen Begriffen an.
3. Der Modus ist: "${mode === 'beauty' ? 'Beauty Studio / Porträt & Retusche' : 'Creative FX / Stilvolle Inszenierung'}".
4. Gib NUR den fertigen, optimierten Prompt-Text zurück. Keine Erklärungen, keine Anführungszeichen, keine Einleitungen oder Markdown-Formatierungen.`;

      const userMessage = prompt.trim() 
        ? `Optimiere und verfeinere diesen Bildbearbeitungs-Prompt:\n\n"${prompt.trim()}"`
        : `Erstelle einen inspirierenden, kreativen Bildbearbeitungs-Prompt für den Modus ${mode}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: userMessage,
        config: {
          systemInstruction,
          safetySettings: SAFETY_SETTINGS,
          temperature: 0.7,
        },
      });

      const enhancedText = response.text?.trim() || prompt.trim();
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
- Bild 1 ist das Porträt (Kopf & Gesicht): Die unverfälschte Gesichtsidentität, Knochenstruktur, Augen, Nase, Lippen, der reale Gesichtsausdruck (kein künstliches Lächeln hinzufügen, Mimik unverändert beibehalten) und die echte Hautstruktur mit Poren MÜSSEN zu 100% aus Bild 1 stammen. Niemals das Gesicht neu malen oder verfremden.
- Bild 2 ist die Körper- und Statur-Referenz: Übernimm die Statur, den realen Körperbau sowie alle sichtbaren Tätowierungen (Tattoos) an Armen, Beinen, Händen und Körper detailgetreu aus Bild 2.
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

      if (!prompt) {
        return res.status(400).json({ error: "Kein Prompt angegeben." });
      }

      const ai = getAiClient();

      const identityInstruction = options.keepIdentity
        ? `ABSOLUTE IDENTITÄTS-KONSTANTE & GESICHTSSCHUTZ (MAXIMALE 98%+ DETAILTREUE):
- Die Person auf dem Referenzfoto ist eine reale menschliche Identität. Das Gesicht ist der unantastbare geometrische Anker: Augenform, Lidfalten, Irisreflexion, Blick, Augenbrauen, Nasenrücken, Lippenkontur, Wangenknochen und Kinnlinie müssen 1:1 originalgetreu erhalten bleiben.
- Strengstes Verbot von Gesichts-Morphing, AI-Smoothing oder Neuzeichnung: Verändere die Knochenstruktur und Gesichtsgeometrie nicht.
- Exakter Gesichtsausdruck: Die subtile, authentische Mimik unverändert beibehalten (kein künstliches Lächeln oder andere Emotionen hinzudichten).
- Echte optische Hauttextur: Natürliche Poren, feine Mimiklinien und Hauttöne exakt beibehalten. Absolut kein Airbrush, keine Porzellanhaut, kein künstlicher Weichzeichner.
- Die gewünschte Pose, Kleidung und Studio-Lichtstimmung nahtlos und anatomisch perfekt um diesen unveränderten Kopf aufbauen.`
        : "Halte die Person gut erkennbar.";

      const clothingInstruction = options.keepClothing
        ? "Behalte Kleidung und Styling vom Originalfoto bei."
        : "Passe das Outfit stilvoll an die Szene an.";

      const photorealismDirective = "Gestochen scharfe Mittelformat-Fotografie, unkomprimierte Sensor-Mikroschärfe, natürliche Tiefenschärfe mit Fokus auf den Augen. Authentic 35mm photography, natural micro-pores, strict facial geometry preservation, zero beauty filter.";

      const finalPrompt = `Professionelle Fotografie: ${prompt}.
${multiReferenceDirective ? `${multiReferenceDirective}\n\n` : ''}${identityInstruction}
${clothingInstruction}
${photorealismDirective}`;

      const requestParts = [...imageParts, { text: finalPrompt }];

      // Flagship gemini-3.1-flash-image with 2K resolution is primary.
      // Retry transient errors/rate limits with exponential backoff before dropping down to lite to prevent quality loss in batch mode.
      const MODELS_TO_TRY = ['gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image'];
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
          };
        }
        const response = await ai.models.generateContent({
          model: modelName,
          contents: { parts },
          config,
        });
        return extractFromResponse(response);
      };

      // Step 1: Try flagship model gemini-3.1-flash-image (2K) up to 3 times with exponential backoff
      const delays = [0, 3000, 6000];
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          if (attempt > 1) {
            const waitMs = delays[attempt - 1];
            console.log(`[2K-Stabilität] Pause ${waitMs / 1000}s vor erneutem Versuch ${attempt} mit gemini-3.1-flash-image (2K)...`);
            await new Promise(r => setTimeout(r, waitMs));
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
          console.warn(`[gemini-3.1-flash-image] Versuch ${attempt} fehlgeschlagen:`, attemptErr?.message || attemptErr);
        }
      }

      // Step 2: Only if flagship failed after 3 retries, try backup model gemini-3.1-flash-lite-image
      if (!finalImageResult) {
        try {
          console.warn(`[Modell-Fallback] Flaggschiff nicht verfügbar. Wechsle zu Backup-Modell gemini-3.1-flash-lite-image...`);
          const { imageResult, textResult, finishReason } = await runWithModel('gemini-3.1-flash-lite-image', requestParts);
          lastFinishReason = finishReason;
          if (textResult) lastTextResult = textResult;
          if (imageResult) {
            finalImageResult = imageResult;
            successfulModelName = 'gemini-3.1-flash-lite-image';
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

        for (const modelName of MODELS_TO_TRY) {
          try {
            const fallbackResponse = await ai.models.generateContent({
              model: modelName,
              contents: {
                parts: [...imageParts, { text: fallbackPrompt }],
              },
              config: {
                safetySettings: SAFETY_SETTINGS,
                ...(modelName === 'gemini-3.1-flash-image' ? { imageConfig: { imageSize: "2K" } } : {})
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
        resolution: successfulModelName === 'gemini-3.1-flash-image' ? '2K' : 'Standard'
      });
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
          safetySettings: SAFETY_SETTINGS,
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

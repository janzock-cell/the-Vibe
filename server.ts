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
      
      const requestParts: any[] = [];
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
        return res.status(400).json({ error: "Kein Bild übergeben." });
      }

      if (!prompt) {
        return res.status(400).json({ error: "Kein Prompt angegeben." });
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
        : "Passe das Outfit stilvoll an die Szene an.";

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

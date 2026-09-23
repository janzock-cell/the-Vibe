import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from '@google/genai';
import { createSideBySide } from './create_comparison';

const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

const faceCropPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_face_crop.jpg';
const portraitPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
const fullbodyPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v4_sanfter_blick.jpg';
const comparisonPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_v4_sanfter_blick.jpg';

async function main() {
  console.log('=== TEST-RENDER V4: SANFTER BLICK, FEINE NASE, NATÜRLICHE LIPPEN (LENA) ===');

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-v4' } }
  });

  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');
  
  // Wir testen zuerst mit dem 1024px Headshot-Crop für maximale Poren- & Konturschärfe
  let portraitSource = faceCropPath;
  if (!fs.existsSync(portraitSource)) {
    portraitSource = portraitPath;
  }
  let portraitBase64 = fs.readFileSync(portraitSource).toString('base64');

  const scenePrompt = `Professionelle High-End Modefotografie im Ganzkörper-Format.
Szene: Minimalistischer, eleganter Edelstahl-Aufzug mit vertikalen kühlen LED-Lichtleisten.
Styling: Schlanker, femininer taillierter Hosenanzug aus feinem schwarzem Leder, körpernah geschnitten mit zierlichen, sanft abfallenden Schultern. Schwarze High Heels mit funkelnden Kristall-Knöchelriemchen.`;

  const cameraDirective = `FOTOGRAFISCHE KAMERA-PERSPEKTIVE & KÖRPER-PROPORTION (HÜFTHÖHE):
- Die Kamera befindet sich auf HÜFTHÖHE des Fotografen (ca. 1,05m über dem Boden), subtile elegante Untersicht.
- Beine lang und schlank, der Oberkörper elegant und zierlich geschnitten, sanft abfallende Schultern (keine breiten Kastenschultern).`;

  const facialFidelityDirective = `GESICHTS- & MIKROMIMIK-TREUE (UNVERÄNDERLICHE LENA IDENTITÄT AUS BILD 1):
- BLICK & AUGEN (SANFT & ENTSPANNT):
  * Lenas Blick ist sanft, ruhig, entspannt und feminin (niemals aggressiv, niemals starr, niemals grimmig oder wütend).
  * Augenform: Elegante mandelförmige Augen mit natürlich entspannten Lidern (keine runden aufgerissenen Kulleraugen).
- NASE (SCHMAL & ZIERLICH):
  * Schlanke, feine Nase – keinesfalls verdicken oder fleischig zeichnen. Die zierliche Nasenform und feinen Nasenflügel aus Bild 1 exakt beibehalten.
- MUND & KINN (FEINE NATÜRLICHE KONTUR):
  * Feine, zarte Lippen in ihrer echten Stärke aus Bild 1 (keinesfalls aufspritzen oder dicker machen).
  * Harmonisch geschlossener, natürlicher Mund, perfekt abgestimmt auf das zarte, ovale Kinn.
- BLONDE KURZHAARFRISUR, GEOMETRISCHE OHRRINGE & V-HALSKETTE:
  * 1:1 originalgetreu aus Bild 1 übernehmen.`;

  const multiReferenceDirective = `MULTI-REFERENZ FÜHRUNG:
- BILD 1 IST DAS UNANTASTBARE GESICHT: Vollständige Übernahme der zarten Gesichtszüge, des sanften Blicks und der echten Hauttextur mit natürlichen Poren.
- BILD 2 IST DIE KÖRPER- & SCHUH-REFERENZ: Übernimm die schlanke, grazil proportionierte Model-Statur, Beinlänge und die High Heels mit Doppel-Kristall-Riemchen aus Bild 2.
- FOTOREALISMUS: Unkomprimierte 35mm-Mittelformat-Schärfe, natürliche Hautporen, gestochen scharfe Wimpern, absolut kein Plastik-Weichzeichner.`;

  const fullPrompt = `${scenePrompt}

${cameraDirective}

${facialFidelityDirective}

${multiReferenceDirective}`;

  const runGeneration = async (portraitData: string, attemptName: string) => {
    console.log(`\nStarte Versuch mit [${attemptName}] auf gemini-3.1-flash-image (2K)...`);
    const parts = [
      { inlineData: { mimeType: 'image/jpeg', data: portraitData } },
      { inlineData: { mimeType: 'image/jpeg', data: fullbodyBase64 } },
      { text: fullPrompt }
    ];

    const startTime = Date.now();
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: { parts },
      config: {
        safetySettings: SAFETY_SETTINGS,
        imageConfig: { imageSize: "2K" }
      }
    });

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`Antwort erhalten nach ${elapsed}s.`);

    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      console.log(`Finish Reason: ${candidate.finishReason}`);

      if (candidate.content && Array.isArray(candidate.content.parts)) {
        for (const part of candidate.content.parts) {
          if (part.inlineData && part.inlineData.data) {
            return Buffer.from(part.inlineData.data, 'base64');
          }
        }
      }
    }
    return null;
  };

  let imageBuffer = await runGeneration(portraitBase64, '1024px Face Crop');

  // Falls der Crop aus Heuristikgründen IMAGE_OTHER gibt, automatischer Fallback auf das Original-Porträt
  if (!imageBuffer) {
    console.warn('Face Crop gab kein Bild zurück, starte sofort mit Original-Porträt...');
    const originalPortraitBase64 = fs.readFileSync(portraitPath).toString('base64');
    imageBuffer = await runGeneration(originalPortraitBase64, 'Original Porträt');
  }

  if (imageBuffer) {
    fs.writeFileSync(outputPath, imageBuffer);
    console.log(`\n✅ ERFOLG: Bild gespeichert unter:\n${outputPath} (${(imageBuffer.length / 1024).toFixed(1)} KB)`);

    console.log('\nErstelle Side-by-Side-Vergleich V4...');
    await createSideBySide(
      [
        { path: portraitPath, label: 'ORIGINAL: PORTRÄT' },
        { path: fullbodyPath, label: 'ORIGINAL: GANZKÖRPER' }
      ],
      { path: outputPath, label: 'V4: SANFTER BLICK, FEINE NASE & LIPPEN (2K)' },
      comparisonPath,
      1600
    );
    console.log(`✅ Side-by-Side-Vergleich fertig: ${comparisonPath}`);
  } else {
    console.error('Kein Bild generiert.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fataler Fehler:', err);
  process.exit(1);
});

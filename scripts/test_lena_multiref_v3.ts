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
const fullbodyPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
const originalPortraitPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v3.jpg';
const comparisonPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_nebeneinander_v3.jpg';

async function main() {
  console.log('=== TEST-RENDER V3: LENA MIT ORIGINALEM FEINEM KINN & ECHTER MUNDPROPORTION ===');

  if (!fs.existsSync(faceCropPath) || !fs.existsSync(fullbodyPath)) {
    console.error('Testbilder nicht gefunden!');
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key gefunden!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-v3' } }
  });

  const faceBase64 = fs.readFileSync(faceCropPath).toString('base64');
  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');

  const scenePrompt = "Ganzkörper-High-End-Fashion-Fotografie in einem modernen, minimalistischen Edelstahl-Aufzug mit vertikalen kühlen LED-Lichtleisten. Elegantes Styling in schwarzem tailliertem Designer-Hosenanzug aus feinem Leder, schwarze High Heels mit glitzernden Kristall-Knöchelriemchen. Selbstbewusste, elegante Pose, cooler Blick.";

  const multiReferenceDirective = `MULTI-REFERENZ IDENTITÄTS-FÜHRUNG:
- BILD 1 IST DAS UNVERÄNDERLICHE MASTER-GESICHT VON LENA:
  * Exakte Gesichtsform: Lena besitzt ein feines, elegantes, ovales Gesicht mit einer zarten Kinnpartie.
  * KINN-KORREKTUR: Das Kinn und der Unterkiefer dürfen AUF KEINEN FALL verbreitert, vergröbert oder blockig gezeichnet werden! Das Kinn muss exakt so schlank, fein und zart oval bleiben wie in Bild 1.
  * MUND-KORREKTUR: Der Mund und die Lippen müssen in ihrer exakten Originalproportion und Kontur aus Bild 1 übernommen werden (keine Verzerrung durch ein zu breites Kinn).
  * Gesichtsausdruck, Wangenknochen, Augen, Nase, blonde Kurzhaarfrisur, geometrische Ohrringe und V-Halskette 1:1 originalgetreu aus Bild 1 erhalten.
- BILD 2 IST DIE KÖRPER- & STATUR-REFERENZ:
  * Schlanke, elegante Statur, Beinlänge und High Heels mit Doppel-Kristall-Riemchen aus Bild 2 übernehmen.
- GESAMTERGEBNIS: Ein einzelnes, zusammenhängendes Mittelformat-Foto, gestochen scharf, unkomprimierte Sensor-Mikroschärfe, natürliche Poren, absolut kein Weichzeichner.`;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: faceBase64
      }
    },
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: fullbodyBase64
      }
    },
    {
      text: `${scenePrompt}\n\n${multiReferenceDirective}`
    }
  ];

  console.log('\nStarte V3-Generierung mit gemini-3.1-flash-image (2K native Auflösung)...');
  const startTime = Date.now();

  try {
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
            const outBuffer = Buffer.from(part.inlineData.data, 'base64');
            fs.writeFileSync(outputPath, outBuffer);
            console.log(`\n✅ ERFOLG: V3-Bild gespeichert unter:\n${outputPath} (${(outBuffer.length / 1024).toFixed(1)} KB)`);

            // Side-by-Side-Vergleich V3 erzeugen
            console.log('\nErstelle Side-by-Side-Vergleich V3...');
            await createSideBySide(
              [
                { path: originalPortraitPath, label: 'ORIGINAL: PORTRÄT' },
                { path: faceCropPath, label: 'MASTER-CROP (FEINES KINN)' },
                { path: fullbodyPath, label: 'ORIGINAL: GANZKÖRPER' }
              ],
              { path: outputPath, label: 'V3: ZARTES OVALES KINN & ECHTER MUND (2K)' },
              comparisonPath,
              1600
            );

            return;
          } else if (part.text) {
            console.log('Textausgabe:', part.text);
          }
        }
      }
    }
    console.error('Keine Bilddaten im Kandidaten gefunden.');
  } catch (err: any) {
    console.error('Fehler bei der Generierung:', err?.message || err);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fataler Fehler:', err);
  process.exit(1);
});

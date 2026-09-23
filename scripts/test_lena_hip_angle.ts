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

const portraitPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_portrait.jpg';
const fullbodyPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\lena_standard_fullbody.jpg';
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v3_huefthoehe.jpg';
const comparisonPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_v3_huefthoehe.jpg';

async function main() {
  console.log('=== TEST-RENDER V3: LENA MIT KAMERA AUF HÜFTHÖHE (PERSPEKTIVEN-FUSION) ===');

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-perspective' } }
  });

  const portraitBase64 = fs.readFileSync(portraitPath).toString('base64');
  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');

  // Fotografische Meister-Vorgabe von Markus:
  // Kamera auf Hüfthöhe des Fotografen (ca. 1,05m über Boden, subtile elegante Untersicht)
  const scenePrompt = `Professionelle High-End Modefotografie im Ganzkörper-Format.
Minimalistischer, eleganter Edelstahl-Aufzug mit vertikalen LED-Lichtbändern.
KLEIDUNG & POSE: Schlanker, femininer taillierter Hosenanzug aus feinem schwarzem Leder, körpernah geschnitten mit weich abfallenden, zierlichen Schultern. Schwarze High Heels mit den ikonischen funkelnden Doppel-Kristallriemchen. Selbstbewusste, natürliche Model-Pose.`;

  const perspectiveDirective = `FOTOGRAFISCHE KAMERA-PERSPEKTIVE & KÖRPER-PROPORTION (MARKUS-DIREKTIVE):
- KAMERA-STANDPUNKT: Die Kamera befindet sich auf HÜFTHÖHE des Fotografen (ca. 1,00m - 1,10m über dem Boden), genau wie bei der Ganzkörper-Referenz Bild 2. Subtile, elegante Untersicht.
- HARMONISCHE PROPORTION KOPF ZU KÖRPER: Der Körper und der Kopf MÜSSEN in ihren echten Proportionen perfekt zueinander passen:
  * Zierliche, schmale Schultern (keine breiten kastigen Schulterpolster, kein wuchtiger Brustkorb).
  * Langer, graziler Hals, auf dem der Kopf anatomisch natürlich und stimmig sitzt.
  * Durch die Hüftperspektive wirken die Beine lang und schlank, der Oberkörper elegant proportioniert.`;

  const multiReferenceDirective = `MULTI-REFERENZ FÜHRUNG:
- BILD 1 IST DAS PORTRÄT (KOPF & GESICHT):
  * Gesichtsform: Feines, elegantes ovales Gesicht von Lena mit zartem Kinn und natürlicher Kieferlinie.
  * Mund & Lippen: Reale Lippenform und Mundbreite aus Bild 1 exakt beibehalten.
  * Haare, geometrische Ohrringe und V-Halskette 1:1 aus Bild 1 übernehmen.
- BILD 2 IST DIE STATUR- & SCHUH-REFERENZ:
  * Schlanke, grazil proportionierte Model-Statur, Beinlänge und High Heels mit Doppel-Kristallriemchen aus Bild 2 übernehmen.
- FOTOREALISMUS: Unkomprimierte 35mm-Mittelformat-Qualität, scharfe Mikroporen, natürliche Hautstruktur, null Plastik-Weichzeichner.`;

  const fullPrompt = `${scenePrompt}

${perspectiveDirective}

${multiReferenceDirective}`;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: portraitBase64
      }
    },
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: fullbodyBase64
      }
    },
    {
      text: fullPrompt
    }
  ];

  console.log('\nStarte Generierung mit gemini-3.1-flash-image (2K native Auflösung)...');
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
          const outBuffer = Buffer.from(part.inlineData.data, 'base64');
          fs.writeFileSync(outputPath, outBuffer);
          console.log(`\n✅ ERFOLG: Bild gespeichert unter:\n${outputPath} (${(outBuffer.length / 1024).toFixed(1)} KB)`);

          console.log('\nErstelle Side-by-Side-Vergleich V3 (Hüfthöhe)...');
          await createSideBySide(
            [
              { path: portraitPath, label: 'ORIGINAL: PORTRÄT' },
              { path: fullbodyPath, label: 'ORIGINAL: GANZKÖRPER' }
            ],
            { path: outputPath, label: 'V3: KAMERA AUF HÜFTHÖHE (2K)' },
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
}

main().catch(err => {
  console.error('Fehler:', err);
  process.exit(1);
});

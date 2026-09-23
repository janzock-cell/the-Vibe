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
const outputPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\test_lena_ergebnis_v2.jpg';
const comparisonPath = 'C:\\Users\\janzo\\Dropbox\\The-vibe\\vergleich_lena_nebeneinander_v2.jpg';

async function main() {
  console.log('=== TEST-RENDER: LENA KINN- & MUND-KORREKTUR (ORIGINALE REFERENZEN) ===');

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error('Kein API-Key!');
    process.exit(1);
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'the-vibe-studio-lena-fix' } }
  });

  const portraitBase64 = fs.readFileSync(portraitPath).toString('base64');
  const fullbodyBase64 = fs.readFileSync(fullbodyPath).toString('base64');

  const scenePrompt = "Ganzkörper-High-End-Fashion-Fotografie in einem modernen, minimalistischen Edelstahl-Aufzug mit vertikalen kühlen LED-Lichtleisten. Elegantes Styling in schwarzem tailliertem Designer-Hosenanzug aus feinem Leder, schwarze High Heels mit glitzernden Kristall-Knöchelriemchen. Selbstbewusste, elegante Pose, cooler Blick.";

  const multiReferenceDirective = `MULTI-REFERENZ FÜHRUNG:
- BILD 1 IST DAS PORTRÄT (KOPF & GESICHT):
  * Übernimm 1:1 die authentische Gesichtsgeometrie von Lena aus Bild 1.
  * KINN-KORREKTUR: Das Kinn von Lena ist zart und schmal oval. Verändere oder verbreitere das Kinn keinesfalls! Niemals einen breiten, schweren oder massiven Unterkiefer zeichnen. Die untere Gesichtshälfte und das Kinn müssen exakt so zart, schlank und schmal bleiben wie in Bild 1.
  * MUND-KORREKTUR: Die Lippen und der Mund behalten exakt ihre feine, natürliche Originalform und Kontur aus Bild 1, harmonisch abgestimmt auf das schmale Kinn.
  * Wangenknochen, Augen, Nase, blonde Kurzhaarfrisur, geometrische Ohrringe und V-Halskette 1:1 aus Bild 1 übernehmen.
- BILD 2 IST DIE KÖRPER-REFERENZ:
  * Schlanke Statur, Körperbau, Beinlänge und High Heels mit Doppel-Kristall-Riemchen aus Bild 2 übernehmen.
- GESAMTERGEBNIS: Hochauflösendes 2K-Mittelformat-Foto, unkomprimierte Sensor-Mikroschärfe, natürliche Poren, absolut kein Weichzeichner.`;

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
      text: `Professionelle Fotografie: ${scenePrompt}.\n\n${multiReferenceDirective}`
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

          console.log('\nErstelle Side-by-Side-Vergleich V2...');
          await createSideBySide(
            [
              { path: portraitPath, label: 'ORIGINAL: PORTRÄT' },
              { path: fullbodyPath, label: 'ORIGINAL: GANZKÖRPER' }
            ],
            { path: outputPath, label: 'KORREKTUR: ZARTES KINN & ORIGINAL-MUND (2K)' },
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
